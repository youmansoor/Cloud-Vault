import React, { useState } from "react";
import { changePassword, updateProfile } from "../services/userService";
import { getErrorMessage } from "../services/api";
import { formatDate } from "../utils/formatters";

export default function ProfileView({ user, onUserUpdate, onForceLogout, onNotify }) {
    const [name, setName] = useState(user?.name || "");
    const [savingProfile, setSavingProfile] = useState(false);

    const [currentPassword, setCurrentPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [savingPassword, setSavingPassword] = useState(false);

    const handleProfileSubmit = async (e) => {
        e.preventDefault();
        setSavingProfile(true);
        try {
            const data = await updateProfile(name);
            onUserUpdate(data.user);
            onNotify("Profile updated", "success");
        } catch (err) {
            onNotify(getErrorMessage(err, "Failed to update profile"), "error");
        } finally {
            setSavingProfile(false);
        }
    };

    const handlePasswordSubmit = async (e) => {
        e.preventDefault();
        setSavingPassword(true);
        try {
            await changePassword({ currentPassword, newPassword });
            onNotify("Password changed. Please sign in again.", "success");
            onForceLogout();
        } catch (err) {
            onNotify(getErrorMessage(err, "Failed to change password"), "error");
        } finally {
            setSavingPassword(false);
        }
    };

    return (
        <div className="panel-grid">
            <div className="panel">
                <div className="panel-header">
                    <div>
                        <h2>Account Profile</h2>
                        <p className="muted">Member since {formatDate(user?.createdAt)}</p>
                    </div>
                </div>
                <form onSubmit={handleProfileSubmit} className="stack-form">
                    <label className="field">
                        <span>Full Name</span>
                        <input
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            minLength={2}
                            maxLength={100}
                            required
                        />
                    </label>
                    <label className="field">
                        <span>Email Address</span>
                        <input type="email" value={user?.email || ""} disabled />
                    </label>
                    <button type="submit" className="btn primary" disabled={savingProfile}>
                        {savingProfile ? "Saving..." : "Save Profile"}
                    </button>
                </form>
            </div>

            <div className="panel">
                <div className="panel-header">
                    <div>
                        <h2>Change Password</h2>
                        <p className="muted">Updating your password signs out all active sessions.</p>
                    </div>
                </div>
                <form onSubmit={handlePasswordSubmit} className="stack-form">
                    <label className="field">
                        <span>Current Password</span>
                        <input
                            type="password"
                            value={currentPassword}
                            onChange={(e) => setCurrentPassword(e.target.value)}
                            required
                        />
                    </label>
                    <label className="field">
                        <span>New Password</span>
                        <input
                            type="password"
                            value={newPassword}
                            onChange={(e) => setNewPassword(e.target.value)}
                            minLength={8}
                            required
                        />
                    </label>
                    <button type="submit" className="btn primary" disabled={savingPassword}>
                        {savingPassword ? "Updating..." : "Update Password"}
                    </button>
                </form>
            </div>
        </div>
    );
}
