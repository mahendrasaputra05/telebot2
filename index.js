const express = require('express');
const cors = require('cors');
const config = require('./config');
const routes = require('./routes');
const globalErrorHandler = require('./utils/errorHandler');
const { setupHandlers } = require('./bot/handlers');
const logger = require('./utils/logger');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/', routes);

// Global Error Handler
app.use(globalErrorHandler);

// Start Server & Bot
const PORT = config.PORT || 3000;

app.listen(PORT, () => {
    logger.info(`Server is running on port ${PORT}`);
    
    // Initialize Bot Handlers
    try {
        setupHandlers();
        logger.info('Telegram Bot is running and polling for updates...');
    } catch (error) {
        logger.error('Failed to start Telegram Bot', error);
    }
});
