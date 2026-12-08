const rateLimit = require("express-rate-limit");

const aiRateLimiter = rateLimit({
    windowMs: 60 * 1000, // 1 minute
    max: 5,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        message: "Too many AI summarization requests. Please wait a minute and try again."
    }
});

const authRateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 50,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        message: "Too many authentication requests. Please try again later."
    }
});

module.exports = {
    aiRateLimiter,
    authRateLimiter
};
