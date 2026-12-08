const cors = require("cors");

const allowedOrigin = process.env.FRONTEND_ORIGIN || "http://localhost:5173";

const corsConfig = cors({
    origin: function (origin, callback) {
        // Allow requests with no origin (like Postman or curl) and the authorized frontend origin
        if (!origin || origin === allowedOrigin) {
            return callback(null, true);
        }
        return callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"],
    exposedHeaders: ["RateLimit-Limit", "RateLimit-Remaining", "RateLimit-Reset"]
});

module.exports = corsConfig;
