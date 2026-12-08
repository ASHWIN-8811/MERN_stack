const express = require("express");
const cookieParser = require("cookie-parser");
const dotenv = require("dotenv");

dotenv.config();

const connectDB = require("./config/db");
const helmetConfig = require("./config/helmetConfig");
const corsConfig = require("./config/corsConfig");
const sanitizeMiddleware = require("./middleware/sanitizeMiddleware");
const { notFoundHandler, errorHandler } = require("./middleware/errorMiddleware");

const authRoutes = require("./routes/authRoutes");
const userRoutes = require("./routes/userRoutes");
const taskRoutes = require("./routes/taskRoutes");
const teamRoutes = require("./routes/teamRoutes");
const projectRoutes = require("./routes/projectRoutes");
const employeeRoutes = require("./routes/employeeRoutes");
const aiRoutes = require("./routes/aiRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");

const app = express();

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
        app.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);
        });
    } catch (error) {
        console.error(error.message);
        process.exit(1);
    }
};

startServer();
