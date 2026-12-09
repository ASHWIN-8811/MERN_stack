const bcrypt = require("bcryptjs");
const { deleteFromCloudinary } = require("../config/cloudinaryConfig");
const User = require("../model/User");
const logger = require("../services/logger");
const { recordUserAction } = require("../services/auditService");

const ALLOWED_ROLES = ["Admin", "Manager", "Employee"];

const escapeRegex = (text) => String(text).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const formatUser = (user) => ({
    id: user._id,
    fullName: user.fullName,
    email: user.email,
    role: user.role,
    isActive: user.isActive !== false,
    profileImage: {
        url: user.profileImage?.url || "",
        publicId: user.profileImage?.publicId || ""
    },
    createdAt: user.createdAt,
    updatedAt: user.updatedAt
});

// GET /api/users (Admin only - with search, filters, pagination)
const getAllUsers = async (req, res, next) => {
    try {
        const {
            search = "",
            role = "",
            isActive = "",
            page = "1",
            limit = "10"
        } = req.query;

        const filter = {};
        if (search && String(search).trim()) {
            const regex = new RegExp(escapeRegex(String(search).trim()), "i");
            filter.$or = [{ fullName: regex }, { email: regex }];
        }
        if (role && ALLOWED_ROLES.includes(role)) {
            filter.role = role;
        }
        if (isActive === "true") {
            filter.isActive = true;
        } else if (isActive === "false") {
            filter.isActive = false;
        }

        const parsedPage = Math.max(1, parseInt(page, 10) || 1);
        const parsedLimit = Math.min(100, Math.max(1, parseInt(limit, 10) || 10));
        const skip = (parsedPage - 1) * parsedLimit;

        const [users, total] = await Promise.all([
            User.find(filter)
                .select("-password")
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(parsedLimit),
            User.countDocuments(filter)
        ]);

        res.status(200).json({
            users: users.map(formatUser),
            pagination: {
                total,
                page: parsedPage,
                limit: parsedLimit,
                totalPages: Math.max(1, Math.ceil(total / parsedLimit))
            }
        });
    } catch (error) {
        next(error);
    }
};

// GET /api/users/assignable (Admin & Manager - active users for dropdowns)
const getAssignableUsers = async (req, res, next) => {
    try {
        const users = await User.find({ isActive: { $ne: false } })
            .select("fullName email role")
            .sort({ fullName: 1 });

        res.status(200).json({
            users: users.map((user) => ({
                id: user._id,
                fullName: user.fullName,
                email: user.email,
                role: user.role
            }))
        });
    } catch (error) {
        next(error);
    }
};

// GET /api/users/:id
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

// POST /api/users and POST /api/auth/register
const createUser = async (req, res, next) => {
    try {
        const { fullName, email, password, role, isActive } = req.body || {};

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

        const canAssignRoles = req.user?.role === "Admin";
        const safeRole =
            canAssignRoles && ALLOWED_ROLES.includes(role) ? role : "Employee";
        const hashedPassword = await bcrypt.hash(password, 10);

        const newUser = new User({
            fullName: String(fullName).trim(),
            email: normalizedEmail,
            password: hashedPassword,
            role: safeRole,
            isActive:
                canAssignRoles && typeof isActive === "boolean" ? isActive : true
        });

        await newUser.save();
        recordUserAction(req, {
            actor: req.user || newUser,
            action: req.user ? "created" : "registered",
            entity: req.user ? "user" : "account",
            entityId: newUser._id,
            details: {
                name: newUser.fullName,
                email: newUser.email,
                role: newUser.role
            }
        });

        res.status(201).json({
            message: "Registration successful!",
            user: formatUser(newUser)
        });
    } catch (error) {
        next(error);
    }
};

// PUT /api/users/:id
const updateUser = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { fullName, email, password, role, isActive } = req.body || {};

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

        const changes = {
            name: { from: user.fullName, to: String(fullName).trim() },
            email: { from: user.email, to: normalizedEmail }
        };
        if (role && role !== user.role) {
            changes.role = { from: user.role, to: role };
        }
        if (typeof isActive === "boolean" && isActive !== user.isActive) {
            changes.isActive = { from: user.isActive, to: isActive };
        }
        if (password) {
            changes.passwordChanged = true;
        }

        user.fullName = String(fullName).trim();
        user.email = normalizedEmail;
        if (role) {
            user.role = role;
        }
        if (typeof isActive === "boolean") {
            user.isActive = isActive;
        }
        if (password) {
            user.password = await bcrypt.hash(password, 10);
        }

        await user.save();
        recordUserAction(req, {
            action: "updated",
            entity: "user",
            entityId: user._id,
            details: {
                name: user.fullName,
                email: user.email,
                changes
            }
        });

        res.status(200).json({
            message: "User updated successfully!",
            user: formatUser(user)
        });
    } catch (error) {
        next(error);
    }
};

// PATCH /api/users/:id/status (Admin only - Activate / Deactivate)
const toggleUserStatus = async (req, res, next) => {
    try {
        const { id } = req.params;

        if (req.user && String(req.user._id) === String(id)) {
            return res.status(400).json({
                message: "You cannot deactivate your own active Admin account"
            });
        }

        const user = await User.findById(id).select("-password");
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        const previousStatus = user.isActive !== false;
        if (typeof req.body?.isActive === "boolean") {
            user.isActive = req.body.isActive;
        } else {
            user.isActive = !(user.isActive !== false);
        }

        await user.save();
        recordUserAction(req, {
            action: user.isActive ? "activated" : "deactivated",
            entity: "user",
            entityId: user._id,
            details: {
                name: user.fullName,
                email: user.email,
                previousStatus,
                isActive: user.isActive
            }
        });

        res.status(200).json({
            message: user.isActive
                ? "User account activated!"
                : "User account deactivated!",
            user: formatUser(user)
        });
    } catch (error) {
        next(error);
    }
};

// DELETE /api/users/:id
const deleteUser = async (req, res, next) => {
    try {
        if (req.user && String(req.user._id) === String(req.params.id)) {
            return res.status(400).json({
                message: "You cannot delete your own logged-in Admin account"
            });
        }

        const deletedUser = await User.findByIdAndDelete(req.params.id).select("-password");
        if (!deletedUser) {
            return res.status(404).json({ message: "User not found" });
        }

        recordUserAction(req, {
            action: "deleted",
            entity: "user",
            entityId: deletedUser._id,
            details: {
                name: deletedUser.fullName,
                email: deletedUser.email,
                role: deletedUser.role
            }
        });

        if (deletedUser.profileImage?.publicId) {
            try {
                await deleteFromCloudinary(deletedUser.profileImage.publicId);
            } catch (cloudinaryError) {
                logger.warn("Failed to remove Cloudinary image for deleted user", {
                    error: cloudinaryError.message
                });
            }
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
    getAssignableUsers,
    getUserById,
    createUser,
    updateUser,
    toggleUserStatus,
    deleteUser
};
