const mongoose = require("mongoose");
const RevokedToken = require("../model/RevokedToken");
const logger = require("../services/logger");

const connectDB = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        await RevokedToken.createIndexes();

        logger.info("MongoDB connected successfully", {
            database: mongoose.connection.name
        });
    } catch (error) {
        logger.error("MongoDB connection failed", {
            error: error.message,
            stack: error.stack
        });
        process.exit(1);
    }
};

module.exports = connectDB;
