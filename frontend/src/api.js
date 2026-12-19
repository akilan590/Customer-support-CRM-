import axios from "axios";
export const api = axios.create({ baseURL: "/api" });
api.interceptors.request.use((config) => {
  if (sessionStorage.token && !config.headers.Authorization)
    config.headers.Authorization = "Bearer " + sessionStorage.token;
  return config;
});
export function report(e) {
  if (axios.isAxiosError(e)) {
    if (e.response?.status === 401 && sessionStorage.token) {
      sessionStorage.clear();
      location.reload();
    }
    return String(e.response?.data.message || "Unable to reach the server.");
  }
  return "Please try again.";
}
