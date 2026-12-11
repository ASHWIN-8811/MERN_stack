const multer = require("multer");
const path = require("path");

const pdfUpload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 10 * 1024 * 1024
    },
    fileFilter: (req, file, callback) => {
        const extension = path.extname(file.originalname || "").toLowerCase();
        if (extension !== ".pdf" || file.mimetype !== "application/pdf") {
            const error = new Error("Only PDF documents are allowed.");
            error.statusCode = 400;
            return callback(error, false);
        }
        callback(null, true);
    }
});

module.exports = pdfUpload;
