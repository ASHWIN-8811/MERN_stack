const authorizeRoles = (...allowedRoles) => (req, res, next) => {
    if (!req.user) {
        return res.status(401).json({
            message: "Authentication required"
        });
    }

    if (!allowedRoles.includes(req.user.role)) {
        return res.status(403).json({
            message: `Forbidden: Requires one of the following roles: ${allowedRoles.join(", ")}`
        });
    }

    next();
};

module.exports = authorizeRoles;
