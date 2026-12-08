const User = require("../model/User");
const Team = require("../model/Team");
const Project = require("../model/Project");
const Task = require("../model/Task");

// GET /api/dashboard (Authenticated, role-based workspace data)
const getDashboardStats = async (req, res, next) => {
    try {
        const { _id: userId, role, fullName } = req.user;
        const now = new Date();
        const isAdmin = role === "Admin";

        let teamFilter = {};
        let projectFilter = {};
        let taskFilter = {};

        if (!isAdmin) {
            const userTeams = await Team.find({
                $or: [{ leader: userId }, { members: userId }]
            }).select("_id");
            const teamIds = userTeams.map((t) => t._id);

            teamFilter = { $or: [{ leader: userId }, { members: userId }] };

            if (role === "Manager") {
                projectFilter = { $or: [{ manager: userId }, { team: { $in: teamIds } }] };
                const managedProjects = await Project.find({ manager: userId }).select("_id");
                const managedProjectIds = managedProjects.map((p) => p._id);
                taskFilter = {
                    $or: [
                        { project: { $in: managedProjectIds } },
                        { createdBy: userId },
                        { assignedTo: userId },
                        { project: null, createdBy: null }
                    ]
                };
            } else {
                const assignedProjectIds = await Task.distinct("project", {
                    assignedTo: userId,
                    project: { $ne: null }
                });
                projectFilter = {
                    $or: [
                        { team: { $in: teamIds } },
                        { _id: { $in: assignedProjectIds } }
                    ]
                };
                taskFilter = {
                    $or: [{ assignedTo: userId }, { assignedEmployee: fullName }]
                };
            }
        }

        const [
            totalUsers,
            activeUsers,
            recentUsersList,
            totalTeams,
            projects,
            tasks
        ] = await Promise.all([
            isAdmin ? User.countDocuments({}) : Promise.resolve(null),
            isAdmin ? User.countDocuments({ isActive: { $ne: false } }) : Promise.resolve(null),
            isAdmin
                ? User.find()
                    .select("fullName email role isActive createdAt")
                    .sort({ createdAt: -1 })
                    .limit(5)
                : Promise.resolve([]),
            Team.countDocuments(teamFilter),
            Project.find(projectFilter).sort({ createdAt: -1 }),
            Task.find(taskFilter)
                .populate("assignedTo", "fullName email")
                .populate("project", "name")
                .sort({ createdAt: -1 })
        ]);

        const activeProjects = projects.filter((p) => p.status === "Active").length;
        const completedProjects = projects.filter((p) => p.status === "Completed").length;

        const taskSummary = {
            total: tasks.length,
            pending: tasks.filter((t) => t.status === "Pending").length,
            inProgress: tasks.filter((t) => t.status === "In Progress").length,
            inReview: tasks.filter((t) => t.status === "In Review").length,
            completed: tasks.filter((t) => t.status === "Completed").length,
            overdue: tasks.filter(
                (t) =>
                    t.status !== "Completed" &&
                    t.dueDate &&
                    new Date(t.dueDate) < now
            ).length
        };

        const projectIds = projects.map((p) => p._id);
        const allProjectTasks = projectIds.length
            ? await Task.find({ project: { $in: projectIds } }).select("project status")
            : [];

        const projectProgress = projects.slice(0, 5).map((project) => {
            const pTasks = allProjectTasks.filter(
                (t) => String(t.project) === String(project._id)
            );
            const completed = pTasks.filter((t) => t.status === "Completed").length;
            const total = pTasks.length;
            return {
                id: project._id,
                name: project.name,
                status: project.status,
                totalTasks: total,
                completedTasks: completed,
                progress: total > 0 ? Math.round((completed / total) * 100) : 0
            };
        });

        const recentTasks = tasks.slice(0, 6).map((task) => ({
            id: task._id,
            title: task.title,
            assignedEmployee: task.assignedEmployee,
            priority: task.priority,
            status: task.status,
            dueDate: task.dueDate
                ? new Date(task.dueDate).toISOString().split("T")[0]
                : "",
            project: task.project ? { id: task.project._id, name: task.project.name } : null,
            image: task.image || { url: "", publicId: "" }
        }));

        const recentUsers = recentUsersList.map((u) => ({
            id: u._id,
            fullName: u.fullName,
            email: u.email,
            role: u.role,
            isActive: u.isActive !== false
        }));

        res.status(200).json({
            role,
            workspace: isAdmin ? "admin" : role === "Manager" ? "manager" : "employee",
            stats: {
                totalUsers,
                activeUsers,
                totalTeams,
                totalProjects: projects.length,
                activeProjects,
                completedProjects
            },
            taskSummary,
            projectProgress,
            recentTasks,
            recentUsers
        });
    } catch (error) {
        next(error);
    }
};

module.exports = { getDashboardStats };
