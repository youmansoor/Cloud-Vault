import React, { useState } from "react";
import { CloudLogo } from "./Icons";
import { login, register } from "../services/authService";
import { getErrorMessage } from "../services/api";

export default function AuthPage({ onAuthSuccess }) {
    const [mode, setMode] = useState("login");
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setLoading(true);

        try {
            const result =
                mode === "login"
                    ? await login({ email, password })
                    : await register({ name, email, password });

            onAuthSuccess(result.user);
        } catch (err) {
            setError(getErrorMessage(err, "Authentication failed"));
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-shell">
            <div className="auth-card">
                <div className="auth-brand">
                    <div className="brand-badge">
                        <CloudLogo size={28} />
                    </div>
                    <div>
                        <h1>CloudVault</h1>
                        <p>Private encrypted-session cloud storage</p>
                    </div>
                </div>

                <div className="auth-tabs">
                    <button
                        type="button"
                        className={mode === "login" ? "active" : ""}
                        onClick={() => {
                            setMode("login");
                            setError("");
                        }}
                    >
                        Sign In
                    </button>
                    <button
                        type="button"
                        className={mode === "register" ? "active" : ""}
                        onClick={() => {
                            setMode("register");
                            setError("");
                        }}
                    >
                        Create Account
                    </button>
                </div>

                {error && <div className="alert error">{error}</div>}

                <form onSubmit={handleSubmit} className="auth-form">
                    {mode === "register" && (
                        <label className="field">
                            <span>Full Name</span>
                            <input
                                type="text"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                placeholder="Jane Doe"
                                required
                                minLength={2}
                            />
                        </label>
                    )}

                    <label className="field">
                        <span>Email Address</span>
                        <input
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="you@example.com"
                            required
                        />
                    </label>

                    <label className="field">
                        <span>Password</span>
                        <input
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="At least 8 characters"
                            required
                            minLength={8}
                        />
                    </label>

                    <button type="submit" className="btn primary full" disabled={loading}>
                        {loading
                            ? "Please wait..."
                            : mode === "login"
                              ? "Sign In"
                              : "Create Account"}
                    </button>
                </form>
            </div>
        </div>
    );
}
