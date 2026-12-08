const express = require("express");
const authMiddleware = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");
const validateObjectId = require("../middleware/validateObjectId");
const {
    getAllProjects,
    getProjectById,
    createProject,
    updateProject,
    deleteProject
} = require("../controllers/projectController");

const router = express.Router();

router.use(authMiddleware);

router.get("/", getAllProjects);
router.get("/:id", validateObjectId, getProjectById);
router.post("/", authorizeRoles("Admin", "Manager"), createProject);
router.put(
    "/:id",
    authorizeRoles("Admin", "Manager"),
    validateObjectId,
    updateProject
);
router.delete("/:id", authorizeRoles("Admin"), validateObjectId, deleteProject);

module.exports = router;
