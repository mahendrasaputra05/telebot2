const express = require('express');
const router = express.Router();
const { handlePakasirWebhook } = require('../webhook/pakasirWebhook');

// Webhook route for Pakasir
router.post('/webhook/pakasir', handlePakasirWebhook);

module.exports = router;
