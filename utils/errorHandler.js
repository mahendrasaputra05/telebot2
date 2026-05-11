const logger = require('./logger');

const globalErrorHandler = (err, req, res, next) => {
    logger.error('Unhandled Exception', err);
    res.status(500).json({ success: false, message: 'Internal Server Error' });
};

module.exports = globalErrorHandler;
