const fs = require("fs");
const path = require("path");
const { createLogger, format, transports } = require("winston");

const logDirectory = path.join(__dirname, "..", "logs");
fs.mkdirSync(logDirectory, { recursive: true });

const logger = createLogger({
    level: process.env.LOG_LEVEL || "info",
    format: format.combine(
        format.timestamp(),
        format.errors({ stack: true }),
        format.json()
    ),
    transports: [
        new transports.Console(),
        new transports.File({
            filename: path.join(logDirectory, "application.log"),
            maxsize: 5 * 1024 * 1024,
            maxFiles: 3
        })
    ]
});

module.exports = logger;
