const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const RevokedToken = require("../model/RevokedToken");
const User = require("../model/User");

const extractToken = (req) => {
    const authHeader = req.headers.authorization || "";
    const bearerMatch = authHeader.match(/^Bearer\s+(\S+)$/i);
    if (bearerMatch) {
        return bearerMatch[1];
    }

    if (req.cookies && req.cookies.token) {
        return String(req.cookies.token).trim();
    }

    return "";
};

const createAuthMiddleware = ({ allowRevoked = false } = {}) => async (req, res, next) => {
    try {
        const token = extractToken(req);

        if (!token) {
            return res.status(401).json({
                message: "Authentication required. Please log in."
            });
        }

        if (!process.env.JWT_SECRET) {
            return res.status(500).json({
                message: "Authentication is not configured on the server"
            });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET, {
            algorithms: ["HS256"]
        });
        if (
            !decoded ||
            typeof decoded === "string" ||
            typeof decoded.id !== "string" ||
            !decoded.id ||
            !Number.isInteger(decoded.exp)
        ) {
            return res.status(401).json({
                message: "Invalid authentication token"
            });
        }

        const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
        const isRevoked = await RevokedToken.exists({ tokenHash });
        if (isRevoked && !allowRevoked) {
            return res.status(401).json({
                message: "Authentication token has been revoked"
            });
        }

        const user = await User.findById(decoded.id).select("-password");

        if (!user) {
            return res.status(401).json({
                message: "Authenticated user not found"
            });
        }

        if (user.isActive === false) {
            return res.status(403).json({
                message: "Your account has been deactivated. Contact an Admin."
            });
        }

        req.user = user;
        req.auth = {
            tokenHash,
            expiresAt: new Date(decoded.exp * 1000)
        };
        next();
    } catch (error) {
        if (
            error.name === "TokenExpiredError" ||
            error.name === "JsonWebTokenError" ||
            error.name === "NotBeforeError"
        ) {
            return res.status(401).json({
                message:
                    error.name === "TokenExpiredError"
                        ? "Session expired. Please login again."
                        : "Invalid authentication token"
            });
        }

        next(error);
    }
};

const authMiddleware = createAuthMiddleware();
authMiddleware.allowRevoked = createAuthMiddleware({ allowRevoked: true });

module.exports = authMiddleware;
