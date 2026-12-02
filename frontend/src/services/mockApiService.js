import axios from "axios";

const mockApiClient = axios.create({
  baseURL: "https://jsonplaceholder.typicode.com",
  timeout: 8000,
});

export const fetchMockEmployees = async () => {
  const response = await mockApiClient.get("/users", {
    params: { _limit: 5 },
  });
  return response.data || [];
};

export const fetchMockTodos = async () => {
  const response = await mockApiClient.get("/todos", {
    params: { _limit: 6 },
  });
  return response.data || [];
};
