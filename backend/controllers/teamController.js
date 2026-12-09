const mongoose = require("mongoose");
const Team = require("../model/Team");
const Project = require("../model/Project");
const User = require("../model/User");
const { recordUserAction } = require("../services/auditService");

const escapeRegex = (text) => String(text).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const formatTeam = (team) => ({
    id: team._id,
    name: team.name,
    description: team.description || "",
    leader: team.leader && team.leader._id
        ? {
            id: team.leader._id,
            fullName: team.leader.fullName,
            email: team.leader.email,
            role: team.leader.role
        }
        : team.leader,
    members: Array.isArray(team.members)
        ? team.members.map((member) =>
            member && member._id
                ? {
                    id: member._id,
                    fullName: member.fullName,
                    email: member.email,
                    role: member.role
                }
                : member
        )
        : [],
    createdAt: team.createdAt,
    updatedAt: team.updatedAt
});

const canAccessTeam = (team, user) => {
    if (user.role === "Admin") return true;
    const userId = String(user._id);
    const leaderId = String(team.leader?._id || team.leader || "");
    if (leaderId === userId) return true;
    return (team.members || []).some(
        (member) => String(member?._id || member) === userId
    );
};

// GET /api/teams
const getAllTeams = async (req, res, next) => {
    try {
        const { search = "", page = "1", limit = "20" } = req.query;
        const filter = {};

        if (req.user.role !== "Admin") {
            filter.$or = [
                { leader: req.user._id },
                { members: req.user._id }
            ];
        }

        if (search && String(search).trim()) {
            const regex = new RegExp(escapeRegex(String(search).trim()), "i");
            filter.name = regex;
        }

        const parsedPage = Math.max(1, parseInt(page, 10) || 1);
        const parsedLimit = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
        const skip = (parsedPage - 1) * parsedLimit;

        const [teams, total] = await Promise.all([
            Team.find(filter)
                .populate("leader", "fullName email role")
                .populate("members", "fullName email role")
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(parsedLimit),
            Team.countDocuments(filter)
        ]);

        res.status(200).json({
            teams: teams.map(formatTeam),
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

// GET /api/teams/:id
const getTeamById = async (req, res, next) => {
    try {
        const team = await Team.findById(req.params.id)
            .populate("leader", "fullName email role")
            .populate("members", "fullName email role");

        if (!team) {
            return res.status(404).json({ message: "Team not found" });
        }

        if (!canAccessTeam(team, req.user)) {
            return res.status(403).json({
                message: "Forbidden: You do not have access to this team"
            });
        }

        res.status(200).json({ team: formatTeam(team) });
    } catch (error) {
        next(error);
    }
};

// POST /api/teams (Admin only)
const createTeam = async (req, res, next) => {
    try {
        const { name, description = "", leader, members = [] } = req.body || {};

        if (!name || !leader) {
            return res.status(400).json({
                message: "Team name and team leader are required"
            });
        }

        if (!mongoose.Types.ObjectId.isValid(leader)) {
            return res.status(400).json({ message: "Invalid leader ID" });
        }

        const leaderUser = await User.findById(leader);
        if (!leaderUser) {
            return res.status(404).json({ message: "Selected leader not found" });
        }

        const uniqueMembers = Array.from(
            new Set(
                (Array.isArray(members) ? members : [])
                    .map(String)
                    .filter((id) => mongoose.Types.ObjectId.isValid(id))
            )
        );

        const existingTeam = await Team.findOne({ name: String(name).trim() });
        if (existingTeam) {
            return res.status(409).json({
                message: "A team with this name already exists"
            });
        }

        const team = new Team({
            name: String(name).trim(),
            description: String(description).trim(),
            leader,
            members: uniqueMembers
        });

        await team.save();
        recordUserAction(req, {
            action: "created",
            entity: "team",
            entityId: team._id,
            details: {
                name: team.name,
                leader: leaderUser.fullName,
                memberCount: team.members.length
            }
        });
        await team.populate("leader", "fullName email role");
        await team.populate("members", "fullName email role");

        res.status(201).json({
            message: "Team created successfully!",
            team: formatTeam(team)
        });
    } catch (error) {
        next(error);
    }
};

// PUT /api/teams/:id (Admin only)
const updateTeam = async (req, res, next) => {
    try {
        const { name, description = "", leader, members } = req.body || {};

        const team = await Team.findById(req.params.id);
        if (!team) {
            return res.status(404).json({ message: "Team not found" });
        }

        if (!name || !leader) {
            return res.status(400).json({
                message: "Team name and team leader are required"
            });
        }

        if (!mongoose.Types.ObjectId.isValid(leader)) {
            return res.status(400).json({ message: "Invalid leader ID" });
        }

        const duplicateTeam = await Team.findOne({
            name: String(name).trim(),
            _id: { $ne: team._id }
        });
        if (duplicateTeam) {
            return res.status(409).json({
                message: "Another team with this name already exists"
            });
        }

        team.name = String(name).trim();
        team.description = String(description).trim();
        team.leader = leader;

        if (Array.isArray(members)) {
            team.members = Array.from(
                new Set(
                    members
                        .map(String)
                        .filter((id) => mongoose.Types.ObjectId.isValid(id))
                )
            );
        }

        await team.save();
        recordUserAction(req, {
            action: "updated",
            entity: "team",
            entityId: team._id,
            details: {
                name: team.name,
                leader: team.leader?.fullName,
                memberCount: team.members.length
            }
        });
        await team.populate("leader", "fullName email role");
        await team.populate("members", "fullName email role");

        res.status(200).json({
            message: "Team updated successfully!",
            team: formatTeam(team)
        });
    } catch (error) {
        next(error);
    }
};

// POST /api/teams/:id/members (Admin or Team Leader)
const addTeamMember = async (req, res, next) => {
    try {
        const { memberId } = req.body || {};

        if (!memberId || !mongoose.Types.ObjectId.isValid(memberId)) {
            return res.status(400).json({ message: "Valid memberId is required" });
        }

        const team = await Team.findById(req.params.id);
        if (!team) {
            return res.status(404).json({ message: "Team not found" });
        }

        const isLeader = String(team.leader) === String(req.user._id);
        if (req.user.role !== "Admin" && !isLeader) {
            return res.status(403).json({
                message: "Forbidden: Only Admin or the team leader can add members"
            });
        }

        const userToAdd = await User.findById(memberId);
        if (!userToAdd) {
            return res.status(404).json({ message: "User not found" });
        }

        const alreadyMember = team.members.some(
            (id) => String(id) === String(memberId)
        );
        if (alreadyMember) {
            return res.status(409).json({
                message: "User is already a member of this team"
            });
        }

        team.members.push(memberId);
        await team.save();
        recordUserAction(req, {
            action: "added member to",
            entity: "team",
            entityId: team._id,
            details: {
                name: team.name,
                memberName: userToAdd.fullName,
                memberEmail: userToAdd.email
            }
        });
        await team.populate("leader", "fullName email role");
        await team.populate("members", "fullName email role");

        res.status(200).json({
            message: "Member added to team!",
            team: formatTeam(team)
        });
    } catch (error) {
        next(error);
    }
};

// DELETE /api/teams/:id/members/:memberId (Admin or Team Leader)
const removeTeamMember = async (req, res, next) => {
    try {
        const { id, memberId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(memberId)) {
            return res.status(400).json({ message: "Invalid member ID" });
        }

        const team = await Team.findById(id);
        if (!team) {
            return res.status(404).json({ message: "Team not found" });
        }

        const isLeader = String(team.leader) === String(req.user._id);
        if (req.user.role !== "Admin" && !isLeader) {
            return res.status(403).json({
                message: "Forbidden: Only Admin or the team leader can remove members"
            });
        }

        const wasMember = team.members.some(
            (existingId) => String(existingId) === String(memberId)
        );
        team.members = team.members.filter(
            (existingId) => String(existingId) !== String(memberId)
        );
        await team.save();
        if (wasMember) {
            recordUserAction(req, {
                action: "removed member from",
                entity: "team",
                entityId: team._id,
                details: {
                    name: team.name,
                    memberId
                }
            });
        }
        await team.populate("leader", "fullName email role");
        await team.populate("members", "fullName email role");

        res.status(200).json({
            message: "Member removed from team!",
            team: formatTeam(team)
        });
    } catch (error) {
        next(error);
    }
};

// DELETE /api/teams/:id (Admin only)
const deleteTeam = async (req, res, next) => {
    try {
        const deletedTeam = await Team.findByIdAndDelete(req.params.id);
        if (!deletedTeam) {
            return res.status(404).json({ message: "Team not found" });
        }

        recordUserAction(req, {
            action: "deleted",
            entity: "team",
            entityId: deletedTeam._id,
            details: { name: deletedTeam.name }
        });
        await Project.updateMany({ team: deletedTeam._id }, { team: null });

        res.status(200).json({
            message: "Team deleted successfully!"
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getAllTeams,
    getTeamById,
    createTeam,
    updateTeam,
    addTeamMember,
    removeTeamMember,
    deleteTeam
};
