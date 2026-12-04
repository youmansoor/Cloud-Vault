import React, { useEffect, useState } from "react";
import { FileIcon, FolderIcon, RestoreIcon, TrashIcon } from "./Icons";
import { getTrashedFiles, permanentlyDeleteFile, restoreFile } from "../services/fileService";
import { getTrashedFolders, restoreFolder } from "../services/folderService";
import { getErrorMessage } from "../services/api";
import { formatBytes, formatDate } from "../utils/formatters";

export default function TrashView({ onNotify, onStorageChange }) {
    const [folders, setFolders] = useState([]);
    const [files, setFiles] = useState([]);
    const [loading, setLoading] = useState(true);

    const loadTrash = async () => {
        setLoading(true);
        try {
            const [folderRes, fileRes] = await Promise.all([
                getTrashedFolders(),
                getTrashedFiles()
            ]);
            setFolders(folderRes.folders || []);
            setFiles(fileRes.files || []);
        } catch (err) {
            onNotify(getErrorMessage(err, "Failed to load recycle bin"), "error");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadTrash();
    }, []);

    const handleRestoreFolder = async (folder) => {
        try {
            await restoreFolder(folder.id);
            onNotify(`Restored folder "${folder.name}"`, "success");
            loadTrash();
        } catch (err) {
            onNotify(getErrorMessage(err, "Failed to restore folder"), "error");
        }
    };

    const handleRestoreFile = async (file) => {
        try {
            await restoreFile(file.id);
            onNotify(`Restored "${file.originalName}"`, "success");
            loadTrash();
        } catch (err) {
            onNotify(getErrorMessage(err, "Failed to restore file"), "error");
        }
    };

    const handleDeleteFile = async (file) => {
        if (!window.confirm(`Permanently delete "${file.originalName}"? This cannot be undone.`)) {
            return;
        }
        try {
            await permanentlyDeleteFile(file.id);
            onNotify(`Permanently deleted "${file.originalName}"`, "success");
            onStorageChange?.();
            loadTrash();
        } catch (err) {
            onNotify(getErrorMessage(err, "Failed to delete file"), "error");
        }
    };

    return (
        <div className="panel">
            <div className="panel-header">
                <div>
                    <h2>Recycle Bin</h2>
                    <p className="muted">Restore trashed items or permanently remove files to free storage.</p>
                </div>
            </div>

            {loading ? (
                <div className="empty-state">Loading recycle bin...</div>
            ) : folders.length === 0 && files.length === 0 ? (
                <div className="empty-state">Recycle bin is empty.</div>
            ) : (
                <div className="table-wrap">
                    <table className="data-table">
                        <thead>
                            <tr>
                                <th>Name</th>
                                <th>Type</th>
                                <th>Size</th>
                                <th>Updated</th>
                                <th className="right">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {folders.map((folder) => (
                                <tr key={`folder-${folder.id}`}>
                                    <td>
                                        <div className="name-cell">
                                            <span className="folder-tint"><FolderIcon size={18} /></span>
                                            <span>{folder.name}</span>
                                        </div>
                                    </td>
                                    <td>Folder</td>
                                    <td>—</td>
                                    <td>{formatDate(folder.updatedAt)}</td>
                                    <td className="right">
                                        <button
                                            type="button"
                                            className="btn ghost sm"
                                            onClick={() => handleRestoreFolder(folder)}
                                        >
                                            <RestoreIcon size={15} /> Restore
                                        </button>
                                    </td>
                                </tr>
                            ))}
                            {files.map((file) => (
                                <tr key={`file-${file.id}`}>
                                    <td>
                                        <div className="name-cell">
                                            <FileIcon size={18} />
                                            <span>{file.originalName}</span>
                                        </div>
                                    </td>
                                    <td>{file.mimeType}</td>
                                    <td>{formatBytes(file.size)}</td>
                                    <td>{formatDate(file.updatedAt)}</td>
                                    <td className="right action-group">
                                        <button
                                            type="button"
                                            className="btn ghost sm"
                                            onClick={() => handleRestoreFile(file)}
                                        >
                                            <RestoreIcon size={15} /> Restore
                                        </button>
                                        <button
                                            type="button"
                                            className="btn danger sm"
                                            onClick={() => handleDeleteFile(file)}
                                        >
                                            <TrashIcon size={15} /> Delete
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}
