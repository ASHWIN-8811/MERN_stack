const express = require("express");
const authMiddleware = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");
const sanitizeMiddleware = require("../middleware/sanitizeMiddleware");
const upload = require("../middleware/uploadMiddleware");
const validateObjectId = require("../middleware/validateObjectId");
const {
    getAllTasks,
    getTaskById,
    createTask,
    updateTask,
    deleteTaskImage,
    deleteTask
} = require("../controllers/taskController");

const router = express.Router();

router.use(authMiddleware);

router.get("/", getAllTasks);
router.get("/:id", validateObjectId, getTaskById);
router.post(
    "/",
    authorizeRoles("Admin", "Manager"),
    upload.single("image"),
    sanitizeMiddleware,
    createTask
);
router.put(
    "/:id",
    validateObjectId,
    upload.single("image"),
    sanitizeMiddleware,
    updateTask
);
router.delete(
    "/:id/image",
    authorizeRoles("Admin", "Manager"),
    validateObjectId,
    deleteTaskImage
);
router.delete("/:id", authorizeRoles("Admin"), validateObjectId, deleteTask);

module.exports = router;
