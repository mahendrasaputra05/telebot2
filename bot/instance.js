const TelegramBot = require('node-telegram-bot-api');
const config = require('../config');

// Initialize bot
const bot = new TelegramBot(config.TELEGRAM_BOT_TOKEN, { polling: true });

module.exports = bot;
