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

        // The response format from Pakasir returns the raw QRIS string in data.payment.payment_number
        if (response.data && response.data.payment && response.data.payment.payment_number) {
            const qrisString = response.data.payment.payment_number;
            // Generate a QR Code URL using QuickChart so the user can scan it directly in Telegram
            return `https://quickchart.io/qr?size=300&text=${encodeURIComponent(qrisString)}`;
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
        
        const errorDetail = error.response ? JSON.stringify(error.response.data) : error.message;
        throw new Error(`Failed to generate payment invoice: ${errorDetail}`);
    }
};

module.exports = {
    generateInvoice
};
