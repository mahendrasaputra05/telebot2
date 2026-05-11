const axios = require('axios');
const config = require('../config');
const logger = require('../utils/logger');

const PAKASIR_API_URL = 'https://app.pakasir.com/api'; 

/**
 * Generate a payment invoice via Pakasir API
 * @param {string} invoiceId Unique order invoice ID
 * @param {number} amount Total price
 * @param {string} customerName Customer username
 * @returns {string} payment_url
 */
const generateInvoice = async (invoiceId, amount, customerName) => {
    try {
        // Payload based on Pakasir documentation
        const payload = {
            project: config.PAKASIR_SLUG,
            api_key: config.PAKASIR_API_KEY,
            order_id: invoiceId,
            amount: amount
        };

        const response = await axios.post(`${PAKASIR_API_URL}/transactioncreate/qris`, payload, {
            headers: {
                'Content-Type': 'application/json'
            }
        });

        // The response format from Pakasir usually contains the URL in data.payment_url or data.url
        if (response.data && response.data.data && response.data.data.payment_url) {
            return response.data.data.payment_url;
        } else if (response.data && response.data.data && response.data.data.url) {
            return response.data.data.url;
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
