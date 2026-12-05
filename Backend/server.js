import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import path from "node:path";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

import connectdb from "./config/db.js";
import userroutes from "./routers/userroutes.js";
import authroutes from "./routers/authroutes.js";
import fileroutes from "./routers/fileroutes.js";
import folderroutes from "./routers/folder.routes.js";
import shareLinkroutes from "./routers/shareLinkroutes.js";
import healthroutes from "./routers/healthroutes.js";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;

connectdb();

const configuredOrigins = (process.env.CLIENT_URL || "")
    .split(",")
    .map((origin) => origin.trim().replace(/\/+$/, ""))
    .filter(Boolean);

const localOrigins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    `http://localhost:${PORT}`,
    `http://127.0.0.1:${PORT}`
];

const allowedOrigins = new Set([...configuredOrigins, ...localOrigins]);

app.use(
    cors({
        origin: (origin, callback) => {
            // Allow non-browser clients (no Origin) or when no external CLIENT_URL is restricted
            if (!origin || configuredOrigins.length === 0 || allowedOrigins.has(origin.replace(/\/+$/, ""))) {
                return callback(null, true);
            }
            return callback(new Error("CORS origin not allowed"));
        },
        credentials: true,
        allowedHeaders: [
            "Content-Type",
            "Authorization",
            "X-File-Name",
            "X-Folder-Id"
        ],
        exposedHeaders: ["Content-Disposition"]
    })
);

app.use(express.json());

app.use("/api/users", userroutes);
app.use("/api/auth", authroutes);
app.use("/api/files", fileroutes);
app.use("/api/folders", folderroutes);
app.use("/api/sharelinks", shareLinkroutes);
app.use("/api/health", healthroutes);

app.use("/api", (req, res) => {
    res.status(404).json({
        success: false,
        message: "API endpoint not found"
    });
});

// Serve built Frontend for single-server live deployments (or local production preview)
const frontendDistPath = path.resolve(__dirname, "../Frontend/dist");
if (existsSync(frontendDistPath)) {
    app.use(express.static(frontendDistPath));

    app.get("/{*splat}", (req, res) => {
        res.sendFile(path.join(frontendDistPath, "index.html"));
    });
}

// Global error handler
app.use((err, req, res, next) => {
    if (res.headersSent) {
        return next(err);
    }

    let statusCode = err.statusCode || 500;
    let message = err.message || "Internal server error";

    if (err.name === "ValidationError") {
        statusCode = 400;
        message = Object.values(err.errors)
            .map((e) => e.message)
            .join(", ");
    } else if (err.name === "CastError") {
        statusCode = 400;
        message = "Invalid resource identifier";
    } else if (err.type === "entity.parse.failed") {
        statusCode = 400;
        message = "Invalid JSON payload";
    }

    if (statusCode >= 500) {
        console.error(err);
    }

    res.status(statusCode).json({
        success: false,
        message
    });
});

app.listen(PORT, () => {
    console.log(`Backend Server is Running on http://localhost:${PORT}`);
});
