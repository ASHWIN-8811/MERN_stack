const mongoose = require("mongoose");
const path = require("path");
const pdfParse = require("pdf-parse");
const KnowledgeDocument = require("../model/KnowledgeDocument");
const Team = require("../model/Team");
const {
    splitTextIntoChunks,
    upsertDocumentChunks,
    removeDocumentVectors,
    findRelevantChunks
} = require("../services/documentService");
const { generateDocumentAnswer } = require("../services/aiService");
const { recordUserAction } = require("../services/auditService");
const logger = require("../services/logger");

const MAX_EXTRACTED_CHARACTERS = 500000;

const getAuthorizedTeam = async (req, teamId) => {
    if (!teamId || !mongoose.Types.ObjectId.isValid(teamId)) {
        return { error: "A valid teamId is required.", statusCode: 400 };
    }

    const filter = { _id: teamId };
    if (req.user.role !== "Admin") {
        filter.$or = [
            { leader: req.user._id },
            { members: req.user._id }
        ];
    }

    const team = await Team.findOne(filter).select("_id");
    if (!team) {
        return {
            error: "You do not have access to this team's documents.",
            statusCode: 403
        };
    }

    return { team };
};

const normalizeFileName = (originalName) =>
    path
        .basename(String(originalName || "document.pdf"))
        .replace(/[^\w .()-]/g, "_")
        .slice(0, 150) || "document.pdf";

const uploadDocument = async (req, res, next) => {
    try {
        if (!req.file) {
            return res.status(400).json({ message: "A PDF document is required." });
        }

        const access = await getAuthorizedTeam(req, req.body?.teamId);
        if (access.error) {
            return res.status(access.statusCode).json({ message: access.error });
        }

        if (req.file.buffer.subarray(0, 5).toString() !== "%PDF-") {
            return res.status(400).json({ message: "The uploaded file is not a valid PDF." });
        }

        let extractedText;
        try {
            const parsedPdf = await pdfParse(req.file.buffer);
            extractedText = String(parsedPdf.text || "")
                .slice(0, MAX_EXTRACTED_CHARACTERS)
                .trim();
        } catch (error) {
            return res.status(400).json({ message: "Could not read the uploaded PDF." });
        }

        if (!extractedText) {
            return res.status(400).json({
                message: "No extractable text was found in the uploaded PDF."
            });
        }

        const chunks = splitTextIntoChunks(extractedText);
        if (chunks.length === 0) {
            return res.status(400).json({
                message: "No extractable text was found in the uploaded PDF."
            });
        }

        const documentId = new mongoose.Types.ObjectId();
        const fileName = normalizeFileName(req.file.originalname);
        await upsertDocumentChunks({
            teamId: access.team._id,
            documentId,
            fileName,
            uploadedBy: req.user._id,
            chunks
        });

        let document;
        try {
            document = await KnowledgeDocument.create({
                _id: documentId,
                fileName,
                teamId: access.team._id,
                uploadedBy: req.user._id,
                chunkCount: chunks.length
            });
        } catch (error) {
            try {
                await removeDocumentVectors(access.team._id, documentId);
            } catch (cleanupError) {
                logger.error("Failed to clean up vectors for an unrecorded document", {
                    documentId: String(documentId),
                    error: cleanupError.message
                });
            }
            throw error;
        }

        recordUserAction(req, {
            action: "uploaded",
            entity: "AI document",
            entityId: document._id,
            details: { fileName, teamId: String(access.team._id), chunkCount: chunks.length }
        });

        res.status(201).json({
            message: "PDF uploaded and indexed successfully.",
            document: {
                id: document._id,
                fileName: document.fileName,
                chunkCount: document.chunkCount,
                createdAt: document.createdAt
            }
        });
    } catch (error) {
        next(error);
    }
};

const listDocuments = async (req, res, next) => {
    try {
        const access = await getAuthorizedTeam(req, req.query.teamId);
        if (access.error) {
            return res.status(access.statusCode).json({ message: access.error });
        }

        const documents = await KnowledgeDocument.find({ teamId: access.team._id })
            .select("fileName uploadedBy chunkCount createdAt")
            .sort({ createdAt: -1 });

        res.status(200).json({
            documents: documents.map((document) => ({
                id: document._id,
                fileName: document.fileName,
                uploadedBy: document.uploadedBy,
                chunkCount: document.chunkCount,
                createdAt: document.createdAt
            }))
        });
    } catch (error) {
        next(error);
    }
};

const queryDocuments = async (req, res, next) => {
    try {
        const { teamId, question = "" } = req.body || {};
        const normalizedQuestion = String(question).trim();
        if (!normalizedQuestion || normalizedQuestion.length > 2000) {
            return res.status(400).json({
                message: "Enter a question of no more than 2000 characters."
            });
        }

        const access = await getAuthorizedTeam(req, teamId);
        if (access.error) {
            return res.status(access.statusCode).json({ message: access.error });
        }

        const hasDocuments = await KnowledgeDocument.exists({ teamId: access.team._id });
        if (!hasDocuments) {
            return res.status(404).json({
                message: "This team has no uploaded documents to search."
            });
        }

        const matches = await findRelevantChunks({
            teamId: access.team._id,
            question: normalizedQuestion
        });
        if (matches.length === 0) {
            return res.status(200).json({
                reply: "I could not find relevant information in this team's documents.",
                sources: []
            });
        }

        const context = matches
            .map((match, index) => `[Source ${index + 1}: ${match.fileName}]\n${match.text}`)
            .join("\n\n")
            .slice(0, 12000);
        const answer = await generateDocumentAnswer({
            question: normalizedQuestion,
            context
        });
        const sources = Array.from(new Set(matches.map((match) => match.fileName)));

        recordUserAction(req, {
            action: "queried",
            entity: "AI documents",
            details: { teamId: String(access.team._id), sourceCount: sources.length }
        });

        res.status(200).json({
            reply: answer.reply,
            provider: answer.provider,
            model: answer.model,
            sources
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    uploadDocument,
    listDocuments,
    queryDocuments
};
