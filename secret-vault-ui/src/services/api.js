import axios from "axios";

const API_BASE_URL = "http://localhost:8080"; // Spring Boot

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

/**
 * Send one behavioural sample (31 features)
 */
export const enrollBehaviourSample = async (payload) => {
  const response = await api.post("/enroll",payload);
  return response.data;
};

// api.js
export const registerUser = async (payload) => {
  const response = await api.post("/register", payload);
  return response.data;
};

// api.js
export const loginUser = async (payload) => {
  const response = await api.post("/login", payload);
  return response.data;
};



export default api;
