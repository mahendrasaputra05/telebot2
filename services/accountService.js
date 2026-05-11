const supabase = require('../database/supabase');

const getAndMarkAccountAsUsed = async (productId) => {
    // We use the RPC function created in the schema to ensure atomicity
    const { data, error } = await supabase.rpc('get_and_mark_account_used', {
        p_product_id: productId
    });

    if (error) {
        throw new Error(`Error fetching account for product ${productId}: ${error.message}`);
    }

    if (!data || data.length === 0) {
        return null; // Out of stock
    }

    // The RPC returns a set of rows, we just need the first one
    return data[0];
};

const getAvailableAccountCount = async (productId) => {
    const { count, error } = await supabase
        .from('accounts')
        .select('*', { count: 'exact', head: true })
        .eq('product_id', productId)
        .eq('status', 'AVAILABLE');

    if (error) {
        throw new Error(`Error counting accounts for product ${productId}: ${error.message}`);
    }

    return count;
};

module.exports = {
    getAndMarkAccountAsUsed,
    getAvailableAccountCount
};
