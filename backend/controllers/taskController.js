const Task = require("../model/Task");

const ALLOWED_PRIORITIES = ["Low", "Medium", "High"];
const ALLOWED_STATUSES = ["Pending", "In Progress", "Completed"];

const formatTask = (task) => ({
    id: task._id,
    title: task.title,
    description: task.description,
    assignedEmployee: task.assignedEmployee,
    priority: task.priority,
    dueDate: task.dueDate ? new Date(task.dueDate).toISOString().split("T")[0] : "",
    status: task.status,
    createdAt: task.createdAt,
    updatedAt: task.updatedAt
});

// GET /tasks
const getAllTasks = async (req, res, next) => {
    try {
        const tasks = await Task.find().sort({ createdAt: -1 });
        res.status(200).json({
            tasks: tasks.map(formatTask)
        });
    } catch (error) {
        next(error);
    }
};

// GET /tasks/:id
const getTaskById = async (req, res, next) => {
    try {
        const task = await Task.findById(req.params.id);
        if (!task) {
            return res.status(404).json({ message: "Task not found" });
        }

        res.status(200).json({
            task: formatTask(task)
        });
    } catch (error) {
        next(error);
    }
};

// POST /tasks
const createTask = async (req, res, next) => {
    try {
        const {
            title,
            description,
            assignedEmployee,
            priority,
            dueDate,
            status
        } = req.body || {};

        if (!title || !description || !assignedEmployee || !dueDate) {
            return res.status(400).json({
                message: "Title, description, assigned employee, and due date are required"
            });
        }

        const parsedDate = new Date(dueDate);
        if (Number.isNaN(parsedDate.getTime())) {
            return res.status(400).json({
                message: "Please provide a valid due date"
            });
        }

        if (priority && !ALLOWED_PRIORITIES.includes(priority)) {
            return res.status(400).json({
                message: "Priority must be Low, Medium, or High"
            });
        }

        if (status && !ALLOWED_STATUSES.includes(status)) {
            return res.status(400).json({
                message: "Status must be Pending, In Progress, or Completed"
            });
        }

        const newTask = new Task({
            title: String(title).trim(),
            description: String(description).trim(),
            assignedEmployee: String(assignedEmployee).trim(),
            priority: priority || "Medium",
            dueDate: parsedDate,
            status: status || "Pending"
        });

        await newTask.save();

        res.status(201).json({
            message: "Task created successfully!",
            task: formatTask(newTask)
        });
    } catch (error) {
        next(error);
    }
};

// PUT /tasks/:id
const updateTask = async (req, res, next) => {
    try {
        const {
            title,
            description,
            assignedEmployee,
            priority,
            dueDate,
            status
        } = req.body || {};

        const task = await Task.findById(req.params.id);
        if (!task) {
            return res.status(404).json({ message: "Task not found" });
        }

        if (!title || !description || !assignedEmployee || !dueDate) {
            return res.status(400).json({
                message: "Title, description, assigned employee, and due date are required"
            });
        }

        const parsedDate = new Date(dueDate);
        if (Number.isNaN(parsedDate.getTime())) {
            return res.status(400).json({
                message: "Please provide a valid due date"
            });
        }

        if (priority && !ALLOWED_PRIORITIES.includes(priority)) {
            return res.status(400).json({
                message: "Priority must be Low, Medium, or High"
            });
        }

        if (status && !ALLOWED_STATUSES.includes(status)) {
            return res.status(400).json({
                message: "Status must be Pending, In Progress, or Completed"
            });
        }

        // Only update allowed task fields
        task.title = String(title).trim();
        task.description = String(description).trim();
        task.assignedEmployee = String(assignedEmployee).trim();
        task.priority = priority || task.priority;
        task.dueDate = parsedDate;
        task.status = status || task.status;

        await task.save();

        res.status(200).json({
            message: "Task updated successfully!",
            task: formatTask(task)
        });
    } catch (error) {
        next(error);
    }
};

// DELETE /tasks/:id
const deleteTask = async (req, res, next) => {
    try {
        const deletedTask = await Task.findByIdAndDelete(req.params.id);
        if (!deletedTask) {
            return res.status(404).json({ message: "Task not found" });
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
    deleteTask
};
