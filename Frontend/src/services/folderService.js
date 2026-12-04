import api from "./api";

export const createFolder = async ({ name, parentFolderId = null }) => {
    const { data } = await api.post("/folders", { name, parentFolderId });
    return data;
};

export const getFolders = async (parentFolderId = null) => {
    const params = {};
    if (parentFolderId) {
        params.parentFolderId = parentFolderId;
    }
    const { data } = await api.get("/folders", { params });
    return data;
};

export const getTrashedFolders = async () => {
    const { data } = await api.get("/folders/trash");
    return data;
};

export const renameFolder = async (folderId, newName) => {
    const { data } = await api.patch(`/folders/${folderId}/rename`, { newName });
    return data;
};

export const moveFolder = async (folderId, parentFolderId = null) => {
    const { data } = await api.patch(`/folders/${folderId}/move`, { parentFolderId });
    return data;
};

export const trashFolder = async (folderId) => {
    const { data } = await api.patch(`/folders/${folderId}/trash`);
    return data;
};

export const restoreFolder = async (folderId) => {
    const { data } = await api.patch(`/folders/${folderId}/restore`);
    return data;
};
