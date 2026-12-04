import api, { setStoredToken } from "./api";

export const register = async ({ name, email, password }) => {
    const { data } = await api.post("/auth/register", { name, email, password });
    if (data.accessToken) {
        setStoredToken(data.accessToken);
    }
    return data;
};

export const login = async ({ email, password }) => {
    const { data } = await api.post("/auth/login", { email, password });
    if (data.accessToken) {
        setStoredToken(data.accessToken);
    }
    return data;
};

export const logout = async () => {
    try {
        await api.post("/auth/logout");
    } finally {
        setStoredToken(null);
    }
};

export const getMe = async () => {
    const { data } = await api.get("/auth/me");
    return data;
};
