import axios from "axios";

import { getToken } from "@/lib/auth";

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_BASE_URL
});

api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export async function signupUser(payload: {
  full_name: string;
  email: string;
  password: string;
  role: string;
}) {
  const { data } = await api.post("/auth/signup", payload);
  return data;
}

export async function loginUser(payload: { email: string; password: string }) {
  const { data } = await api.post("/auth/login", payload);
  return data;
}

export async function getCurrentUser() {
  const { data } = await api.get("/auth/me");
  return data;
}

export async function updateProfile(payload: { full_name: string; email: string }) {
  const { data } = await api.put("/auth/me", payload);
  return data;
}

export async function changePassword(payload: {
  current_password: string;
  new_password: string;
}) {
  const { data } = await api.put("/auth/me/password", payload);
  return data;
}

export async function uploadDocument(formData: FormData) {
  const { data } = await api.post("/documents/upload", formData, {
    headers: { "Content-Type": "multipart/form-data" }
  });
  return data;
}

export async function listDocuments() {
  const { data } = await api.get("/documents");
  return data;
}

export async function askQuestion(payload: {
  question: string;
  session_id?: number | null;
  top_k?: number;
}) {
  const { data } = await api.post("/chat", payload);
  return data;
}

export async function getChatHistory() {
  const { data } = await api.get("/chat/history");
  return data;
}

export async function submitFeedback(payload: {
  message_id: number;
  rating: "positive" | "negative";
  comment?: string;
}) {
  const { data } = await api.post("/feedback", payload);
  return data;
}

export async function getDashboardStats() {
  const { data } = await api.get("/admin/dashboard");
  return data;
}

