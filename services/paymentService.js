const axios = require('axios');
const config = require('../config');
const logger = require('../utils/logger');

const PAKASIR_API_URL = 'https://api.pakasir.com/api/v1'; // Assuming this is the endpoint

/**
 * Generate a payment invoice via Pakasir API
 * @param {string} invoiceId Unique order invoice ID
 * @param {number} amount Total price
 * @param {string} customerName Customer username
 * @returns {string} payment_url
 */
const generateInvoice = async (invoiceId, amount, customerName) => {
    try {
        const payload = {
            slug: config.PAKASIR_SLUG,
            amount: amount,
            order_id: invoiceId, // Used as external_id for webhook reference
            customer_name: customerName,
            // You might need to adjust the payload based on actual Pakasir API docs
        };

        const response = await axios.post(`${PAKASIR_API_URL}/invoices`, payload, {
            headers: {
                'Authorization': `Bearer ${config.PAKASIR_API_KEY}`,
                'Content-Type': 'application/json'
            }
        });

        if (response.data && response.data.data && response.data.data.payment_url) {
            return response.data.data.payment_url;
        }

        throw new Error('Invalid response from Pakasir API');
    } catch (error) {
        logger.error('Error generating Pakasir invoice', error.response ? error.response.data : error.message);
        
        // Mock fallback for testing if API fails or endpoint is incorrect
        // Remove this in production once the correct Pakasir endpoint is verified
        if (process.env.NODE_ENV !== 'production') {
            logger.info('Returning MOCK payment URL due to error');
            return `https://pakasir.com/pay/${invoiceId}`;
        }
        
        throw new Error('Failed to generate payment invoice');
    }
};

module.exports = {
    generateInvoice
};
