const express = require("express");
const cookieParser = require("cookie-parser");
const dotenv = require("dotenv");
const http = require("http");
const { Server } = require("socket.io");

dotenv.config();

const connectDB = require("./config/db");
const helmetConfig = require("./config/helmetConfig");
const corsConfig = require("./config/corsConfig");
const sanitizeMiddleware = require("./middleware/sanitizeMiddleware");
const { notFoundHandler, errorHandler } = require("./middleware/errorMiddleware");
const { initializeSocketServer } = require("./services/socketService");

const authRoutes = require("./routes/authRoutes");
const userRoutes = require("./routes/userRoutes");
const taskRoutes = require("./routes/taskRoutes");
const teamRoutes = require("./routes/teamRoutes");
const projectRoutes = require("./routes/projectRoutes");
const employeeRoutes = require("./routes/employeeRoutes");
const aiRoutes = require("./routes/aiRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");
const logRoutes = require("./routes/logRoutes");
const logger = require("./services/logger");

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: process.env.FRONTEND_ORIGIN || "http://localhost:5173",
        credentials: true
    }
});

initializeSocketServer(io);

// Security headers and restricted CORS (with credentials for HttpOnly cookies)
app.use(helmetConfig);
app.use(corsConfig);

// Parse cookies, JSON body, and sanitize inputs
app.use(cookieParser());
app.use(express.json());
app.use(sanitizeMiddleware);

app.get("/", (req, res) => {
    res.send("PulseWorks-AI Backend is Running!");
});

// Auth routes (Tasks 11, 12, 13)
app.use("/api/auth", authRoutes);

// User, Team, Project, Task CRUD routes (Tasks 9, 10, 13, 15)
app.use("/api/users", userRoutes);
app.use("/users", userRoutes);

app.use("/api/teams", teamRoutes);
app.use("/teams", teamRoutes);

app.use("/api/projects", projectRoutes);
app.use("/projects", projectRoutes);

app.use("/api/tasks", taskRoutes);
app.use("/tasks", taskRoutes);

// AI Task Auto-Summarizer route (Task 14)
app.use("/api/ai", aiRoutes);

// Role-based Dashboard API (Task 15)
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/logs", logRoutes);

// Employee API routes (Task 8)
app.use("/api/employees", employeeRoutes);
app.use("/employees", employeeRoutes);

// Centralized 404 and error handling
app.use(notFoundHandler);
app.use(errorHandler);

const startServer = async () => {
    try {
        await connectDB();

        const PORT = process.env.PORT || 5000;
        server.listen(PORT, () => {
            logger.info("Server started", { port: PORT });
        });
    } catch (error) {
        logger.error("Server startup failed", {
            error: error.message,
            stack: error.stack
        });
        process.exit(1);
    }
};

startServer();
