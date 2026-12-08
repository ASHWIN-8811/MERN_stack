const mongoose = require("mongoose");

const taskSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: [true, "Task title is required"],
            trim: true,
            minlength: [3, "Task title must be at least 3 characters"],
            maxlength: [150, "Task title cannot exceed 150 characters"]
        },
        description: {
            type: String,
            required: [true, "Task description is required"],
            trim: true,
            maxlength: [2000, "Description cannot exceed 2000 characters"]
        },
        assignedEmployee: {
            type: String,
            required: [true, "Assigned employee is required"],
            trim: true
        },
        assignedTo: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },
        project: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Project",
            default: null
        },
        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },
        priority: {
            type: String,
            enum: {
                values: ["Low", "Medium", "High"],
                message: "Priority must be Low, Medium, or High"
            },
            default: "Medium",
            required: [true, "Priority is required"]
        },
        dueDate: {
            type: Date,
            required: [true, "Due date is required"]
        },
        status: {
            type: String,
            enum: {
                values: ["Pending", "In Progress", "In Review", "Completed"],
                message: "Status must be Pending, In Progress, In Review, or Completed"
            },
            default: "Pending",
            required: [true, "Task status is required"]
        },
        aiSummary: {
            type: String,
            trim: true,
            default: ""
        },
        image: {
            url: {
                type: String,
                default: ""
            },
            publicId: {
                type: String,
                default: ""
            }
        }
    },
    {
        timestamps: true
    }
);

const Task = mongoose.model("Task", taskSchema);

module.exports = Task;
