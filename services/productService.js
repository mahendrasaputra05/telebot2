const supabase = require('../database/supabase');

const getActiveProducts = async () => {
    const { data, error } = await supabase
        .from('products')
        .select('*')
        .eq('active', true);

    if (error) {
        throw new Error(`Error fetching products: ${error.message}`);
    }

    return data;
};

const getProductById = async (productId) => {
    const { data, error } = await supabase
        .from('products')
        .select('*')
        .eq('id', productId)
        .single();

    if (error) {
        throw new Error(`Error fetching product ${productId}: ${error.message}`);
    }

    return data;
};

module.exports = {
    getActiveProducts,
    getProductById
};
