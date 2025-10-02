// API client config (axios)
import axios from "axios";

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || "http://localhost:4000",
    withCredentials: true,
});

let isRefreshing = false;
let queue = [];
const enqueue = (cb) => queue.push(cb);
const flush = (err) => { const q = [...queue]; queue = []; q.forEach((cb) => cb(err)); };

api.interceptors.response.use(
    (res) => res,
    async (error) => {
        const { response, config } = error || {};
        const code = response?.data?.code;
        const isRefreshCall = config?.url?.includes("/auth/refresh-token");

        if (response?.status === 401 && code === "AT_EXPIRED" && !isRefreshCall) {
            if (isRefreshing) {
                await new Promise((resolve, reject) => enqueue((err) => (err ? reject(err) : resolve())));
                return api(config);
            }
            isRefreshing = true;
            try {
                await api.post("/auth/refresh-token");
                flush(null);
                return api(config);
            } catch (e) {
                flush(e);
                window.dispatchEvent(new CustomEvent("app:force-logout"));
                throw e;
            } finally {
                isRefreshing = false;
            }
        }

        if (isRefreshCall && response?.status === 401) {
            window.dispatchEvent(new CustomEvent("app:force-logout"));
        }
        throw error;
    }
);

export default api;
