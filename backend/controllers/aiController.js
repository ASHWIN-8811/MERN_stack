const {
    summarizeTaskDescription,
    generateAiChatReply
} = require("../services/aiService");
const { recordUserAction } = require("../services/auditService");

// POST /api/ai/summarize (Protected + Rate Limited)
const summarizeTask = async (req, res, next) => {
    try {
        const { title = "", description = "" } = req.body || {};

        if (!description || !String(description).trim()) {
            return res.status(400).json({
                message: "Task description is required to generate an AI summary."
            });
        }

        const result = await summarizeTaskDescription({
            title: String(title).trim(),
            description: String(description).trim()
        });
        recordUserAction(req, {
            action: "generated an AI summary for",
            entity: "task",
            details: { title: String(title).trim(), model: result.model }
        });

        res.status(200).json({
            message: "Task summary generated successfully!",
            summary: result.summary,
            provider: result.provider,
            model: result.model
        });
    } catch (error) {
        next(error);
    }
};

// POST /api/ai/chat (Protected + Rate Limited)
const chatWithAi = async (req, res, next) => {
    try {
        const { message = "", history = [] } = req.body || {};

        if (!message || !String(message).trim()) {
            return res.status(400).json({
                message: "Please enter a message for the AI chat."
            });
        }

        const result = await generateAiChatReply({
            message: String(message).trim(),
            history
        });
        recordUserAction(req, {
            action: "used",
            entity: "AI chat",
            details: { model: result.model }
        });

        res.status(200).json({
            message: "AI reply generated successfully!",
            reply: result.reply,
            provider: result.provider,
            model: result.model
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    summarizeTask,
    chatWithAi
};
