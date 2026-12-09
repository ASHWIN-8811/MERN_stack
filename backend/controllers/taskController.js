const mongoose = require("mongoose");
const Task = require("../model/Task");
const Project = require("../model/Project");
const User = require("../model/User");
const { notifyTaskAssigned } = require("../services/socketService");
const {
    uploadBufferToCloudinary,
    deleteFromCloudinary
} = require("../config/cloudinaryConfig");
const logger = require("../services/logger");
const { recordUserAction } = require("../services/auditService");

const ALLOWED_PRIORITIES = ["Low", "Medium", "High"];
const ALLOWED_STATUSES = ["Pending", "In Progress", "In Review", "Completed"];

const escapeRegex = (text) => String(text).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const formatTask = (task) => ({
    id: task._id,
    title: task.title,
    description: task.description,
    assignedEmployee: task.assignedEmployee,
    assignedTo:
        task.assignedTo && task.assignedTo._id
            ? {
                id: task.assignedTo._id,
                fullName: task.assignedTo.fullName,
                email: task.assignedTo.email,
                role: task.assignedTo.role
            }
            : task.assignedTo || null,
    project:
        task.project && task.project._id
            ? {
                id: task.project._id,
                name: task.project.name,
                status: task.project.status
            }
            : task.project || null,
    createdBy: task.createdBy || null,
    priority: task.priority,
    dueDate: task.dueDate ? new Date(task.dueDate).toISOString().split("T")[0] : "",
    status: task.status,
    aiSummary: task.aiSummary || "",
    image: {
        url: task.image?.url || "",
        publicId: task.image?.publicId || ""
    },
    createdAt: task.createdAt,
    updatedAt: task.updatedAt
});

const getManagerScopeFilter = async (userId) => {
    const managedProjects = await Project.find({ manager: userId }).select("_id");
    const projectIds = managedProjects.map((p) => p._id);
    return {
        $or: [
            { project: { $in: projectIds } },
            { createdBy: userId },
            { assignedTo: userId },
            { project: null, createdBy: null }
        ]
    };
};

const getEmployeeScopeFilter = (user) => ({
    $or: [
        { assignedTo: user._id },
        { assignedEmployee: user.fullName }
    ]
});

const canEmployeeAccessTask = (task, user) => {
    const assignedToId = String(task.assignedTo?._id || task.assignedTo || "");
    return (
        assignedToId === String(user._id) ||
        String(task.assignedEmployee || "").trim() === String(user.fullName || "").trim()
    );
};

// GET /api/tasks (Role-based + search + filters + pagination)
const getAllTasks = async (req, res, next) => {
    try {
        const {
            search = "",
            status = "",
            priority = "",
            projectId = "",
            page = "1",
            limit = "20"
        } = req.query;

        const conditions = [];

        if (req.user.role === "Manager") {
            conditions.push(await getManagerScopeFilter(req.user._id));
        } else if (req.user.role === "Employee") {
            conditions.push(getEmployeeScopeFilter(req.user));
        }

        if (search && String(search).trim()) {
            const regex = new RegExp(escapeRegex(String(search).trim()), "i");
            conditions.push({
                $or: [
                    { title: regex },
                    { description: regex },
                    { assignedEmployee: regex }
                ]
            });
        }

        if (status && ALLOWED_STATUSES.includes(status)) {
            conditions.push({ status });
        }

        if (priority && ALLOWED_PRIORITIES.includes(priority)) {
            conditions.push({ priority });
        }

        if (projectId && mongoose.Types.ObjectId.isValid(projectId)) {
            conditions.push({ project: projectId });
        }

        const filter = conditions.length > 0 ? { $and: conditions } : {};

        const parsedPage = Math.max(1, parseInt(page, 10) || 1);
        const parsedLimit = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
        const skip = (parsedPage - 1) * parsedLimit;

        const [tasks, total] = await Promise.all([
            Task.find(filter)
                .populate("assignedTo", "fullName email role")
                .populate("project", "name status")
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(parsedLimit),
            Task.countDocuments(filter)
        ]);

        res.status(200).json({
            tasks: tasks.map(formatTask),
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

// GET /api/tasks/:id
const getTaskById = async (req, res, next) => {
    try {
        const task = await Task.findById(req.params.id)
            .populate("assignedTo", "fullName email role")
            .populate("project", "name status manager");

        if (!task) {
            return res.status(404).json({ message: "Task not found" });
        }

        if (
            req.user.role === "Employee" &&
            !canEmployeeAccessTask(task, req.user)
        ) {
            return res.status(403).json({
                message: "Forbidden: You can only view tasks assigned to you"
            });
        }

        if (req.user.role === "Manager") {
            const isCreator = String(task.createdBy || "") === String(req.user._id);
            const isAssigned = canEmployeeAccessTask(task, req.user);
            const isProjectManager =
                task.project &&
                String(task.project.manager || "") === String(req.user._id);
            const isLegacy = !task.project && !task.createdBy;
            if (!isCreator && !isAssigned && !isProjectManager && !isLegacy) {
                return res.status(403).json({
                    message: "Forbidden: You do not have access to this task"
                });
            }
        }

        res.status(200).json({
            task: formatTask(task)
        });
    } catch (error) {
        next(error);
    }
};

// POST /api/tasks (Admin & Manager only)
const createTask = async (req, res, next) => {
    let uploadedResult = null;

    try {
        const {
            title,
            description,
            assignedEmployee,
            assignedTo,
            project,
            priority = "Medium",
            dueDate,
            status = "Pending",
            aiSummary = ""
        } = req.body || {};

        let resolvedAssignedTo = null;
        let resolvedEmployeeName = assignedEmployee ? String(assignedEmployee).trim() : "";

        if (assignedTo) {
            if (!mongoose.Types.ObjectId.isValid(assignedTo)) {
                return res.status(400).json({ message: "Invalid assigned user ID" });
            }
            const assignee = await User.findById(assignedTo);
            if (!assignee) {
                return res.status(404).json({ message: "Assigned user not found" });
            }
            resolvedAssignedTo = assignee._id;
            resolvedEmployeeName = assignee.fullName;
        } else if (resolvedEmployeeName) {
            const matchedUser = await User.findOne({ fullName: resolvedEmployeeName });
            if (matchedUser) {
                resolvedAssignedTo = matchedUser._id;
            }
        }

        if (!title || !description || !resolvedEmployeeName || !dueDate) {
            return res.status(400).json({
                message: "Title, description, assigned employee, and due date are required"
            });
        }

        const parsedDate = new Date(dueDate);
        if (Number.isNaN(parsedDate.getTime())) {
            return res.status(400).json({ message: "Please provide a valid due date" });
        }

        if (priority && !ALLOWED_PRIORITIES.includes(priority)) {
            return res.status(400).json({
                message: "Priority must be Low, Medium, or High"
            });
        }

        if (status && !ALLOWED_STATUSES.includes(status)) {
            return res.status(400).json({
                message: "Status must be Pending, In Progress, In Review, or Completed"
            });
        }

        let resolvedProjectId = null;
        if (project) {
            if (!mongoose.Types.ObjectId.isValid(project)) {
                return res.status(400).json({ message: "Invalid project ID" });
            }
            const projectExists = await Project.exists({ _id: project });
            if (!projectExists) {
                return res.status(404).json({ message: "Selected project not found" });
            }
            resolvedProjectId = project;
        }

        let image = { url: "", publicId: "" };
        if (req.file) {
            uploadedResult = await uploadBufferToCloudinary(
                req.file.buffer,
                "pulseworks/tasks"
            );
            image = {
                url: uploadedResult.secure_url,
                publicId: uploadedResult.public_id
            };
        }

        const newTask = new Task({
            title: String(title).trim(),
            description: String(description).trim(),
            assignedEmployee: resolvedEmployeeName,
            assignedTo: resolvedAssignedTo,
            project: resolvedProjectId,
            createdBy: req.user._id,
            priority: priority || "Medium",
            dueDate: parsedDate,
            status: status || "Pending",
            aiSummary: aiSummary ? String(aiSummary).trim() : "",
            image
        });

        await newTask.save();
        recordUserAction(req, {
            action: "created",
            entity: "task",
            entityId: newTask._id,
            details: {
                title: newTask.title,
                assignedEmployee: newTask.assignedEmployee,
                status: newTask.status,
                priority: newTask.priority,
                projectId: newTask.project ? String(newTask.project) : null
            }
        });
        await newTask.populate("assignedTo", "fullName email role");
        await newTask.populate("project", "name status");
        if (newTask.assignedTo?.role === "Employee") {
            notifyTaskAssigned(newTask, req.user.fullName);
        }

        res.status(201).json({
            message: "Task created successfully!",
            task: formatTask(newTask)
        });
    } catch (error) {
        if (uploadedResult?.public_id) {
            try {
                await deleteFromCloudinary(uploadedResult.public_id);
            } catch {
                // Ignore cleanup failure
            }
        }
        next(error);
    }
};

// PUT /api/tasks/:id (Admin, Manager, or assigned Employee)
const updateTask = async (req, res, next) => {
    let uploadedResult = null;

    try {
        const task = await Task.findById(req.params.id).populate("project", "manager");
        if (!task) {
            return res.status(404).json({ message: "Task not found" });
        }

        const previousAssigneeId = String(task.assignedTo || "");
        const previousStatus = task.status;
        const isEmployee = req.user.role === "Employee";
        if (isEmployee && !canEmployeeAccessTask(task, req.user)) {
            return res.status(403).json({
                message: "Forbidden: You can only update tasks assigned to you"
            });
        }

        if (req.user.role === "Manager") {
            const isCreator = String(task.createdBy || "") === String(req.user._id);
            const isAssigned = canEmployeeAccessTask(task, req.user);
            const isProjectManager =
                task.project &&
                String(task.project.manager || "") === String(req.user._id);
            const isLegacy = !task.project && !task.createdBy;
            if (!isCreator && !isAssigned && !isProjectManager && !isLegacy) {
                return res.status(403).json({
                    message: "Forbidden: You cannot modify another manager's task"
                });
            }
        }

        const {
            title,
            description,
            assignedEmployee,
            assignedTo,
            project,
            priority,
            dueDate,
            status,
            aiSummary
        } = req.body || {};

        if (status && !ALLOWED_STATUSES.includes(status)) {
            return res.status(400).json({
                message: "Status must be Pending, In Progress, In Review, or Completed"
            });
        }

        const previousPublicId = task.image?.publicId || "";

        if (isEmployee) {
            // Employees can update status, description, aiSummary, and optional attachment on their assigned task
            if (status) task.status = status;
            if (description && String(description).trim()) {
                task.description = String(description).trim();
            }
            if (typeof aiSummary === "string") {
                task.aiSummary = aiSummary.trim();
            }
        } else {
            let resolvedAssignedTo = task.assignedTo;
            let resolvedEmployeeName = assignedEmployee
                ? String(assignedEmployee).trim()
                : task.assignedEmployee;

            if (assignedTo) {
                if (!mongoose.Types.ObjectId.isValid(assignedTo)) {
                    return res.status(400).json({ message: "Invalid assigned user ID" });
                }
                const assignee = await User.findById(assignedTo);
                if (!assignee) {
                    return res.status(404).json({ message: "Assigned user not found" });
                }
                resolvedAssignedTo = assignee._id;
                resolvedEmployeeName = assignee.fullName;
            } else if (resolvedEmployeeName) {
                const matchedUser = await User.findOne({ fullName: resolvedEmployeeName });
                resolvedAssignedTo = matchedUser ? matchedUser._id : null;
            }

            if (!title || !description || !resolvedEmployeeName || !dueDate) {
                return res.status(400).json({
                    message: "Title, description, assigned employee, and due date are required"
                });
            }

            const parsedDate = new Date(dueDate);
            if (Number.isNaN(parsedDate.getTime())) {
                return res.status(400).json({ message: "Please provide a valid due date" });
            }

            if (priority && !ALLOWED_PRIORITIES.includes(priority)) {
                return res.status(400).json({
                    message: "Priority must be Low, Medium, or High"
                });
            }

            if (project === "" || project === null) {
                task.project = null;
            } else if (project) {
                if (!mongoose.Types.ObjectId.isValid(project)) {
                    return res.status(400).json({ message: "Invalid project ID" });
                }
                task.project = project;
            }

            task.title = String(title).trim();
            task.description = String(description).trim();
            task.assignedEmployee = resolvedEmployeeName;
            task.assignedTo = resolvedAssignedTo;
            task.priority = priority || task.priority;
            task.dueDate = parsedDate;
            task.status = status || task.status;
            if (typeof aiSummary === "string") {
                task.aiSummary = aiSummary.trim();
            }
        }

        if (req.file) {
            uploadedResult = await uploadBufferToCloudinary(
                req.file.buffer,
                "pulseworks/tasks"
            );
            task.image = {
                url: uploadedResult.secure_url,
                publicId: uploadedResult.public_id
            };
        }

        await task.save();
        recordUserAction(req, {
            action:
                isEmployee && task.status !== previousStatus
                    ? "changed status of"
                    : "updated",
            entity: "task",
            entityId: task._id,
            details: {
                title: task.title,
                previousStatus,
                status: task.status,
                assignedEmployee: task.assignedEmployee,
                priority: task.priority
            }
        });

        if (
            uploadedResult &&
            previousPublicId &&
            previousPublicId !== uploadedResult.public_id
        ) {
            try {
                await deleteFromCloudinary(previousPublicId);
            } catch (cleanupError) {
                logger.warn("Failed to delete previous task image", {
                    error: cleanupError.message
                });
            }
        }

        await task.populate("assignedTo", "fullName email role");
        await task.populate("project", "name status");

        if (
            !isEmployee &&
            task.assignedTo?.role === "Employee" &&
            String(task.assignedTo._id) !== previousAssigneeId
        ) {
            notifyTaskAssigned(task, req.user.fullName);
        }

        res.status(200).json({
            message: "Task updated successfully!",
            task: formatTask(task)
        });
    } catch (error) {
        if (uploadedResult?.public_id) {
            try {
                await deleteFromCloudinary(uploadedResult.public_id);
            } catch {
                // Ignore cleanup failure
            }
        }
        next(error);
    }
};

// DELETE /api/tasks/:id/image (Admin, Manager)
const deleteTaskImage = async (req, res, next) => {
    try {
        const task = await Task.findById(req.params.id);
        if (!task) {
            return res.status(404).json({ message: "Task not found" });
        }

        const currentPublicId = task.image?.publicId || "";
        if (!currentPublicId) {
            return res.status(400).json({
                message: "No task image found to delete"
            });
        }

        await deleteFromCloudinary(currentPublicId);

        task.image = { url: "", publicId: "" };
        await task.save();
        await task.populate("assignedTo", "fullName email role");
        await task.populate("project", "name status");
        recordUserAction(req, {
            action: "removed image from",
            entity: "task",
            entityId: task._id,
            details: { title: task.title }
        });

        res.status(200).json({
            message: "Task image deleted successfully!",
            task: formatTask(task)
        });
    } catch (error) {
        next(error);
    }
};

// DELETE /api/tasks/:id (Admin only)
const deleteTask = async (req, res, next) => {
    try {
        const deletedTask = await Task.findByIdAndDelete(req.params.id);
        if (!deletedTask) {
            return res.status(404).json({ message: "Task not found" });
        }

        recordUserAction(req, {
            action: "deleted",
            entity: "task",
            entityId: deletedTask._id,
            details: {
                title: deletedTask.title,
                assignedEmployee: deletedTask.assignedEmployee
            }
        });

        if (deletedTask.image?.publicId) {
            try {
                await deleteFromCloudinary(deletedTask.image.publicId);
            } catch (cleanupError) {
                logger.warn("Failed to delete task image from Cloudinary", {
                    error: cleanupError.message
                });
            }
        }

        res.status(200).json({
            message: "Task deleted successfully!",
            task: formatTask(deletedTask)
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getAllTasks,
    getTaskById,
    createTask,
    updateTask,
    deleteTaskImage,
    deleteTask
};
