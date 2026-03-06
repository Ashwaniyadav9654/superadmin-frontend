import axios from "axios";
import { useAuth } from "@clerk/nextjs";

export function useApi() {
  const { getToken } = useAuth();

  const instance = axios.create({
    baseURL: process.env.NEXT_PUBLIC_ALIGNAI_BACKEND_URL || "http://localhost:3333", 
  });

  // Add token automatically to every request
  instance.interceptors.request.use(async (config) => {
    const token = await getToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  });

  return instance;
}
