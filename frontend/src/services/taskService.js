import api from "@/services/api";

const buildTaskPayload = (taskData, imageFile) => {
  if (!imageFile) {
    return taskData;
  }

  const formData = new FormData();
  Object.entries(taskData).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      formData.append(key, value);
    }
  });
  formData.append("image", imageFile);
  return formData;
};

export const getTasks = async (params = {}) => {
  const response = await api.get("/tasks", { params });
  return response.data;
};

export const getTaskById = async (id) => {
  const response = await api.get(`/tasks/${id}`);
  return response.data.task;
};

export const createTask = async (taskData, imageFile = null) => {
  const payload = buildTaskPayload(taskData, imageFile);
  const response = await api.post("/tasks", payload);
  return response.data;
};

export const updateTask = async (id, taskData, imageFile = null) => {
  const payload = buildTaskPayload(taskData, imageFile);
  const response = await api.put(`/tasks/${id}`, payload);
  return response.data;
};

export const deleteTaskImage = async (id) => {
  const response = await api.delete(`/tasks/${id}/image`);
  return response.data;
};

export const deleteTask = async (id) => {
  const response = await api.delete(`/tasks/${id}`);
  return response.data;
};
