const fs = require("fs/promises");
const path = require("path");

const logFilePath = path.join(__dirname, "..", "logs", "audit.log");

const getLogs = async (req, res, next) => {
    const requestedLimit = Number.parseInt(req.query.limit, 10);
    const limit = Number.isInteger(requestedLimit)
        ? Math.min(Math.max(requestedLimit, 1), 500)
        : 100;

    try {
        const contents = await fs.readFile(logFilePath, "utf8");
        const entries = contents
            .split(/\r?\n/)
            .filter(Boolean)
            .map((line) => {
                const entry = JSON.parse(line);
                if (entry.message && typeof entry.message === "object") {
                    const { message, ...fields } = entry;
                    return { ...fields, ...message };
                }
                return entry;
            })
            .reverse()
            .slice(0, limit);

        res.json({ logs: entries });
    } catch (error) {
        if (error.code === "ENOENT") {
            return res.json({ logs: [] });
        }
        next(error);
    }
};

module.exports = { getLogs };
