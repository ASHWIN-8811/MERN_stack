const mongoose = require("mongoose");

const projectSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, "Project name is required"],
            trim: true,
            minlength: [3, "Project name must be at least 3 characters"],
            maxlength: [150, "Project name cannot exceed 150 characters"]
        },
        description: {
            type: String,
            required: [true, "Project description is required"],
            trim: true,
            maxlength: [2000, "Description cannot exceed 2000 characters"]
        },
        startDate: {
            type: Date,
            required: [true, "Start date is required"]
        },
        endDate: {
            type: Date,
            required: [true, "End date is required"]
        },
        manager: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: [true, "Project manager is required"]
        },
        team: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Team",
            default: null
        },
        status: {
            type: String,
            enum: {
                values: ["Planning", "Active", "On Hold", "Completed"],
                message: "Status must be Planning, Active, On Hold, or Completed"
            },
            default: "Planning",
            required: [true, "Project status is required"]
        }
    },
    {
        timestamps: true
    }
);

const Project = mongoose.model("Project", projectSchema);

module.exports = Project;
