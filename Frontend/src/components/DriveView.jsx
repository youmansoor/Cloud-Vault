import React, { useEffect, useRef, useState } from "react";
import Modal from "./Modal";
import {
    DownloadIcon,
    EditIcon,
    FileIcon,
    FolderIcon,
    MoveIcon,
    PlusIcon,
    SearchIcon,
    ShareIcon,
    TrashIcon,
    UploadIcon
} from "./Icons";
import {
    createFolder,
    getFolders,
    moveFolder,
    renameFolder,
    trashFolder
} from "../services/folderService";
import {
    downloadFile,
    getFiles,
    moveFile,
    renameFile,
    trashFile,
    uploadFile
} from "../services/fileService";
import { createShareLink } from "../services/shareService";
import { getErrorMessage } from "../services/api";
import { formatBytes, formatDate } from "../utils/formatters";

export default function DriveView({ onNotify, onStorageChange }) {
    const [breadcrumbs, setBreadcrumbs] = useState([{ id: null, name: "My Drive" }]);
    const [folders, setFolders] = useState([]);
    const [files, setFiles] = useState([]);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);
    const [dragOver, setDragOver] = useState(false);
    const [uploadState, setUploadState] = useState(null);

    // Modals
    const [newFolderOpen, setNewFolderOpen] = useState(false);
    const [newFolderName, setNewFolderName] = useState("");
    const [renameTarget, setRenameTarget] = useState(null);
    const [renameValue, setRenameValue] = useState("");
    const [moveTarget, setMoveTarget] = useState(null);
    const [moveDestination, setMoveDestination] = useState("root");
    const [rootFolders, setRootFolders] = useState([]);
    const [shareTarget, setShareTarget] = useState(null);
    const [shareConfig, setShareConfig] = useState({
        canDownload: true,
        expiresAt: "",
        maxDownloads: ""
    });
    const [createdShareUrl, setCreatedShareUrl] = useState("");

    const fileInputRef = useRef(null);
    const currentFolder = breadcrumbs[breadcrumbs.length - 1];

    const loadContents = async (folderId = currentFolder.id, searchTerm = search) => {
        setLoading(true);
        try {
            const [folderRes, fileRes] = await Promise.all([
                getFolders(folderId),
                getFiles({ folderId, search: searchTerm })
            ]);
            setFolders(folderRes.folders || []);
            setFiles(fileRes.files || []);
        } catch (err) {
            onNotify(getErrorMessage(err, "Failed to load drive contents"), "error");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadContents(currentFolder.id, search);
    }, [currentFolder.id]);

    const handleSearchSubmit = (e) => {
        e.preventDefault();
        loadContents(currentFolder.id, search);
    };

    const openFolder = (folder) => {
        setSearch("");
        setBreadcrumbs((prev) => [...prev, { id: folder.id, name: folder.name }]);
    };

    const navigateBreadcrumb = (index) => {
        setSearch("");
        setBreadcrumbs((prev) => prev.slice(0, index + 1));
    };

    const handleUploadFiles = async (fileList) => {
        const items = Array.from(fileList || []);
        if (items.length === 0) return;

        for (let i = 0; i < items.length; i += 1) {
            const file = items[i];
            setUploadState({
                name: file.name,
                index: i + 1,
                total: items.length,
                progress: 0
            });
            try {
                await uploadFile(file, {
                    folderId: currentFolder.id,
                    onProgress: (progress) =>
                        setUploadState((prev) => (prev ? { ...prev, progress } : null))
                });
                onNotify(`Uploaded "${file.name}"`, "success");
            } catch (err) {
                onNotify(getErrorMessage(err, `Failed to upload "${file.name}"`), "error");
            }
        }

        setUploadState(null);
        onStorageChange?.();
        loadContents(currentFolder.id, search);
    };

    const handleCreateFolder = async (e) => {
        e.preventDefault();
        try {
            await createFolder({
                name: newFolderName.trim(),
                parentFolderId: currentFolder.id
            });
            setNewFolderName("");
            setNewFolderOpen(false);
            onNotify("Folder created", "success");
            loadContents(currentFolder.id, search);
        } catch (err) {
            onNotify(getErrorMessage(err, "Failed to create folder"), "error");
        }
    };

    const handleRenameSubmit = async (e) => {
        e.preventDefault();
        if (!renameTarget) return;
        try {
            if (renameTarget.type === "folder") {
                await renameFolder(renameTarget.id, renameValue.trim());
            } else {
                await renameFile(renameTarget.id, renameValue.trim());
            }
            setRenameTarget(null);
            onNotify("Renamed successfully", "success");
            loadContents(currentFolder.id, search);
        } catch (err) {
            onNotify(getErrorMessage(err, "Rename failed"), "error");
        }
    };

    const openMoveModal = async (target) => {
        setMoveTarget(target);
        setMoveDestination("root");
        try {
            const res = await getFolders(null);
            setRootFolders(res.folders || []);
        } catch {
            setRootFolders([]);
        }
    };

    const handleMoveSubmit = async (e) => {
        e.preventDefault();
        if (!moveTarget) return;
        const destId = moveDestination === "root" ? null : moveDestination;
        try {
            if (moveTarget.type === "folder") {
                await moveFolder(moveTarget.id, destId);
            } else {
                await moveFile(moveTarget.id, destId);
            }
            setMoveTarget(null);
            onNotify("Moved successfully", "success");
            loadContents(currentFolder.id, search);
        } catch (err) {
            onNotify(getErrorMessage(err, "Move failed"), "error");
        }
    };

    const handleTrash = async (type, item) => {
        try {
            if (type === "folder") {
                await trashFolder(item.id);
            } else {
                await trashFile(item.id);
            }
            onNotify("Moved to Recycle Bin", "success");
            loadContents(currentFolder.id, search);
        } catch (err) {
            onNotify(getErrorMessage(err, "Failed to move to trash"), "error");
        }
    };

    const handleDownload = async (file) => {
        try {
            await downloadFile(file.id, file.originalName);
        } catch (err) {
            onNotify(getErrorMessage(err, "Download failed"), "error");
        }
    };

    const openShareModal = (type, item) => {
        setShareTarget({
            type,
            id: item.id,
            name: type === "folder" ? item.name : item.originalName
        });
        setShareConfig({ canDownload: true, expiresAt: "", maxDownloads: "" });
        setCreatedShareUrl("");
    };

    const handleCreateShare = async (e) => {
        e.preventDefault();
        if (!shareTarget) return;
        const permissions = shareConfig.canDownload ? ["view", "download"] : ["view"];
        try {
            const res = await createShareLink({
                resourceType: shareTarget.type,
                resourceId: shareTarget.id,
                permissions,
                expiresAt: shareConfig.expiresAt || null,
                maxDownloads: shareConfig.maxDownloads || null
            });
            setCreatedShareUrl(res.share.url);
            onNotify("Share link created", "success");
        } catch (err) {
            onNotify(getErrorMessage(err, "Failed to create share link"), "error");
        }
    };

    const copyShareUrl = async () => {
        try {
            await navigator.clipboard.writeText(createdShareUrl);
            onNotify("Link copied to clipboard", "success");
        } catch {
            onNotify("Copy failed — please copy manually", "error");
        }
    };

    return (
        <div
            className={`panel drive-panel ${dragOver ? "drag-active" : ""}`}
            onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
                e.preventDefault();
                setDragOver(false);
                handleUploadFiles(e.dataTransfer.files);
            }}
        >
            <div className="drive-toolbar">
                <div className="breadcrumbs">
                    {breadcrumbs.map((crumb, idx) => (
                        <React.Fragment key={crumb.id || "root"}>
                            {idx > 0 && <span className="crumb-sep">/</span>}
                            <button
                                type="button"
                                className={`crumb-btn ${
                                    idx === breadcrumbs.length - 1 ? "current" : ""
                                }`}
                                onClick={() => navigateBreadcrumb(idx)}
                            >
                                {crumb.name}
                            </button>
                        </React.Fragment>
                    ))}
                </div>

                <div className="toolbar-actions">
                    <form onSubmit={handleSearchSubmit} className="search-box">
                        <SearchIcon size={16} />
                        <input
                            type="text"
                            placeholder="Search files..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                    </form>

                    <button
                        type="button"
                        className="btn ghost"
                        onClick={() => setNewFolderOpen(true)}
                    >
                        <PlusIcon size={16} /> New Folder
                    </button>

                    <button
                        type="button"
                        className="btn primary"
                        onClick={() => fileInputRef.current?.click()}
                    >
                        <UploadIcon size={16} /> Upload
                    </button>
                    <input
                        ref={fileInputRef}
                        type="file"
                        multiple
                        hidden
                        onChange={(e) => {
                            handleUploadFiles(e.target.files);
                            e.target.value = "";
                        }}
                    />
                </div>
            </div>

            {uploadState && (
                <div className="upload-banner">
                    <div className="upload-banner-row">
                        <span>
                            Uploading ({uploadState.index}/{uploadState.total}):{" "}
                            <strong>{uploadState.name}</strong>
                        </span>
                        <span>{uploadState.progress}%</span>
                    </div>
                    <div className="storage-bar">
                        <div
                            className="storage-fill"
                            style={{ width: `${uploadState.progress}%` }}
                        />
                    </div>
                </div>
            )}

            {loading ? (
                <div className="empty-state">Loading files...</div>
            ) : folders.length === 0 && files.length === 0 ? (
                <div className="empty-state">
                    <p>This folder is empty.</p>
                    <p className="muted">Drag and drop files here or click Upload to get started.</p>
                </div>
            ) : (
                <div className="table-wrap">
                    <table className="data-table">
                        <thead>
                            <tr>
                                <th>Name</th>
                                <th>Type</th>
                                <th>Size</th>
                                <th>Modified</th>
                                <th className="right">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {folders.map((folder) => (
                                <tr key={`folder-${folder.id}`}>
                                    <td>
                                        <button
                                            type="button"
                                            className="name-btn"
                                            onClick={() => openFolder(folder)}
                                        >
                                            <span className="folder-tint">
                                                <FolderIcon size={18} />
                                            </span>
                                            <span>{folder.name}</span>
                                        </button>
                                    </td>
                                    <td>Folder</td>
                                    <td>—</td>
                                    <td>{formatDate(folder.updatedAt)}</td>
                                    <td className="right action-group">
                                        <button
                                            type="button"
                                            className="icon-btn"
                                            title="Share"
                                            onClick={() => openShareModal("folder", folder)}
                                        >
                                            <ShareIcon />
                                        </button>
                                        <button
                                            type="button"
                                            className="icon-btn"
                                            title="Rename"
                                            onClick={() => {
                                                setRenameTarget({ type: "folder", id: folder.id });
                                                setRenameValue(folder.name);
                                            }}
                                        >
                                            <EditIcon />
                                        </button>
                                        <button
                                            type="button"
                                            className="icon-btn"
                                            title="Move"
                                            onClick={() =>
                                                openMoveModal({
                                                    type: "folder",
                                                    id: folder.id,
                                                    name: folder.name
                                                })
                                            }
                                        >
                                            <MoveIcon />
                                        </button>
                                        <button
                                            type="button"
                                            className="icon-btn danger"
                                            title="Move to Recycle Bin"
                                            onClick={() => handleTrash("folder", folder)}
                                        >
                                            <TrashIcon />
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
                                    <td className="muted">{file.mimeType}</td>
                                    <td>{formatBytes(file.size)}</td>
                                    <td>{formatDate(file.updatedAt)}</td>
                                    <td className="right action-group">
                                        <button
                                            type="button"
                                            className="icon-btn"
                                            title="Download"
                                            onClick={() => handleDownload(file)}
                                        >
                                            <DownloadIcon />
                                        </button>
                                        <button
                                            type="button"
                                            className="icon-btn"
                                            title="Share"
                                            onClick={() => openShareModal("file", file)}
                                        >
                                            <ShareIcon />
                                        </button>
                                        <button
                                            type="button"
                                            className="icon-btn"
                                            title="Rename"
                                            onClick={() => {
                                                setRenameTarget({ type: "file", id: file.id });
                                                setRenameValue(file.originalName);
                                            }}
                                        >
                                            <EditIcon />
                                        </button>
                                        <button
                                            type="button"
                                            className="icon-btn"
                                            title="Move"
                                            onClick={() =>
                                                openMoveModal({
                                                    type: "file",
                                                    id: file.id,
                                                    name: file.originalName
                                                })
                                            }
                                        >
                                            <MoveIcon />
                                        </button>
                                        <button
                                            type="button"
                                            className="icon-btn danger"
                                            title="Move to Recycle Bin"
                                            onClick={() => handleTrash("file", file)}
                                        >
                                            <TrashIcon />
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {newFolderOpen && (
                <Modal title="Create Folder" onClose={() => setNewFolderOpen(false)}>
                    <form onSubmit={handleCreateFolder} className="stack-form">
                        <label className="field">
                            <span>Folder Name</span>
                            <input
                                type="text"
                                value={newFolderName}
                                onChange={(e) => setNewFolderName(e.target.value)}
                                placeholder="Documents"
                                autoFocus
                                required
                            />
                        </label>
                        <div className="modal-actions">
                            <button
                                type="button"
                                className="btn ghost"
                                onClick={() => setNewFolderOpen(false)}
                            >
                                Cancel
                            </button>
                            <button type="submit" className="btn primary">
                                Create
                            </button>
                        </div>
                    </form>
                </Modal>
            )}

            {renameTarget && (
                <Modal title="Rename Item" onClose={() => setRenameTarget(null)}>
                    <form onSubmit={handleRenameSubmit} className="stack-form">
                        <label className="field">
                            <span>New Name</span>
                            <input
                                type="text"
                                value={renameValue}
                                onChange={(e) => setRenameValue(e.target.value)}
                                autoFocus
                                required
                            />
                        </label>
                        <div className="modal-actions">
                            <button
                                type="button"
                                className="btn ghost"
                                onClick={() => setRenameTarget(null)}
                            >
                                Cancel
                            </button>
                            <button type="submit" className="btn primary">
                                Save
                            </button>
                        </div>
                    </form>
                </Modal>
            )}

            {moveTarget && (
                <Modal title={`Move "${moveTarget.name}"`} onClose={() => setMoveTarget(null)}>
                    <form onSubmit={handleMoveSubmit} className="stack-form">
                        <label className="field">
                            <span>Destination Folder</span>
                            <select
                                value={moveDestination}
                                onChange={(e) => setMoveDestination(e.target.value)}
                            >
                                <option value="root">My Drive (Root)</option>
                                {rootFolders
                                    .filter((f) => f.id !== moveTarget.id)
                                    .map((f) => (
                                        <option key={f.id} value={f.id}>
                                            {f.name}
                                        </option>
                                    ))}
                            </select>
                        </label>
                        <div className="modal-actions">
                            <button
                                type="button"
                                className="btn ghost"
                                onClick={() => setMoveTarget(null)}
                            >
                                Cancel
                            </button>
                            <button type="submit" className="btn primary">
                                Move
                            </button>
                        </div>
                    </form>
                </Modal>
            )}

            {shareTarget && (
                <Modal title={`Share "${shareTarget.name}"`} onClose={() => setShareTarget(null)}>
                    {createdShareUrl ? (
                        <div className="stack-form">
                            <p className="muted">Anyone with this link can access this item:</p>
                            <div className="copy-row">
                                <input type="text" value={createdShareUrl} readOnly />
                                <button type="button" className="btn primary" onClick={copyShareUrl}>
                                    Copy
                                </button>
                            </div>
                            <div className="modal-actions">
                                <button
                                    type="button"
                                    className="btn ghost"
                                    onClick={() => setShareTarget(null)}
                                >
                                    Done
                                </button>
                            </div>
                        </div>
                    ) : (
                        <form onSubmit={handleCreateShare} className="stack-form">
                            <label className="checkbox-field">
                                <input
                                    type="checkbox"
                                    checked={shareConfig.canDownload}
                                    onChange={(e) =>
                                        setShareConfig((prev) => ({
                                            ...prev,
                                            canDownload: e.target.checked
                                        }))
                                    }
                                />
                                <span>Allow download</span>
                            </label>
                            <label className="field">
                                <span>Expiration Date (optional)</span>
                                <input
                                    type="datetime-local"
                                    value={shareConfig.expiresAt}
                                    onChange={(e) =>
                                        setShareConfig((prev) => ({
                                            ...prev,
                                            expiresAt: e.target.value
                                        }))
                                    }
                                />
                            </label>
                            <label className="field">
                                <span>Max Downloads (optional)</span>
                                <input
                                    type="number"
                                    min="1"
                                    placeholder="Unlimited"
                                    value={shareConfig.maxDownloads}
                                    onChange={(e) =>
                                        setShareConfig((prev) => ({
                                            ...prev,
                                            maxDownloads: e.target.value
                                        }))
                                    }
                                />
                            </label>
                            <div className="modal-actions">
                                <button
                                    type="button"
                                    className="btn ghost"
                                    onClick={() => setShareTarget(null)}
                                >
                                    Cancel
                                </button>
                                <button type="submit" className="btn primary">
                                    Create Link
                                </button>
                            </div>
                        </form>
                    )}
                </Modal>
            )}
        </div>
    );
}
