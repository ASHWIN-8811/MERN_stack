const bcrypt = require("bcryptjs");
const User = require("../model/User");
const {
    formatUser,
    getAllUsers,
    getUserById,
    createUser,
    updateUser,
    deleteUser
} = require("./userController");

const loginUser = async (req, res, next) => {
    try {
        const { email, password } = req.body || {};

        if (!email || !password) {
            return res.status(400).json({
                message: "Email and password are required"
            });
        }

        const normalizedEmail = String(email).toLowerCase().trim();
        const user = await User.findOne({ email: normalizedEmail }).select("+password");

        if (!user) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        const isPasswordValid = await bcrypt.compare(password, user.password);
        if (!isPasswordValid) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        res.status(200).json({
            message: "Login successful!",
            user: formatUser(user)
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    registerUser: createUser,
    loginUser,
    getAllUsers,
    getUserById,
    updateUser,
    deleteUser
};
