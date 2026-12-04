import axios from "axios";

const TOKEN_KEY = "cloudvault_token";

export const getStoredToken = () => localStorage.getItem(TOKEN_KEY);

export const setStoredToken = (token) => {
    if (token) {
        localStorage.setItem(TOKEN_KEY, token);
    } else {
        localStorage.removeItem(TOKEN_KEY);
    }
};

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || "/api"
});

api.interceptors.request.use((config) => {
    const token = getStoredToken();
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

/**
 * Extracts a readable error message from an Axios error.
 */
export const getErrorMessage = (error, fallback = "Something went wrong") => {
    return (
        error?.response?.data?.message ||
        error?.message ||
        fallback
    );
};

export default api;
