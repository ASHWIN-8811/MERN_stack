const fs = require("fs");
const path = require("path");
const { createLogger, format, transports } = require("winston");

const logDirectory = path.join(__dirname, "..", "logs");
fs.mkdirSync(logDirectory, { recursive: true });

const auditLogger = createLogger({
    level: "info",
    format: format.combine(format.timestamp(), format.json()),
    transports: [
        new transports.File({
            filename: path.join(logDirectory, "audit.log"),
            maxsize: 5 * 1024 * 1024,
            maxFiles: 3
        })
    ]
});

module.exports = auditLogger;
