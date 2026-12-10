const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const RevokedToken = require("../model/RevokedToken");
const User = require("../model/User");
const { disconnectTokenSockets } = require("../services/socketService");
const { recordUserAction } = require("../services/auditService");
const { formatUser, createUser } = require("./userController");

const getCookieSecurityOptions = () => ({
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: process.env.NODE_ENV === "production" ? "none" : "lax"
});

const getCookieOptions = () => ({
    ...getCookieSecurityOptions(),
    maxAge: 24 * 60 * 60 * 1000
});

const generateToken = (user) => {
    if (!process.env.JWT_SECRET) {
        throw new Error("JWT_SECRET is not configured in environment variables");
    }

    return jwt.sign(
        {
            id: user._id,
            email: user.email,
            role: user.role,
            jti: crypto.randomBytes(16).toString("hex")
        },
        process.env.JWT_SECRET,
        {
            expiresIn: process.env.JWT_EXPIRES_IN || "1d",
            algorithm: "HS256"
        }
    );
};

// POST /api/auth/login
const loginUser = async (req, res, next) => {
    try {
        const { email, password } = req.body || {};

        if (!email || !password) {
            return res.status(400).json({
                message: "Email and password are required"
            });
        }

        const normalizedEmail = String(email).toLowerCase().trim();
        const user = await User.findOne({ email: normalizedEmail }).select("+password");

        if (!user) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        if (user.isActive === false) {
            return res.status(403).json({
                message: "Account is deactivated. Contact an Admin."
            });
        }

        const isPasswordValid = await bcrypt.compare(password, user.password);
        if (!isPasswordValid) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        const token = generateToken(user);

        res.cookie("token", token, getCookieOptions());
        recordUserAction(req, {
            actor: user,
            action: "logged in to",
            entity: "PulseWorks"
        });

        res.status(200).json({
            message: "Login successful!",
            token,
            user: formatUser(user)
        });
    } catch (error) {
        next(error);
    }
};

// POST /api/auth/logout
const logoutUser = async (req, res, next) => {
    try {
        const { tokenHash, expiresAt } = req.auth || {};
        if (!tokenHash || !expiresAt) {
            return res.status(401).json({
                message: "Authentication required. Please log in."
            });
        }

        try {
            await RevokedToken.updateOne(
                { tokenHash },
                { $setOnInsert: { tokenHash, expiresAt } },
                { upsert: true }
            );
        } catch (error) {
            if (error.code !== 11000) {
                throw error;
            }
        }

        disconnectTokenSockets(req.auth?.tokenHash);
        recordUserAction(req, {
            action: "logged out of",
            entity: "PulseWorks"
        });

        res.clearCookie("token", getCookieSecurityOptions());

        res.status(200).json({
            message: "Logged out successfully!"
        });
    } catch (error) {
        next(error);
    }
};

// GET /api/auth/me (Protected)
const getMe = async (req, res) => {
    res.status(200).json({
        user: formatUser(req.user)
    });
};

module.exports = {
    registerUser: createUser,
    loginUser,
    logoutUser,
    getMe
};
