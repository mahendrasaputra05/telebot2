const bot = require('./instance');
const { getOrCreateUser, createOrder, savePaymentRecord } = require('../services/orderService');
const { getActiveProducts, getProductById } = require('../services/productService');
const { getAvailableAccountCount } = require('../services/accountService');
const { generateInvoice } = require('../services/paymentService');
const logger = require('../utils/logger');

const setupHandlers = () => {
    bot.onText(/\/start/, async (msg) => {
        const chatId = msg.chat.id;
        const username = msg.from.username || msg.from.first_name || 'User';

        try {
            await getOrCreateUser(chatId, username);
            const welcomeMsg = `*Selamat datang, ${username}!* 🌟\n\nBot ini menyediakan berbagai akun premium secara otomatis.\nKetik /menu atau klik tombol di bawah untuk melihat daftar produk.`;
            
            bot.sendMessage(chatId, welcomeMsg, {
                parse_mode: 'Markdown',
                reply_markup: {
                    inline_keyboard: [
                        [{ text: '🛒 Lihat Produk', callback_data: 'SHOW_MENU' }],
                        [{ text: '❓ Bantuan', callback_data: 'HELP' }]
                    ]
                }
            });
        } catch (error) {
            logger.error('Error on /start', error);
            bot.sendMessage(chatId, 'Maaf, terjadi kesalahan pada sistem kami.');
        }
    });

    bot.onText(/\/menu|\/order/, async (msg) => {
        const chatId = msg.chat.id;
        await sendMenu(chatId);
    });

    bot.onText(/\/help/, (msg) => {
        const chatId = msg.chat.id;
        const helpMsg = `*Pusat Bantuan* ❓\n\n- /start : Memulai bot\n- /menu : Melihat daftar produk\n- /order : Melakukan pemesanan\n- /status : Mengecek status pembayaran (coming soon)\n\nJika butuh bantuan lebih lanjut, hubungi Admin.`;
        bot.sendMessage(chatId, helpMsg, { parse_mode: 'Markdown' });
    });

    // Callback query handler
    bot.on('callback_query', async (query) => {
        const chatId = query.message.chat.id;
        const data = query.data;
        const username = query.from.username || query.from.first_name || 'User';

        try {
            await getOrCreateUser(chatId, username);

            if (data === 'SHOW_MENU') {
                await sendMenu(chatId);
            } else if (data === 'HELP') {
                const helpMsg = `*Pusat Bantuan* ❓\n\n- /start : Memulai bot\n- /menu : Melihat daftar produk\n- /order : Melakukan pemesanan\n- /status : Mengecek status pembayaran\n\nJika butuh bantuan lebih lanjut, hubungi Admin.`;
                bot.sendMessage(chatId, helpMsg, { parse_mode: 'Markdown' });
            } else if (data.startsWith('BUY_')) {
                const productId = data.replace('BUY_', '');
                await handleBuyProduct(chatId, productId, username);
            }

            // Answer callback query to remove loading state
            bot.answerCallbackQuery(query.id);
        } catch (error) {
            logger.error('Error handling callback_query', error);
            bot.sendMessage(chatId, 'Maaf, terjadi kesalahan saat memproses permintaan Anda.');
        }
    });
};

const sendMenu = async (chatId) => {
    try {
        const products = await getActiveProducts();

        if (!products || products.length === 0) {
            return bot.sendMessage(chatId, 'Maaf, saat ini belum ada produk yang tersedia. 😔');
        }

        let message = `*Daftar Produk Premium* 📦\nSilakan pilih produk yang ingin Anda beli:\n\n`;
        const keyboard = [];

        for (const product of products) {
            // Optional: You could check stock here, but it might slow down menu loading.
            // Assuming stock check is done when they click buy.
            message += `🔹 *${product.name}*\nHarga: Rp${product.price.toLocaleString('id-ID')}\n${product.description ? `_(${product.description})_\n` : ''}\n`;
            keyboard.push([{ text: `Beli ${product.name} (Rp${product.price.toLocaleString('id-ID')})`, callback_data: `BUY_${product.id}` }]);
        }

        bot.sendMessage(chatId, message, {
            parse_mode: 'Markdown',
            reply_markup: {
                inline_keyboard: keyboard
            }
        });

    } catch (error) {
        logger.error('Error fetching menu', error);
        bot.sendMessage(chatId, 'Gagal mengambil daftar produk.');
    }
};

const handleBuyProduct = async (chatId, productId, username) => {
    bot.sendMessage(chatId, '⏳ Memproses pesanan Anda...');

    try {
        const product = await getProductById(productId);
        
        if (!product || !product.active) {
            return bot.sendMessage(chatId, '❌ Produk tidak ditemukan atau sudah tidak aktif.');
        }

        // Check stock
        const stockCount = await getAvailableAccountCount(productId);
        if (stockCount === 0) {
            return bot.sendMessage(chatId, '❌ Maaf, stok akun untuk produk ini sedang kosong. Silakan cek kembali nanti.');
        }

        const user = await getOrCreateUser(chatId, username);
        
        // Create Order
        const order = await createOrder(user.id, product.id, product.price);
        
        // Generate Pakasir Invoice
        const paymentUrl = await generateInvoice(order.invoice_id, order.amount, username);
        
        // Save Payment
        await savePaymentRecord(order.id, paymentUrl);

        const invoiceMsg = `✅ *Pesanan Berhasil Dibuat!*\n\n` +
            `🧾 *Invoice*: ${order.invoice_id}\n` +
            `📦 *Produk*: ${product.name}\n` +
            `💰 *Total*: Rp${product.price.toLocaleString('id-ID')}\n\n` +
            `Silakan selesaikan pembayaran melalui link di bawah ini. Sistem akan otomatis mengirimkan akun setelah pembayaran berhasil.\n\n` +
            `🔗 [Link Pembayaran](${paymentUrl})`;

        bot.sendMessage(chatId, invoiceMsg, {
            parse_mode: 'Markdown',
            disable_web_page_preview: true,
            reply_markup: {
                inline_keyboard: [
                    [{ text: '💸 Bayar Sekarang', url: paymentUrl }]
                ]
            }
        });

    } catch (error) {
        logger.error(`Error in handleBuyProduct for user ${chatId}`, error);
        bot.sendMessage(chatId, `❌ Terjadi kesalahan saat memproses pesanan. Silakan coba lagi.\n\n_Debug Info: ${error.message}_`, { parse_mode: 'Markdown' });
    }
};

module.exports = {
    setupHandlers
};
