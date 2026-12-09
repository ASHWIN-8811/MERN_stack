const auditLogger = require("./auditLogger");

const recordUserAction = (req, { actor, action, entity, entityId, details = {} }) => {
    const user = actor || req.user;
    if (!user || !(user._id || user.id)) {
        throw new Error("Cannot record an audit action without an identified user");
    }

    auditLogger.log({
        level: "info",
        message: `${action} ${entity}`,
        type: "audit",
        action,
        entity,
        entityId: entityId ? String(entityId) : null,
        actor: {
            id: String(user._id || user.id),
            name: user.fullName || user.name,
            email: user.email,
            role: user.role
        },
        details
    });
};

module.exports = { recordUserAction };
