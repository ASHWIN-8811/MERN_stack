const express = require("express");
const validateObjectId = require("../middleware/validateObjectId");
const {
    registerUser,
    loginUser,
    getAllUsers,
    getUserById,
    updateUser,
    deleteUser
} = require("../controllers/authController");

const router = express.Router();

router.post("/register", registerUser);
router.post("/login", loginUser);
router.get("/users", getAllUsers);
router.get("/users/:id", validateObjectId, getUserById);
router.put("/users/:id", validateObjectId, updateUser);
router.delete("/users/:id", validateObjectId, deleteUser);

module.exports = router;
