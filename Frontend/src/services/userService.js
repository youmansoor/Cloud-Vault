import api from "./api";

export const getProfile = async () => {
    const { data } = await api.get("/users/profile");
    return data;
};

export const updateProfile = async (name) => {
    const { data } = await api.put("/users/profile", { name });
    return data;
};

export const changePassword = async ({ currentPassword, newPassword }) => {
    const { data } = await api.patch("/users/change-password", {
        currentPassword,
        newPassword
    });
    return data;
};

export const getStorageUsage = async () => {
    const { data } = await api.get("/users/storage");
    return data;
};
