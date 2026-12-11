const mongoose = require("mongoose");

const knowledgeDocumentSchema = new mongoose.Schema(
    {
        fileName: {
            type: String,
            required: true,
            trim: true,
            maxlength: 150
        },
        teamId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Team",
            required: true,
            index: true
        },
        uploadedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        chunkCount: {
            type: Number,
            required: true,
            min: 1
        }
    },
    {
        timestamps: true
    }
);

knowledgeDocumentSchema.index({ teamId: 1, createdAt: -1 });

module.exports = mongoose.model("KnowledgeDocument", knowledgeDocumentSchema);
