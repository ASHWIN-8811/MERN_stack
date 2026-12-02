const express = require("express");
const validateObjectId = require("../middleware/validateObjectId");
const {
    getAllUsers,
    getUserById,
    createUser,
    updateUser,
    deleteUser
} = require("../controllers/userController");

const router = express.Router();

router.get("/", getAllUsers);
router.get("/:id", validateObjectId, getUserById);
router.post("/", createUser);
router.put("/:id", validateObjectId, updateUser);
router.delete("/:id", validateObjectId, deleteUser);

module.exports = router;
