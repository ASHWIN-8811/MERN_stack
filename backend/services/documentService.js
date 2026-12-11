const { Pinecone } = require("@pinecone-database/pinecone");

const EMBEDDING_MODEL = "text-embedding-3-small";
const EMBEDDING_DIMENSIONS = 1536;
const CHUNK_SIZE = 1200;
const CHUNK_OVERLAP = 150;
const EMBEDDING_BATCH_SIZE = 64;
const UPSERT_BATCH_SIZE = 100;

let pineconeClient;

const getRequiredConfig = () => {
    const apiKey = (process.env.PINECONE_API_KEY || "").trim();
    const indexName = (process.env.PINECONE_INDEX || "").trim();
    const openaiApiKey = (process.env.OPENAI_API_KEY || "").trim();

    if (!apiKey || !indexName || !openaiApiKey) {
        const error = new Error(
            "Document search is not configured. Set PINECONE_API_KEY, PINECONE_INDEX, and OPENAI_API_KEY."
        );
        error.statusCode = 503;
        throw error;
    }

    return { apiKey, indexName, openaiApiKey };
};

const getNamespace = (teamId) => {
    const { apiKey, indexName } = getRequiredConfig();
    if (!pineconeClient) {
        pineconeClient = new Pinecone({ apiKey });
    }
    return pineconeClient.index(indexName).namespace(String(teamId));
};

const splitTextIntoChunks = (text) => {
    const normalized = String(text || "").replace(/\s+/g, " ").trim();
    const chunks = [];
    let start = 0;

    while (start < normalized.length) {
        let end = Math.min(start + CHUNK_SIZE, normalized.length);
        if (end < normalized.length) {
            const boundary = normalized.lastIndexOf(" ", end);
            if (boundary > start + CHUNK_SIZE / 2) {
                end = boundary;
            }
        }

        const chunk = normalized.slice(start, end).trim();
        if (chunk) chunks.push(chunk);
        if (end === normalized.length) break;
        start = Math.max(end - CHUNK_OVERLAP, start + 1);
    }

    return chunks;
};

const embedTexts = async (texts) => {
    const { openaiApiKey } = getRequiredConfig();
    const vectors = [];

    for (let start = 0; start < texts.length; start += EMBEDDING_BATCH_SIZE) {
        const input = texts.slice(start, start + EMBEDDING_BATCH_SIZE);
        const response = await fetch("https://api.openai.com/v1/embeddings", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${openaiApiKey}`
            },
            body: JSON.stringify({
                model: EMBEDDING_MODEL,
                input,
                dimensions: EMBEDDING_DIMENSIONS
            })
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) {
            const error = new Error(
                data?.error?.message || "Could not generate document embeddings."
            );
            error.statusCode = 502;
            throw error;
        }

        const batch = Array.isArray(data.data) ? data.data : [];
        if (batch.length !== input.length) {
            const error = new Error("The embedding service returned incomplete results.");
            error.statusCode = 502;
            throw error;
        }

        for (const item of batch) {
            if (!Array.isArray(item.embedding) || item.embedding.length !== EMBEDDING_DIMENSIONS) {
                const error = new Error("The embedding service returned an invalid vector.");
                error.statusCode = 502;
                throw error;
            }
            vectors.push(item.embedding);
        }
    }

    return vectors;
};

const upsertDocumentChunks = async ({
    teamId,
    documentId,
    fileName,
    uploadedBy,
    chunks
}) => {
    const embeddings = await embedTexts(chunks);
    const namespace = getNamespace(teamId);
    const records = chunks.map((text, index) => ({
        id: `${documentId}-${index}`,
        values: embeddings[index],
        metadata: {
            tenantId: String(teamId),
            documentId: String(documentId),
            fileName,
            uploadedBy: String(uploadedBy),
            chunkIndex: index,
            text
        }
    }));

    for (let start = 0; start < records.length; start += UPSERT_BATCH_SIZE) {
        await namespace.upsert({
            records: records.slice(start, start + UPSERT_BATCH_SIZE)
        });
    }

    return records.map((record) => record.id);
};

const removeDocumentVectors = async (teamId, documentId) => {
    const namespace = getNamespace(teamId);
    await namespace.deleteMany({
        filter: { documentId: { $eq: String(documentId) } }
    });
};

const findRelevantChunks = async ({ teamId, question, topK = 5 }) => {
    const [embedding] = await embedTexts([question]);
    const namespace = getNamespace(teamId);
    const result = await namespace.query({
        vector: embedding,
        topK,
        filter: { tenantId: { $eq: String(teamId) } },
        includeMetadata: true
    });

    return (result.matches || [])
        .filter((match) => match.metadata && typeof match.metadata.text === "string")
        .map((match) => ({
            fileName: match.metadata.fileName,
            text: match.metadata.text,
            score: match.score
        }));
};

module.exports = {
    splitTextIntoChunks,
    upsertDocumentChunks,
    removeDocumentVectors,
    findRelevantChunks
};
