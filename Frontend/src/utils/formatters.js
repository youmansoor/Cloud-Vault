export const formatBytes = (bytes = 0) => {
    if (!bytes || bytes <= 0) return "0 B";
    const units = ["B", "KB", "MB", "GB", "TB"];
    const index = Math.min(
        Math.floor(Math.log(bytes) / Math.log(1024)),
        units.length - 1
    );
    const value = bytes / Math.pow(1024, index);
    return `${value.toFixed(index === 0 ? 0 : 1)} ${units[index]}`;
};

export const formatDate = (value) => {
    if (!value) return "—";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "—";
    return date.toLocaleDateString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric"
    });
};

export const getFileCategory = (mimeType = "", name = "") => {
    const lowerMime = mimeType.toLowerCase();
    const lowerName = name.toLowerCase();

    if (lowerMime.startsWith("image/")) return "image";
    if (lowerMime.startsWith("video/")) return "video";
    if (lowerMime.startsWith("audio/")) return "audio";
    if (lowerMime === "application/pdf" || lowerName.endsWith(".pdf")) return "pdf";
    if (
        lowerMime.includes("zip") ||
        lowerMime.includes("tar") ||
        lowerMime.includes("rar") ||
        lowerName.endsWith(".zip")
    ) {
        return "archive";
    }
    return "document";
};
