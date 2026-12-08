const express = require("express");
const authMiddleware = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");
const upload = require("../middleware/uploadMiddleware");
const validateObjectId = require("../middleware/validateObjectId");
const {
    getAllUsers,
    getAssignableUsers,
    getUserById,
    createUser,
    updateUser,
    toggleUserStatus,
    deleteUser
} = require("../controllers/userController");
const {
    uploadProfileImage,
    deleteProfileImage
} = require("../controllers/profileImageController");

const router = express.Router();

// Profile image endpoints for authenticated users
router.post(
    "/profile-image",
    authMiddleware,
    upload.single("image"),
    uploadProfileImage
);
router.delete("/profile-image", authMiddleware, deleteProfileImage);

// Assignable users list for Admin & Manager dropdowns
router.get(
    "/assignable",
    authMiddleware,
    authorizeRoles("Admin", "Manager"),
    getAssignableUsers
);

// Admin-only User Management CRUD (Tasks 13 & 15)
router.get("/", authMiddleware, authorizeRoles("Admin"), getAllUsers);
router.get(
    "/:id",
    authMiddleware,
    authorizeRoles("Admin"),
    validateObjectId,
    getUserById
);
router.post("/", authMiddleware, authorizeRoles("Admin"), createUser);
router.put(
    "/:id",
    authMiddleware,
    authorizeRoles("Admin"),
    validateObjectId,
    updateUser
);
router.patch(
    "/:id/status",
    authMiddleware,
    authorizeRoles("Admin"),
    validateObjectId,
    toggleUserStatus
);
router.delete(
    "/:id",
    authMiddleware,
    authorizeRoles("Admin"),
    validateObjectId,
    deleteUser
);

module.exports = router;
