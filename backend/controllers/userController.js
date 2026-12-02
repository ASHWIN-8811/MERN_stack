const bcrypt = require("bcryptjs");
const User = require("../model/User");

const ALLOWED_ROLES = ["Admin", "Manager", "Employee"];

const formatUser = (user) => ({
    id: user._id,
    fullName: user.fullName,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt
});

// GET /users
const getAllUsers = async (req, res, next) => {
    try {
        const users = await User.find().select("-password").sort({ createdAt: -1 });
        res.status(200).json({
            users: users.map(formatUser)
        });
    } catch (error) {
        next(error);
    }
};

// GET /users/:id
const getUserById = async (req, res, next) => {
    try {
        const user = await User.findById(req.params.id).select("-password");
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        res.status(200).json({ user: formatUser(user) });
    } catch (error) {
        next(error);
    }
};

// POST /users (and POST /auth/register)
const createUser = async (req, res, next) => {
    try {
        const { fullName, email, password, role } = req.body || {};

        if (!fullName || !email || !password) {
            return res.status(400).json({
                message: "Full name, email, and password are required"
            });
        }

        if (typeof password !== "string" || password.length < 6) {
            return res.status(400).json({
                message: "Password must contain at least 6 characters"
            });
        }

        const normalizedEmail = String(email).toLowerCase().trim();
        const existingUser = await User.findOne({ email: normalizedEmail });
        if (existingUser) {
            return res.status(409).json({
                message: "Email already registered"
            });
        }

        const safeRole = ALLOWED_ROLES.includes(role) ? role : "Employee";
        const hashedPassword = await bcrypt.hash(password, 10);

        const newUser = new User({
            fullName: String(fullName).trim(),
            email: normalizedEmail,
            password: hashedPassword,
            role: safeRole
        });

        await newUser.save();

        res.status(201).json({
            message: "Registration successful!",
            user: formatUser(newUser)
        });
    } catch (error) {
        next(error);
    }
};

// PUT /users/:id
const updateUser = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { fullName, email, password, role } = req.body || {};

        if (!fullName || !email) {
            return res.status(400).json({
                message: "Full name and email are required"
            });
        }

        if (password && (typeof password !== "string" || password.length < 6)) {
            return res.status(400).json({
                message: "Password must contain at least 6 characters"
            });
        }

        if (role && !ALLOWED_ROLES.includes(role)) {
            return res.status(400).json({
                message: "Role must be Admin, Manager, or Employee"
            });
        }

        const normalizedEmail = String(email).toLowerCase().trim();
        const duplicateUser = await User.findOne({
            email: normalizedEmail,
            _id: { $ne: id }
        });

        if (duplicateUser) {
            return res.status(409).json({
                message: "Email already registered"
            });
        }

        const user = await User.findById(id).select("+password");
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        user.fullName = String(fullName).trim();
        user.email = normalizedEmail;
        if (role) {
            user.role = role;
        }
        if (password) {
            user.password = await bcrypt.hash(password, 10);
        }

        await user.save();

        res.status(200).json({
            message: "User updated successfully!",
            user: formatUser(user)
        });
    } catch (error) {
        next(error);
    }
};

// DELETE /users/:id
const deleteUser = async (req, res, next) => {
    try {
        const deletedUser = await User.findByIdAndDelete(req.params.id).select("-password");
        if (!deletedUser) {
            return res.status(404).json({ message: "User not found" });
        }

        res.status(200).json({
            message: "User deleted successfully!",
            user: formatUser(deletedUser)
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    formatUser,
    getAllUsers,
    getUserById,
    createUser,
    updateUser,
    deleteUser
};
