const express = require("express");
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
const employeeRoutes = require("./routes/employeeRoutes");

const app = express();

// Security headers and restricted CORS before API routes
app.use(helmetConfig);
app.use(corsConfig);

// Parse JSON body and sanitize inputs against MongoDB operator injection
app.use(express.json());
app.use(sanitizeMiddleware);

app.get("/", (req, res) => {
    res.send("PulseWorks-AI Backend is Running!");
});

// Auth routes
app.use("/api/auth", authRoutes);

// User CRUD routes (both /api/users and /users)
app.use("/api/users", userRoutes);
app.use("/users", userRoutes);

// Task CRUD routes (both /api/tasks and /tasks)
app.use("/api/tasks", taskRoutes);
app.use("/tasks", taskRoutes);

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
