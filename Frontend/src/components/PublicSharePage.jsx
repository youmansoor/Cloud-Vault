import React, { useEffect, useState } from "react";
import { CloudLogo, DownloadIcon, FileIcon, FolderIcon } from "./Icons";
import { accessShareLink, downloadSharedFile } from "../services/shareService";
import { getErrorMessage } from "../services/api";
import { formatBytes, formatDate } from "../utils/formatters";

export default function PublicSharePage({ token, onBackHome }) {
    const [share, setShare] = useState(null);
    const [loading, setLoading] = useState(true);
    const [downloading, setDownloading] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        const load = async () => {
            setLoading(true);
            setError("");
            try {
                const data = await accessShareLink(token);
                setShare(data.share);
            } catch (err) {
                setError(getErrorMessage(err, "Share link is invalid or expired"));
            } finally {
                setLoading(false);
            }
        };
        load();
    }, [token]);

    const handleDownload = async () => {
        if (!share?.resource?.name) return;
        setDownloading(true);
        try {
            await downloadSharedFile(token, share.resource.name);
        } catch (err) {
            setError(getErrorMessage(err, "Download failed"));
        } finally {
            setDownloading(false);
        }
    };

    const resource = share?.resource;
    const canDownload =
        resource?.type === "file" && share?.permissions?.includes("download");

    return (
        <div className="auth-shell">
            <div className="auth-card">
                <div className="auth-brand">
                    <div className="brand-badge">
                        <CloudLogo size={28} />
                    </div>
                    <div>
                        <h1>CloudVault Share</h1>
                        <p>Shared resource access</p>
                    </div>
                </div>

                {loading ? (
                    <div className="empty-state">Loading shared item...</div>
                ) : error ? (
                    <div className="stack-form">
                        <div className="alert error">{error}</div>
                        <button type="button" className="btn ghost" onClick={onBackHome}>
                            Go to CloudVault
                        </button>
                    </div>
                ) : (
                    <div className="share-preview">
                        <div className="share-item">
                            <span className="folder-tint">
                                {resource.type === "folder" ? (
                                    <FolderIcon size={28} />
                                ) : (
                                    <FileIcon size={28} />
                                )}
                            </span>
                            <div>
                                <div className="share-title">{resource.name}</div>
                                <div className="muted">
                                    {resource.type === "file"
                                        ? `${formatBytes(resource.size)} • ${resource.mimeType}`
                                        : "Shared Folder"}
                                </div>
                            </div>
                        </div>

                        {share.expiresAt && (
                            <p className="muted">Expires on {formatDate(share.expiresAt)}</p>
                        )}

                        <div className="action-group">
                            {canDownload && (
                                <button
                                    type="button"
                                    className="btn primary full"
                                    onClick={handleDownload}
                                    disabled={downloading}
                                >
                                    <DownloadIcon size={16} />
                                    {downloading ? "Downloading..." : "Download File"}
                                </button>
                            )}
                            <button type="button" className="btn ghost full" onClick={onBackHome}>
                                Open CloudVault
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
