import api from "./api";
import { saveBlobAsFile } from "./fileService";

export const createShareLink = async ({
    resourceType,
    resourceId,
    permissions = ["view", "download"],
    expiresAt = null,
    maxDownloads = null
}) => {
    const payload = { resourceType, resourceId, permissions };
    if (expiresAt) {
        payload.expiresAt = expiresAt;
    }
    if (maxDownloads) {
        payload.maxDownloads = Number(maxDownloads);
    }
    const { data } = await api.post("/sharelinks", payload);
    return data;
};

export const getShareLinks = async () => {
    const { data } = await api.get("/sharelinks");
    return data;
};

export const revokeShareLink = async (shareId) => {
    const { data } = await api.patch(`/sharelinks/${shareId}/revoke`);
    return data;
};

export const accessShareLink = async (token) => {
    const { data } = await api.get(`/sharelinks/${token}`);
    return data;
};

export const downloadSharedFile = async (token, fileName) => {
    const response = await api.post(`/sharelinks/${token}/download`, null, {
        responseType: "blob"
    });
    saveBlobAsFile(response.data, fileName);
};
