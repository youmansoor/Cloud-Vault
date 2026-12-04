import React from "react";
import {
    CloudLogo,
    FolderIcon,
    LinkIcon,
    LogoutIcon,
    TrashIcon,
    UserIcon
} from "./Icons";
import { formatBytes } from "../utils/formatters";

export default function Sidebar({
    activeTab,
    onSelectTab,
    user,
    storage,
    onLogout
}) {
    const used = storage?.usedBytes ?? user?.storageUsedBytes ?? 0;
    const quota = storage?.quotaBytes ?? user?.storageQuotaBytes ?? 5 * 1024 * 1024 * 1024;
    const pct = quota > 0 ? Math.min(100, Math.round((used / quota) * 100)) : 0;

    return (
        <aside className="sidebar">
            <div className="sidebar-brand">
                <div className="brand-badge small">
                    <CloudLogo size={22} />
                </div>
                <span className="brand-name">CloudVault</span>
            </div>

            <nav className="sidebar-nav">
                <button
                    type="button"
                    className={`nav-item ${activeTab === "drive" ? "active" : ""}`}
                    onClick={() => onSelectTab("drive")}
                >
                    <FolderIcon size={18} />
                    <span>My Drive</span>
                </button>
                <button
                    type="button"
                    className={`nav-item ${activeTab === "shares" ? "active" : ""}`}
                    onClick={() => onSelectTab("shares")}
                >
                    <LinkIcon size={18} />
                    <span>Shared Links</span>
                </button>
                <button
                    type="button"
                    className={`nav-item ${activeTab === "trash" ? "active" : ""}`}
                    onClick={() => onSelectTab("trash")}
                >
                    <TrashIcon size={18} />
                    <span>Recycle Bin</span>
                </button>
                <button
                    type="button"
                    className={`nav-item ${activeTab === "profile" ? "active" : ""}`}
                    onClick={() => onSelectTab("profile")}
                >
                    <UserIcon size={18} />
                    <span>Profile &amp; Security</span>
                </button>
            </nav>

            <div className="sidebar-footer">
                <div className="storage-box">
                    <div className="storage-header">
                        <span>Storage</span>
                        <span>{pct}%</span>
                    </div>
                    <div className="storage-bar">
                        <div
                            className={`storage-fill ${pct > 90 ? "danger" : ""}`}
                            style={{ width: `${pct}%` }}
                        />
                    </div>
                    <div className="storage-meta">
                        {formatBytes(used)} of {formatBytes(quota)} used
                    </div>
                </div>

                <div className="user-row">
                    <div className="user-info">
                        <div className="user-name">{user?.name}</div>
                        <div className="user-email">{user?.email}</div>
                    </div>
                    <button
                        type="button"
                        className="icon-btn"
                        title="Sign Out"
                        onClick={onLogout}
                    >
                        <LogoutIcon size={18} />
                    </button>
                </div>
            </div>
        </aside>
    );
}
