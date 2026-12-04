import React, { useEffect, useState } from "react";
import { getShareLinks, revokeShareLink } from "../services/shareService";
import { getErrorMessage } from "../services/api";
import { formatDate } from "../utils/formatters";

export default function SharesView({ onNotify }) {
    const [shares, setShares] = useState([]);
    const [loading, setLoading] = useState(true);

    const loadShares = async () => {
        setLoading(true);
        try {
            const data = await getShareLinks();
            setShares(data.shares || []);
        } catch (err) {
            onNotify(getErrorMessage(err, "Failed to load shared links"), "error");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadShares();
    }, []);

    const handleRevoke = async (shareId) => {
        try {
            await revokeShareLink(shareId);
            onNotify("Share link revoked", "success");
            loadShares();
        } catch (err) {
            onNotify(getErrorMessage(err, "Failed to revoke share link"), "error");
        }
    };

    return (
        <div className="panel">
            <div className="panel-header">
                <div>
                    <h2>Shared Links</h2>
                    <p className="muted">Manage active public links and revoke access anytime.</p>
                </div>
            </div>

            {loading ? (
                <div className="empty-state">Loading shared links...</div>
            ) : shares.length === 0 ? (
                <div className="empty-state">You have not created any share links yet.</div>
            ) : (
                <div className="table-wrap">
                    <table className="data-table">
                        <thead>
                            <tr>
                                <th>Resource</th>
                                <th>Permissions</th>
                                <th>Downloads</th>
                                <th>Expires</th>
                                <th>Status</th>
                                <th className="right">Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            {shares.map((share) => {
                                const expired =
                                    share.expiresAt && new Date(share.expiresAt) <= new Date();
                                const status = share.isRevoked
                                    ? "Revoked"
                                    : expired
                                      ? "Expired"
                                      : "Active";

                                return (
                                    <tr key={share.id}>
                                        <td>
                                            <span className="badge neutral">
                                                {share.resourceType}
                                            </span>{" "}
                                            <span className="mono">{share.resourceId}</span>
                                        </td>
                                        <td>{share.permissions.join(", ")}</td>
                                        <td>
                                            {share.downloadCount}
                                            {share.maxDownloads ? ` / ${share.maxDownloads}` : ""}
                                        </td>
                                        <td>{share.expiresAt ? formatDate(share.expiresAt) : "Never"}</td>
                                        <td>
                                            <span
                                                className={`badge ${
                                                    status === "Active" ? "success" : "muted"
                                                }`}
                                            >
                                                {status}
                                            </span>
                                        </td>
                                        <td className="right">
                                            {!share.isRevoked && (
                                                <button
                                                    type="button"
                                                    className="btn danger sm"
                                                    onClick={() => handleRevoke(share.id)}
                                                >
                                                    Revoke
                                                </button>
                                            )}
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}
