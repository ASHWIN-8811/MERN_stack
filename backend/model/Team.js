const mongoose = require("mongoose");

const teamSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, "Team name is required"],
            unique: true,
            trim: true,
            minlength: [2, "Team name must be at least 2 characters"],
            maxlength: [100, "Team name cannot exceed 100 characters"]
        },
        description: {
            type: String,
            trim: true,
            maxlength: [500, "Description cannot exceed 500 characters"],
            default: ""
        },
        leader: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: [true, "Team leader is required"]
        },
        members: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: "User"
            }
        ]
    },
    {
        timestamps: true
    }
);

const Team = mongoose.model("Team", teamSchema);

module.exports = Team;
