import api from "./api";

/**
 * Triggers a browser download from a Blob response.
 */
export const saveBlobAsFile = (blob, fileName) => {
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", fileName);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
};

export const uploadFile = async (file, { folderId = null, onProgress } = {}) => {
    const headers = {
        "Content-Type": file.type || "application/octet-stream",
        "X-File-Name": encodeURIComponent(file.name)
    };

    if (folderId) {
        headers["X-Folder-Id"] = folderId;
    }

    const { data } = await api.post("/files", file, {
        headers,
        onUploadProgress: (event) => {
            if (onProgress && event.total) {
                onProgress(Math.round((event.loaded * 100) / event.total));
            }
        }
    });

    return data;
};

export const getFiles = async ({ folderId = null, search = "", page = 1, limit = 50 } = {}) => {
    const params = { page, limit };
    if (folderId) {
        params.folderId = folderId;
    }
    if (search.trim()) {
        params.search = search.trim();
    }
    const { data } = await api.get("/files", { params });
    return data;
};

export const getTrashedFiles = async () => {
    const { data } = await api.get("/files/trash");
    return data;
};

export const downloadFile = async (fileId, originalName) => {
    const response = await api.get(`/files/${fileId}/download`, {
        responseType: "blob"
    });
    saveBlobAsFile(response.data, originalName);
};

export const renameFile = async (fileId, newName) => {
    const { data } = await api.patch(`/files/${fileId}/rename`, { newName });
    return data;
};

export const moveFile = async (fileId, folderId = null) => {
    const { data } = await api.patch(`/files/${fileId}/move`, { folderId });
    return data;
};

export const trashFile = async (fileId) => {
    const { data } = await api.patch(`/files/${fileId}/trash`);
    return data;
};

export const restoreFile = async (fileId) => {
    const { data } = await api.patch(`/files/${fileId}/restore`);
    return data;
};

export const permanentlyDeleteFile = async (fileId) => {
    const { data } = await api.delete(`/files/${fileId}/permanent`);
    return data;
};
