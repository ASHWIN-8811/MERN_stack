const getAiConfig = () => ({
    geminiApiKey: (process.env.GEMINI_API_KEY || "").trim(),
    geminiModel: (process.env.GEMINI_MODEL || "gemini-2.5-flash").trim(),
    openaiApiKey: (process.env.OPENAI_API_KEY || "").trim(),
    openaiModel: (process.env.OPENAI_MODEL || "gpt-4o-mini").trim()
});

module.exports = { getAiConfig };
