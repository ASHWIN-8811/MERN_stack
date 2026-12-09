const {
    uploadBufferToCloudinary,
    deleteFromCloudinary
} = require("../config/cloudinaryConfig");
const User = require("../model/User");
const { formatUser } = require("./userController");
const logger = require("../services/logger");
const { recordUserAction } = require("../services/auditService");

// POST /api/auth/profile-image (Protected)
const uploadProfileImage = async (req, res, next) => {
    let uploadedResult = null;

    try {
        if (!req.file) {
            return res.status(400).json({
                message: "Please select an image file (JPG, JPEG, PNG, or WEBP)"
            });
        }

        const user = await User.findById(req.user._id);
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        const previousPublicId = user.profileImage?.publicId || "";

        uploadedResult = await uploadBufferToCloudinary(
            req.file.buffer,
            "pulseworks/profiles"
        );

        user.profileImage = {
            url: uploadedResult.secure_url,
            publicId: uploadedResult.public_id
        };

        await user.save();

        // Remove previous Cloudinary image after database update succeeds
        if (previousPublicId && previousPublicId !== uploadedResult.public_id) {
            try {
                await deleteFromCloudinary(previousPublicId);
            } catch (cleanupError) {
                logger.warn("Failed to delete previous Cloudinary image", {
                    error: cleanupError.message
                });
            }
        }
        recordUserAction(req, {
            action: "uploaded",
            entity: "profile image",
            entityId: user._id
        });

        res.status(200).json({
            message: "Profile image uploaded successfully!",
            profileImage: formatUser(user).profileImage,
            user: formatUser(user)
        });
    } catch (error) {
        // Roll back newly uploaded Cloudinary image if saving to MongoDB failed
        if (uploadedResult?.public_id) {
            try {
                await deleteFromCloudinary(uploadedResult.public_id);
            } catch (cleanupError) {
                logger.warn("Failed to clean up uploaded profile image", {
                    error: cleanupError.message
                });
            }
        }
        next(error);
    }
};

// DELETE /api/auth/profile-image (Protected)
const deleteProfileImage = async (req, res, next) => {
    try {
        const user = await User.findById(req.user._id);
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        const currentPublicId = user.profileImage?.publicId || "";
        if (!currentPublicId) {
            return res.status(400).json({
                message: "No profile image found to delete"
            });
        }

        await deleteFromCloudinary(currentPublicId);

        user.profileImage = {
            url: "",
            publicId: ""
        };

        await user.save();
        recordUserAction(req, {
            action: "deleted",
            entity: "profile image",
            entityId: user._id
        });

        res.status(200).json({
            message: "Profile image deleted successfully!",
            user: formatUser(user)
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    uploadProfileImage,
    deleteProfileImage
};
