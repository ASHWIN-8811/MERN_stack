import api from "@/services/api";

export const getTeams = async (params = {}) => {
  const response = await api.get("/teams", { params });
  return response.data;
};

export const getTeamById = async (id) => {
  const response = await api.get(`/teams/${id}`);
  return response.data.team;
};

export const createTeam = async (teamData) => {
  const response = await api.post("/teams", teamData);
  return response.data;
};

export const updateTeam = async (id, teamData) => {
  const response = await api.put(`/teams/${id}`, teamData);
  return response.data;
};

export const addTeamMember = async (teamId, memberId) => {
  const response = await api.post(`/teams/${teamId}/members`, { memberId });
  return response.data;
};

export const removeTeamMember = async (teamId, memberId) => {
  const response = await api.delete(`/teams/${teamId}/members/${memberId}`);
  return response.data;
};

export const deleteTeam = async (id) => {
  const response = await api.delete(`/teams/${id}`);
  return response.data;
};
