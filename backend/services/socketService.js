const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const RevokedToken = require("../model/RevokedToken");
const User = require("../model/User");
const logger = require("./logger");

let io;

const getTokenFromCookie = (cookieHeader = "") => {
    const tokenCookie = cookieHeader
        .split(";")
        .map((cookie) => cookie.trim())
        .find((cookie) => cookie.startsWith("token="));

    if (!tokenCookie) {
        return "";
    }

    try {
        return decodeURIComponent(tokenCookie.slice("token=".length));
    } catch {
        return "";
    }
};

const initializeSocketServer = (socketServer) => {
    io = socketServer;

    io.use(async (socket, next) => {
        try {
            const token = getTokenFromCookie(socket.handshake.headers.cookie);
            if (!token || !process.env.JWT_SECRET) {
                return next(new Error("Authentication required"));
            }

            const decoded = jwt.verify(token, process.env.JWT_SECRET, {
                algorithms: ["HS256"]
            });
            if (
                !decoded ||
                typeof decoded === "string" ||
                typeof decoded.id !== "string" ||
                !Number.isInteger(decoded.exp)
            ) {
                return next(new Error("Invalid authentication token"));
            }

            const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
            if (await RevokedToken.exists({ tokenHash })) {
                return next(new Error("Authentication token has been revoked"));
            }

            const user = await User.findById(decoded.id).select("-password");
            if (!user || user.isActive === false || user.role !== "Employee") {
                return next(new Error("Employee authentication required"));
            }

            socket.user = user;
            socket.data.tokenHash = tokenHash;
            socket.data.expiresAt = decoded.exp * 1000;
            return next();
        } catch (error) {
            if (
                error.name !== "TokenExpiredError" &&
                error.name !== "JsonWebTokenError" &&
                error.name !== "NotBeforeError"
            ) {
                logger.error("Socket authentication failed", {
                    error: error.message
                });
            }
            return next(new Error("Authentication required"));
        }
    });

    io.on("connection", (socket) => {
        const userId = String(socket.user._id);
        socket.join(`user:${userId}`);
        socket.join(`session:${socket.data.tokenHash}`);

        if (Number.isFinite(socket.data.expiresAt)) {
            const timeout = setTimeout(
                () => socket.disconnect(true),
                Math.max(0, socket.data.expiresAt - Date.now())
            );
            socket.on("disconnect", () => clearTimeout(timeout));
        }
    });
};

const notifyTaskAssigned = (task, assignedBy) => {
    const employeeId = task.assignedTo?._id || task.assignedTo?.id;
    if (!io || !employeeId) {
        return;
    }

    io.to(`user:${employeeId}`).emit("task:assigned", {
        task: {
            id: String(task._id),
            title: task.title,
            description: task.description,
            priority: task.priority,
            dueDate: task.dueDate,
            project: task.project?.name || ""
        },
        assignedBy
    });
};

const disconnectTokenSockets = (tokenHash) => {
    if (io && tokenHash) {
        io.in(`session:${tokenHash}`).disconnectSockets(true);
    }
};

module.exports = {
    initializeSocketServer,
    notifyTaskAssigned,
    disconnectTokenSockets
};
