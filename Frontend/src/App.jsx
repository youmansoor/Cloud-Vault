import React, { useEffect, useState } from "react";
import AuthPage from "./components/AuthPage";
import Sidebar from "./components/Sidebar";
import DriveView from "./components/DriveView";
import SharesView from "./components/SharesView";
import TrashView from "./components/TrashView";
import ProfileView from "./components/ProfileView";
import PublicSharePage from "./components/PublicSharePage";
import { getMe, logout } from "./services/authService";
import { getStoredToken, setStoredToken } from "./services/api";
import { getStorageUsage } from "./services/userService";

export default function App() {
    const [user, setUser] = useState(null);
    const [storage, setStorage] = useState(null);
    const [checkingAuth, setCheckingAuth] = useState(true);
    const [activeTab, setActiveTab] = useState("drive");
    const [toast, setToast] = useState(null);

    // Check if current URL is a public share route (/share/<token>)
    const shareMatch = window.location.pathname.match(/^\/share\/([A-Za-z0-9_-]+)$/);
    const [shareToken, setShareToken] = useState(shareMatch ? shareMatch[1] : null);

    const notify = (message, type = "success") => {
        setToast({ message, type, id: Date.now() });
    };

    useEffect(() => {
        if (!toast) return undefined;
        const timer = setTimeout(() => setToast(null), 3500);
        return () => clearTimeout(timer);
    }, [toast]);

    const refreshStorage = async () => {
        try {
            const data = await getStorageUsage();
            setStorage(data.storage);
        } catch {
            // Ignore transient storage fetch failures
        }
    };

    useEffect(() => {
        const initAuth = async () => {
            if (!getStoredToken()) {
                setCheckingAuth(false);
                return;
            }
            try {
                const data = await getMe();
                setUser(data.user);
                await refreshStorage();
            } catch {
                setStoredToken(null);
                setUser(null);
            } finally {
                setCheckingAuth(false);
            }
        };
        initAuth();
    }, []);

    const handleAuthSuccess = async (authedUser) => {
        setUser(authedUser);
        setActiveTab("drive");
        await refreshStorage();
    };

    const handleLogout = async () => {
        await logout();
        setUser(null);
        setStorage(null);
    };

    const handleForceLogout = () => {
        setStoredToken(null);
        setUser(null);
        setStorage(null);
    };

    if (shareToken) {
        return (
            <PublicSharePage
                token={shareToken}
                onBackHome={() => {
                    window.history.pushState({}, "", "/");
                    setShareToken(null);
                }}
            />
        );
    }

    if (checkingAuth) {
        return <div className="loading-screen">Loading CloudVault...</div>;
    }

    if (!user) {
        return <AuthPage onAuthSuccess={handleAuthSuccess} />;
    }

    return (
        <div className="app-shell">
            <Sidebar
                activeTab={activeTab}
                onSelectTab={setActiveTab}
                user={user}
                storage={storage}
                onLogout={handleLogout}
            />

            <main className="main-content">
                {activeTab === "drive" && (
                    <DriveView onNotify={notify} onStorageChange={refreshStorage} />
                )}
                {activeTab === "shares" && <SharesView onNotify={notify} />}
                {activeTab === "trash" && (
                    <TrashView onNotify={notify} onStorageChange={refreshStorage} />
                )}
                {activeTab === "profile" && (
                    <ProfileView
                        user={user}
                        onUserUpdate={setUser}
                        onForceLogout={handleForceLogout}
                        onNotify={notify}
                    />
                )}
            </main>

            {toast && (
                <div className={`toast ${toast.type}`} role="status">
                    {toast.message}
                </div>
            )}
        </div>
    );
}
