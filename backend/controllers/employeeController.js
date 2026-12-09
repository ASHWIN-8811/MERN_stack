const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const User = require("../model/User");
const { recordUserAction } = require("../services/auditService");

const ALLOWED_ROLES = ["Admin", "Manager", "Employee"];

const formatEmployeeFromUser = (user) => ({
    id: String(user._id),
    name: user.fullName,
    email: user.email,
    department:
        user.role === "Admin"
            ? "Administration"
            : user.role === "Manager"
              ? "Management"
              : "Operations",
    role: user.role,
    isActive: user.isActive !== false
});

// GET /api/employees (Real users from MongoDB pulseworksDB.users)
const getAllEmployees = async (req, res, next) => {
    try {
        const users = await User.find({ isActive: { $ne: false } })
            .select("-password")
            .sort({ createdAt: -1 });

        res.status(200).json({
            employees: users.map(formatEmployeeFromUser)
        });
    } catch (error) {
        next(error);
    }
};

// GET /api/employees/:id
const getEmployeeById = async (req, res, next) => {
    try {
        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ message: "Invalid employee ID" });
        }

        const user = await User.findById(id).select("-password");
        if (!user) {
            return res.status(404).json({ message: "Employee not found" });
        }

        res.status(200).json({ employee: formatEmployeeFromUser(user) });
    } catch (error) {
        next(error);
    }
};

// POST /api/employees
const createEmployee = async (req, res, next) => {
    try {
        const { name, email, role = "Employee", password } = req.body || {};

        if (!name || !email || !password) {
            return res.status(400).json({
                message: "Name, email, and password (min 6 chars) are required"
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

        const canAssignAnyRole = req.user?.role === "Admin";
        const safeRole =
            canAssignAnyRole && ALLOWED_ROLES.includes(role) ? role : "Employee";

        const hashedPassword = await bcrypt.hash(password, 10);
        const created = await User.create({
            fullName: String(name).trim(),
            email: normalizedEmail,
            password: hashedPassword,
            role: safeRole,
            isActive: true
        });
        recordUserAction(req, {
            action: "created",
            entity: "employee",
            entityId: created._id,
            details: {
                name: created.fullName,
                email: created.email,
                role: created.role
            }
        });

        res.status(201).json({
            message: "Employee added to MongoDB successfully!",
            employee: formatEmployeeFromUser(created)
        });
    } catch (error) {
        next(error);
    }
};

// PUT /api/employees/:id
const updateEmployee = async (req, res, next) => {
    try {
        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ message: "Invalid employee ID" });
        }

        const { name, email, role } = req.body || {};
        if (!name || !email) {
            return res.status(400).json({
                message: "Name and email are required"
            });
        }

        const normalizedEmail = String(email).toLowerCase().trim();
        const duplicate = await User.findOne({
            email: normalizedEmail,
            _id: { $ne: id }
        });
        if (duplicate) {
            return res.status(409).json({ message: "Email already registered" });
        }

        const user = await User.findById(id).select("-password");
        if (!user) {
            return res.status(404).json({ message: "Employee not found" });
        }

        const changes = {
            name: { from: user.fullName, to: String(name).trim() },
            email: { from: user.email, to: normalizedEmail }
        };
        if (req.user?.role === "Admin" && role && ALLOWED_ROLES.includes(role) && role !== user.role) {
            changes.role = { from: user.role, to: role };
        }

        user.fullName = String(name).trim();
        user.email = normalizedEmail;
        if (req.user?.role === "Admin" && role && ALLOWED_ROLES.includes(role)) {
            user.role = role;
        }

        await user.save();
        recordUserAction(req, {
            action: "updated",
            entity: "employee",
            entityId: user._id,
            details: {
                name: user.fullName,
                email: user.email,
                changes
            }
        });

        res.status(200).json({
            message: "Employee updated in MongoDB successfully!",
            employee: formatEmployeeFromUser(user)
        });
    } catch (error) {
        next(error);
    }
};

// DELETE /api/employees/:id
const deleteEmployee = async (req, res, next) => {
    try {
        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ message: "Invalid employee ID" });
        }

        if (req.user && String(req.user._id) === String(id)) {
            return res.status(400).json({
                message: "You cannot delete your own logged-in account"
            });
        }

        const deleted = await User.findByIdAndDelete(id).select("-password");
        if (!deleted) {
            return res.status(404).json({ message: "Employee not found" });
        }

        recordUserAction(req, {
            action: "deleted",
            entity: "employee",
            entityId: deleted._id,
            details: {
                name: deleted.fullName,
                email: deleted.email,
                role: deleted.role
            }
        });

        res.status(200).json({
            message: "Employee deleted from MongoDB successfully!",
            employee: formatEmployeeFromUser(deleted)
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getAllEmployees,
    getEmployeeById,
    createEmployee,
    updateEmployee,
    deleteEmployee
};
