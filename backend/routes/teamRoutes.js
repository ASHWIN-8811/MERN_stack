const express = require("express");
const authMiddleware = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");
const validateObjectId = require("../middleware/validateObjectId");
const {
    getAllTeams,
    getTeamById,
    createTeam,
    updateTeam,
    addTeamMember,
    removeTeamMember,
    deleteTeam
} = require("../controllers/teamController");

const router = express.Router();

router.use(authMiddleware);

router.get("/", getAllTeams);
router.get("/:id", validateObjectId, getTeamById);
router.post("/", authorizeRoles("Admin"), createTeam);
router.put("/:id", authorizeRoles("Admin"), validateObjectId, updateTeam);
router.post(
    "/:id/members",
    authorizeRoles("Admin", "Manager"),
    validateObjectId,
    addTeamMember
);
router.delete(
    "/:id/members/:memberId",
    authorizeRoles("Admin", "Manager"),
    validateObjectId,
    removeTeamMember
);
router.delete("/:id", authorizeRoles("Admin"), validateObjectId, deleteTeam);

module.exports = router;
