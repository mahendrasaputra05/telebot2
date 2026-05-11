const supabase = require('../database/supabase');

const getOrCreateUser = async (chatId, username) => {
    // Check if user exists
    let { data: user, error } = await supabase
        .from('users')
        .select('*')
        .eq('chat_id', chatId)
        .single();

    if (!user) {
        // Create user
        const { data: newUser, error: insertError } = await supabase
            .from('users')
            .insert([{ chat_id: chatId, username }])
            .select()
            .single();

        if (insertError) {
            throw new Error(`Error creating user: ${insertError.message}`);
        }
        return newUser;
    }

    return user;
};

const createOrder = async (userId, productId, amount) => {
    // Generate a unique invoice ID
    const invoiceId = `INV-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

    const { data: order, error } = await supabase
        .from('orders')
        .insert([{
            user_id: userId,
            product_id: productId,
            invoice_id: invoiceId,
            amount: amount,
            status: 'PENDING'
        }])
        .select()
        .single();

    if (error) {
        throw new Error(`Error creating order: ${error.message}`);
    }

    return order;
};

const getOrderByInvoiceId = async (invoiceId) => {
    const { data: order, error } = await supabase
        .from('orders')
        .select('*, users(*), products(*)')
        .eq('invoice_id', invoiceId)
        .single();

    if (error) {
        throw new Error(`Error fetching order ${invoiceId}: ${error.message}`);
    }

    return order;
};

const updateOrderStatus = async (orderId, status) => {
    const { data, error } = await supabase
        .from('orders')
        .update({ status })
        .eq('id', orderId)
        .select()
        .single();

    if (error) {
        throw new Error(`Error updating order ${orderId}: ${error.message}`);
    }
    return data;
};

const savePaymentRecord = async (orderId, paymentUrl) => {
    const { data, error } = await supabase
        .from('payments')
        .insert([{
            order_id: orderId,
            payment_url: paymentUrl,
            payment_status: 'UNPAID'
        }])
        .select()
        .single();

    if (error) {
        throw new Error(`Error saving payment record: ${error.message}`);
    }
    return data;
};

const updatePaymentStatus = async (orderId, status) => {
    const { data, error } = await supabase
        .from('payments')
        .update({ 
            payment_status: status,
            paid_at: status === 'PAID' ? new Date().toISOString() : null
        })
        .eq('order_id', orderId)
        .select()
        .single();

    if (error) {
        throw new Error(`Error updating payment ${orderId}: ${error.message}`);
    }
    return data;
};

module.exports = {
    getOrCreateUser,
    createOrder,
    getOrderByInvoiceId,
    updateOrderStatus,
    savePaymentRecord,
    updatePaymentStatus
};
