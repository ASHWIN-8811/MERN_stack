import api from "@/services/api";

export const getLogs = async (limit = 100) => {
  const response = await api.get("/logs", { params: { limit } });
  return response.data;
};
