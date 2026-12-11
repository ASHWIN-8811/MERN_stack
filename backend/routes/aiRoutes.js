const express = require("express");
const authMiddleware = require("../middleware/authMiddleware");
const { aiRateLimiter } = require("../middleware/rateLimitMiddleware");
const { summarizeTask, chatWithAi } = require("../controllers/aiController");
const pdfUpload = require("../middleware/pdfUploadMiddleware");
const {
    uploadDocument,
    listDocuments,
    queryDocuments
} = require("../controllers/documentController");

const router = express.Router();

router.post("/summarize", authMiddleware, aiRateLimiter, summarizeTask);
router.post("/chat", authMiddleware, aiRateLimiter, chatWithAi);
router.get("/documents", authMiddleware, listDocuments);
router.post(
    "/documents",
    authMiddleware,
    aiRateLimiter,
    pdfUpload.single("document"),
    uploadDocument
);
router.post("/documents/query", authMiddleware, aiRateLimiter, queryDocuments);

module.exports = router;
