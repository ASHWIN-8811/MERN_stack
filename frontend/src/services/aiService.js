import api from "@/services/api";

export const summarizeTask = async ({ title, description }) => {
  const response = await api.post("/ai/summarize", { title, description });
  return response.data;
};

export const sendAiChatMessage = async ({ message, history = [] }) => {
  const response = await api.post("/ai/chat", { message, history });
  return {
    ...response.data,
    rateLimitRemaining: response.headers?.["ratelimit-remaining"] ?? null,
    rateLimitLimit: response.headers?.["ratelimit-limit"] ?? null,
  };
};
