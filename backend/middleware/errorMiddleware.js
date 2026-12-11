const multer = require("multer");
const logger = require("../services/logger");

const notFoundHandler = (req, res) => {
    res.status(404).json({
        message: `Route not found: ${req.method} ${req.originalUrl}`
    });
};

const errorHandler = (err, req, res, next) => {
    void next;

    if (err instanceof multer.MulterError) {
        if (err.code === "LIMIT_FILE_SIZE") {
            return res.status(400).json({
                message:
                    err.field === "document"
                        ? "PDF file size exceeds the 10 MB limit."
                        : "File size exceeds the 2 MB limit."
            });
        }
        return res.status(400).json({
            message: err.message || "File upload error"
        });
    }

    if (err.message === "Not allowed by CORS") {
        return res.status(403).json({
            message: "CORS policy: Origin not allowed"
        });
    }

    if (err.name === "ValidationError") {
        const messages = Object.values(err.errors).map((item) => item.message);
        return res.status(400).json({
            message: messages[0] || "Validation failed",
            errors: messages
        });
    }

    if (err.code === 11000) {
        return res.status(409).json({
            message: "Email already registered"
        });
    }

    if (err.name === "CastError") {
        return res.status(400).json({
            message: "Invalid identifier provided"
        });
    }

    logger.error("Server Error", { error: err.message, stack: err.stack });

    res.status(err.statusCode || 500).json({
        message: err.message || "Internal server error"
    });
};

module.exports = {
    notFoundHandler,
    errorHandler
};
