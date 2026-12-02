// Recursively remove keys starting with "$" or containing "." to prevent MongoDB operator injection
const sanitizeValue = (value, currentKey = "") => {
    if (typeof value === "string") {
        // Keep passwords untouched if someone intentionally has leading/trailing spaces
        if (currentKey === "password") {
            return value;
        }
        return value.replace(/[<>]/g, "").trim();
    }

    if (Array.isArray(value)) {
        for (let i = 0; i < value.length; i += 1) {
            value[i] = sanitizeValue(value[i]);
        }
        return value;
    }

    if (value && typeof value === "object") {
        for (const key of Object.keys(value)) {
            if (key.startsWith("$") || key.includes(".")) {
                delete value[key];
            } else {
                value[key] = sanitizeValue(value[key], key);
            }
        }
        return value;
    }

    return value;
};

const sanitizeMiddleware = (req, res, next) => {
    if (req.body && typeof req.body === "object") {
        sanitizeValue(req.body);
    }
    if (req.params && typeof req.params === "object") {
        sanitizeValue(req.params);
    }
    if (req.query && typeof req.query === "object") {
        sanitizeValue(req.query);
    }
    next();
};

module.exports = sanitizeMiddleware;
