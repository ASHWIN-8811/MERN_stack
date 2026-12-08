const express = require("express");
const authMiddleware = require("../middleware/authMiddleware");
const { aiRateLimiter } = require("../middleware/rateLimitMiddleware");
const { summarizeTask, chatWithAi } = require("../controllers/aiController");

const router = express.Router();

router.post("/summarize", authMiddleware, aiRateLimiter, summarizeTask);
router.post("/chat", authMiddleware, aiRateLimiter, chatWithAi);

module.exports = router;
