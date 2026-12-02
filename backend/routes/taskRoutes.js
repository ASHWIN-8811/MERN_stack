const express = require("express");
const validateObjectId = require("../middleware/validateObjectId");
const {
    getAllTasks,
    getTaskById,
    createTask,
    updateTask,
    deleteTask
} = require("../controllers/taskController");

const router = express.Router();

router.get("/", getAllTasks);
router.get("/:id", validateObjectId, getTaskById);
router.post("/", createTask);
router.put("/:id", validateObjectId, updateTask);
router.delete("/:id", validateObjectId, deleteTask);

module.exports = router;
