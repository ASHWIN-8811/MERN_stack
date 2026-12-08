const mongoose = require("mongoose");
const RevokedToken = require("../model/RevokedToken");

const connectDB = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        await RevokedToken.createIndexes();

        console.log("MongoDB Connected Successfully!");
        console.log("Database Name:", mongoose.connection.name);
    } catch (error) {
        console.error("MongoDB Connection Error:", error.message);
        process.exit(1);
    }
};

module.exports = connectDB;
