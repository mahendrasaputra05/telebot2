const { getOrderByInvoiceId, updateOrderStatus, updatePaymentStatus } = require('../services/orderService');
const { getAndMarkAccountAsUsed } = require('../services/accountService');
const bot = require('../bot/instance');
const logger = require('../utils/logger');
const config = require('../config');

const handlePakasirWebhook = async (req, res) => {
    try {
        const body = req.body;
        logger.info('Received webhook from Pakasir', body);

        // TODO: Implement signature validation based on Pakasir's documentation
        // For example, generating HMAC SHA256 of the payload using your secret key
        // and comparing it with a specific header sent by Pakasir.

        // Assuming Pakasir sends 'order_id' as our invoiceId and 'status'
        const invoiceId = body.order_id || body.external_id;
        const status = body.status; // e.g., 'PAID', 'SETTLED', 'SUCCESS'

        if (!invoiceId || !status) {
            return res.status(400).json({ success: false, message: 'Invalid payload' });
        }

        // We only process if payment is successfully completed
        const validStatuses = ['PAID', 'SETTLED', 'SUCCESS', 'COMPLETED'];
        if (validStatuses.includes(String(status).toUpperCase())) {
            
            // 1. Fetch order details
            const order = await getOrderByInvoiceId(invoiceId);
            
            if (!order) {
                logger.error(`Order not found for invoice ${invoiceId}`);
                return res.status(404).json({ success: false, message: 'Order not found' });
            }

            if (order.status === 'PAID') {
                // Already processed to avoid double sending
                return res.status(200).json({ success: true, message: 'Order already processed' });
            }

            // 2. Mark payment and order as PAID
            await updatePaymentStatus(order.id, 'PAID');
            await updateOrderStatus(order.id, 'PAID');

            // 3. Fetch 1 available account and mark as USED
            const account = await getAndMarkAccountAsUsed(order.product_id);

            // 4. Send to user via Telegram Bot
            const chatId = order.users.chat_id;

            if (account) {
                const msg = `🎉 *Pembayaran Berhasil!* 🎉\n\n` +
                    `Terima kasih telah melakukan pembelian *${order.products.name}*.\n\n` +
                    `Berikut adalah detail akun Anda:\n` +
                    `📧 *Email:* \`${account.account_email}\`\n` +
                    `🔑 *Password:* \`${account.account_password}\`\n\n` +
                    `⚠️ _Mohon simpan data akun Anda dengan baik. Jangan bagikan ke orang lain!_\n` +
                    `_Ketuk email atau password untuk menyalin._`;

                await bot.sendMessage(chatId, msg, { parse_mode: 'Markdown' });
            } else {
                // If out of stock, notify user and admin
                const errorMsg = `⚠️ *Pembayaran Berhasil, tapi stok akun habis!* ⚠️\n\n` +
                    `Pesanan *${order.products.name}* Anda (Invoice: ${invoiceId}) telah kami terima. Namun, stok akun sedang kosong.\n` +
                    `Silakan hubungi Admin untuk pengiriman akun secara manual.`;
                
                await bot.sendMessage(chatId, errorMsg, { parse_mode: 'Markdown' });
                
                const adminId = process.env.ADMIN_CHAT_ID;
                if (adminId) {
                    await bot.sendMessage(adminId, `🚨 *URGENT: OUT OF STOCK!*\n\nUser ${order.users.chat_id} paid for ${order.products.name} (Invoice: ${invoiceId}), but no accounts were available!`);
                }
            }
        }

        res.status(200).json({ success: true, message: 'Webhook processed' });

    } catch (error) {
        logger.error('Error processing Pakasir webhook', error);
        res.status(500).json({ success: false, message: 'Internal Server Error' });
    }
};

module.exports = {
    handlePakasirWebhook
};
