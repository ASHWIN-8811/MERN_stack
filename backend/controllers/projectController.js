const mongoose = require("mongoose");
const Project = require("../model/Project");
const Task = require("../model/Task");
const Team = require("../model/Team");
const User = require("../model/User");
const { recordUserAction } = require("../services/auditService");

const ALLOWED_STATUSES = ["Planning", "Active", "On Hold", "Completed"];

const escapeRegex = (text) => String(text).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const computeProgressMap = async (projectIds) => {
    if (!projectIds.length) return new Map();

    const stats = await Task.aggregate([
        { $match: { project: { $in: projectIds } } },
        {
            $group: {
                _id: "$project",
                totalTasks: { $sum: 1 },
                completedTasks: {
                    $sum: { $cond: [{ $eq: ["$status", "Completed"] }, 1, 0] }
                }
            }
        }
    ]);

    const map = new Map();
    for (const item of stats) {
        const total = item.totalTasks || 0;
        const completed = item.completedTasks || 0;
        map.set(String(item._id), {
            totalTasks: total,
            completedTasks: completed,
            progress: total > 0 ? Math.round((completed / total) * 100) : 0
        });
    }
    return map;
};

const formatProject = (project, progressInfo = { totalTasks: 0, completedTasks: 0, progress: 0 }) => ({
    id: project._id,
    name: project.name,
    description: project.description,
    startDate: project.startDate
        ? new Date(project.startDate).toISOString().split("T")[0]
        : "",
    endDate: project.endDate
        ? new Date(project.endDate).toISOString().split("T")[0]
        : "",
    manager: project.manager && project.manager._id
        ? {
            id: project.manager._id,
            fullName: project.manager.fullName,
            email: project.manager.email,
            role: project.manager.role
        }
        : project.manager,
    team: project.team && project.team._id
        ? {
            id: project.team._id,
            name: project.team.name
        }
        : project.team || null,
    status: project.status,
    totalTasks: progressInfo.totalTasks,
    completedTasks: progressInfo.completedTasks,
    progress: progressInfo.progress,
    createdAt: project.createdAt,
    updatedAt: project.updatedAt
});

const getAccessibleTeamIds = async (userId) => {
    const teams = await Team.find({
        $or: [{ leader: userId }, { members: userId }]
    }).select("_id");
    return teams.map((t) => t._id);
};

const canUserAccessProject = async (project, user) => {
    if (user.role === "Admin") {
        return true;
    }

    const userId = String(user._id);
    const isManager = String(project.manager?._id || project.manager) === userId;
    const isTeamMember =
        project.team &&
        (String(project.team.leader) === userId ||
            (project.team.members || []).some((member) => String(member) === userId));
    const hasAssignedTask = await Task.exists({
        project: project._id,
        assignedTo: user._id
    });

    return isManager || isTeamMember || Boolean(hasAssignedTask);
};

// GET /api/projects
const getAllProjects = async (req, res, next) => {
    try {
        const { search = "", status = "", page = "1", limit = "20" } = req.query;
        const filter = {};

        if (req.user.role === "Manager") {
            const teamIds = await getAccessibleTeamIds(req.user._id);
            filter.$or = [{ manager: req.user._id }, { team: { $in: teamIds } }];
        } else if (req.user.role === "Employee") {
            const [teamIds, assignedTaskProjects] = await Promise.all([
                getAccessibleTeamIds(req.user._id),
                Task.distinct("project", {
                    assignedTo: req.user._id,
                    project: { $ne: null }
                })
            ]);
            filter.$or = [
                { team: { $in: teamIds } },
                { _id: { $in: assignedTaskProjects } }
            ];
        }

        if (search && String(search).trim()) {
            const regex = new RegExp(escapeRegex(String(search).trim()), "i");
            filter.name = regex;
        }

        if (status && ALLOWED_STATUSES.includes(status)) {
            filter.status = status;
        }

        const parsedPage = Math.max(1, parseInt(page, 10) || 1);
        const parsedLimit = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
        const skip = (parsedPage - 1) * parsedLimit;

        const [projects, total] = await Promise.all([
            Project.find(filter)
                .populate("manager", "fullName email role")
                .populate("team", "name")
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(parsedLimit),
            Project.countDocuments(filter)
        ]);

        const progressMap = await computeProgressMap(projects.map((p) => p._id));

        res.status(200).json({
            projects: projects.map((project) =>
                formatProject(
                    project,
                    progressMap.get(String(project._id)) || {
                        totalTasks: 0,
                        completedTasks: 0,
                        progress: 0
                    }
                )
            ),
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

// GET /api/projects/:id
const getProjectById = async (req, res, next) => {
    try {
        const project = await Project.findById(req.params.id)
            .populate("manager", "fullName email role")
            .populate("team", "name leader members");

        if (!project) {
            return res.status(404).json({ message: "Project not found" });
        }

        if (!(await canUserAccessProject(project, req.user))) {
            return res.status(403).json({
                message: "Forbidden: You do not have access to this project"
            });
        }

        const progressMap = await computeProgressMap([project._id]);
        res.status(200).json({
            project: formatProject(
                project,
                progressMap.get(String(project._id)) || {
                    totalTasks: 0,
                    completedTasks: 0,
                    progress: 0
                }
            )
        });
    } catch (error) {
        next(error);
    }
};

// GET /api/projects/:id/tasks
const getProjectTasks = async (req, res, next) => {
    try {
        const project = await Project.findById(req.params.id)
            .populate("manager", "fullName")
            .populate("team", "leader members");

        if (!project) {
            return res.status(404).json({ message: "Project not found" });
        }

        if (!(await canUserAccessProject(project, req.user))) {
            return res.status(403).json({
                message: "Forbidden: You do not have access to this project's tasks"
            });
        }

        const tasks = await Task.find({ project: project._id })
            .select("title assignedEmployee assignedTo priority status dueDate")
            .populate("assignedTo", "fullName")
            .sort({ createdAt: -1 });

        res.status(200).json({
            tasks: tasks.map((task) => ({
                id: task._id,
                title: task.title,
                assignedEmployee: task.assignedTo?.fullName || task.assignedEmployee,
                priority: task.priority,
                status: task.status,
                dueDate: task.dueDate
                    ? new Date(task.dueDate).toISOString().split("T")[0]
                    : ""
            }))
        });
    } catch (error) {
        next(error);
    }
};

// POST /api/projects (Admin, Manager)
const createProject = async (req, res, next) => {
    try {
        const {
            name,
            description,
            startDate,
            endDate,
            manager,
            team,
            status = "Planning"
        } = req.body || {};

        if (!name || !description || !startDate || !endDate) {
            return res.status(400).json({
                message: "Project name, description, start date, and end date are required"
            });
        }

        const start = new Date(startDate);
        const end = new Date(endDate);
        if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
            return res.status(400).json({
                message: "Please provide valid start and end dates"
            });
        }

        if (end < start) {
            return res.status(400).json({
                message: "End date must be on or after start date"
            });
        }

        if (!ALLOWED_STATUSES.includes(status)) {
            return res.status(400).json({
                message: "Status must be Planning, Active, On Hold, or Completed"
            });
        }

        const resolvedManagerId =
            req.user.role === "Admin" && manager ? manager : manager || req.user._id;

        if (!mongoose.Types.ObjectId.isValid(resolvedManagerId)) {
            return res.status(400).json({ message: "Invalid project manager ID" });
        }

        const managerExists = await User.exists({ _id: resolvedManagerId });
        if (!managerExists) {
            return res.status(404).json({ message: "Selected project manager not found" });
        }

        let resolvedTeamId = null;
        if (team) {
            if (!mongoose.Types.ObjectId.isValid(team)) {
                return res.status(400).json({ message: "Invalid team ID" });
            }
            const teamExists = await Team.exists({ _id: team });
            if (!teamExists) {
                return res.status(404).json({ message: "Selected team not found" });
            }
            resolvedTeamId = team;
        }

        const project = new Project({
            name: String(name).trim(),
            description: String(description).trim(),
            startDate: start,
            endDate: end,
            manager: resolvedManagerId,
            team: resolvedTeamId,
            status
        });

        await project.save();
        recordUserAction(req, {
            action: "created",
            entity: "project",
            entityId: project._id,
            details: { name: project.name, status: project.status }
        });
        await project.populate("manager", "fullName email role");
        await project.populate("team", "name");

        res.status(201).json({
            message: "Project created successfully!",
            project: formatProject(project)
        });
    } catch (error) {
        next(error);
    }
};

// PUT /api/projects/:id (Admin, or Manager who owns project)
const updateProject = async (req, res, next) => {
    try {
        const project = await Project.findById(req.params.id);
        if (!project) {
            return res.status(404).json({ message: "Project not found" });
        }

        if (
            req.user.role !== "Admin" &&
            String(project.manager) !== String(req.user._id)
        ) {
            return res.status(403).json({
                message: "Forbidden: Only Admin or the assigned project manager can update this project"
            });
        }

        const {
            name,
            description,
            startDate,
            endDate,
            manager,
            team,
            status
        } = req.body || {};

        if (!name || !description || !startDate || !endDate) {
            return res.status(400).json({
                message: "Project name, description, start date, and end date are required"
            });
        }

        const start = new Date(startDate);
        const end = new Date(endDate);
        if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
            return res.status(400).json({
                message: "Please provide valid start and end dates"
            });
        }

        if (end < start) {
            return res.status(400).json({
                message: "End date must be on or after start date"
            });
        }

        if (status && !ALLOWED_STATUSES.includes(status)) {
            return res.status(400).json({
                message: "Status must be Planning, Active, On Hold, or Completed"
            });
        }

        project.name = String(name).trim();
        project.description = String(description).trim();
        project.startDate = start;
        project.endDate = end;
        if (status) {
            project.status = status;
        }
        if (req.user.role === "Admin" && manager && mongoose.Types.ObjectId.isValid(manager)) {
            project.manager = manager;
        }
        if (team === "" || team === null) {
            project.team = null;
        } else if (team) {
            if (!mongoose.Types.ObjectId.isValid(team)) {
                return res.status(400).json({ message: "Invalid team ID" });
            }
            project.team = team;
        }

        await project.save();
        recordUserAction(req, {
            action: "updated",
            entity: "project",
            entityId: project._id,
            details: { name: project.name, status: project.status }
        });
        await project.populate("manager", "fullName email role");
        await project.populate("team", "name");

        const progressMap = await computeProgressMap([project._id]);
        res.status(200).json({
            message: "Project updated successfully!",
            project: formatProject(
                project,
                progressMap.get(String(project._id)) || {
                    totalTasks: 0,
                    completedTasks: 0,
                    progress: 0
                }
            )
        });
    } catch (error) {
        next(error);
    }
};

// DELETE /api/projects/:id (Admin only)
const deleteProject = async (req, res, next) => {
    try {
        const deleted = await Project.findByIdAndDelete(req.params.id);
        if (!deleted) {
            return res.status(404).json({ message: "Project not found" });
        }

        recordUserAction(req, {
            action: "deleted",
            entity: "project",
            entityId: deleted._id,
            details: { name: deleted.name, status: deleted.status }
        });
        await Task.updateMany({ project: deleted._id }, { project: null });

        res.status(200).json({
            message: "Project deleted successfully!"
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getAllProjects,
    getProjectById,
    getProjectTasks,
    createProject,
    updateProject,
    deleteProject
};
