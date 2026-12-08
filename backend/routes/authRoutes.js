const express = require("express");
const authMiddleware = require("../middleware/authMiddleware");
const { authRateLimiter } = require("../middleware/rateLimitMiddleware");
const upload = require("../middleware/uploadMiddleware");
const {
    registerUser,
    loginUser,
    logoutUser,
    getMe
} = require("../controllers/authController");
const {
    uploadProfileImage,
    deleteProfileImage
} = require("../controllers/profileImageController");

const router = express.Router();

// Authentication routes (Tasks 12 & 13)
router.post("/register", authRateLimiter, registerUser);
router.post("/login", authRateLimiter, loginUser);
router.post("/logout", authMiddleware.allowRevoked, logoutUser);
router.get("/me", authMiddleware, getMe);

// Authenticated profile image upload & delete (Task 11)
router.post(
    "/profile-image",
    authMiddleware,
    upload.single("image"),
    uploadProfileImage
);
router.delete("/profile-image", authMiddleware, deleteProfileImage);

module.exports = router;
