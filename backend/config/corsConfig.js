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
    methods: ["GET", "POST", "PUT", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"]
});

module.exports = corsConfig;
