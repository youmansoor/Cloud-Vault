
import crypto from "node:crypto";
import path from "node:path";

import { access } from "node:fs/promises";

import ShareLink from "../models/ShareLink.js";
import File from "../models/File.js";
import Folder from "../models/Folder.js";

import {
    getUserId,
    httpError,
    hashToken,
    isValidId
} from "./helpers.js";


// FIND AND VALIDATE SHARE LINK
const findValidShareLink = async (rawToken) => {

    if (
        typeof rawToken !== "string" ||
        !/^[A-Za-z0-9_-]{40,50}$/.test(rawToken)
    ) {
        throw httpError(404, "Share link not found");
    }

    const link = await ShareLink.findOne({

        tokenHash: hashToken(rawToken),

        isRevoked: false

    });

    if (!link) {
        throw httpError(404, "Share link not found");
    }

    if (link.expiresAt && link.expiresAt <= new Date()) {
        throw httpError(410, "Share link has expired");
    }

    if (
        link.maxDownloads !== null &&
        link.maxDownloads !== undefined &&
        link.downloadCount >= link.maxDownloads
    ) {
        throw httpError(410, "Download limit reached");
    }

    return link;

};


// GET SHARED RESOURCE
const getSharedResource = async (link) => {

    if (link.resourceType === "file") {

        const file = await File.findOne({

            _id: link.resourceId,

            owner: link.owner,

            isTrashed: false,

            status: "ready"

        });

        if (!file) {
            throw httpError(404, "Shared file is unavailable");
        }

        return {

            type: "file",

            id: file._id,

            name: file.originalName,

            mimeType: file.mimeType,

            size: file.size

        };

    }

    if (link.resourceType === "folder") {

        const folder = await Folder.findOne({

            _id: link.resourceId,

            owner: link.owner,

            isTrashed: false

        });

        if (!folder) {
            throw httpError(404, "Shared folder is unavailable");
        }

        return {

            type: "folder",

            id: folder._id,

            name: folder.name

        };

    }

    throw httpError(400, "Unsupported shared resource");

};


// CREATE SHARE LINK
export const createShareLink = async (req, res) => {

    const userId = getUserId(req);

    const {
        resourceType,
        resourceId,
        permissions = ["view", "download"],
        expiresAt,
        maxDownloads
    } = req.body;

    if (!["file", "folder"].includes(resourceType)) {
        throw httpError(400, "Resource type must be file or folder");
    }

    if (!isValidId(resourceId)) {
        throw httpError(400, "Invalid resource ID");
    }

    if (
        !Array.isArray(permissions) ||
        permissions.length === 0 ||
        !permissions.every(permission =>
            ["view", "download"].includes(permission)
        )
    ) {
        throw httpError(400, "Invalid sharing permissions");
    }

    // Confirm ownership before creating link.
    if (resourceType === "file") {

        const file = await File.findOne({

            _id: resourceId,

            owner: userId,

            isTrashed: false,

            status: "ready"

        });

        if (!file) {
            throw httpError(404, "File not found");
        }

    } else {

        const folder = await Folder.findOne({

            _id: resourceId,

            owner: userId,

            isTrashed: false

        });

        if (!folder) {
            throw httpError(404, "Folder not found");
        }

    }

    let expiration = null;

    if (expiresAt !== undefined && expiresAt !== null) {

        expiration = new Date(expiresAt);

        if (
            Number.isNaN(expiration.getTime()) ||
            expiration <= new Date()
        ) {
            throw httpError(400, "Invalid expiration date");
        }

    }

    let downloadLimit = null;

    if (maxDownloads !== undefined && maxDownloads !== null) {

        downloadLimit = Number(maxDownloads);

        if (!Number.isInteger(downloadLimit) || downloadLimit < 1) {
            throw httpError(400, "Download limit must be a positive integer");
        }

    }

    const rawToken = crypto.randomBytes(32).toString("base64url");

    const tokenHash = hashToken(rawToken);

    const link = await ShareLink.create({

        owner: userId,

        resourceType,

        resourceId,

        tokenHash,

        permissions: [...new Set(permissions)],

        expiresAt: expiration,

        maxDownloads: downloadLimit

    });

    const configuredClientUrl = (process.env.CLIENT_URL || "")
        .split(",")
        .map((url) => url.trim())
        .find(Boolean);

    const requestOrigin = req.headers.origin || (req.get("host") ? `${req.protocol}://${req.get("host")}` : "");

    const baseUrl = (
        configuredClientUrl || requestOrigin || "http://localhost:5173"
    ).replace(/\/+$/, "");

    res.status(201).json({

        success: true,

        message: "Share link created successfully",

        share: {

            id: link._id,

            resourceType: link.resourceType,

            resourceId: link.resourceId,

            permissions: link.permissions,

            expiresAt: link.expiresAt,

            maxDownloads: link.maxDownloads,

            url: `${baseUrl}/share/${rawToken}`

        }

    });

};


// GET USER SHARE LINKS
export const getShareLinks = async (req, res) => {

    const links = await ShareLink.find({

        owner: getUserId(req)

    }).sort({ createdAt: -1 });

    res.status(200).json({

        success: true,

        shares: links.map(link => ({

            id: link._id,

            resourceType: link.resourceType,

            resourceId: link.resourceId,

            permissions: link.permissions,

            expiresAt: link.expiresAt,

            maxDownloads: link.maxDownloads,

            downloadCount: link.downloadCount,

            isRevoked: link.isRevoked,

            createdAt: link.createdAt

        }))

    });

};


// REVOKE SHARE LINK
export const revokeShareLink = async (req, res) => {

    const link = await ShareLink.findOneAndUpdate(

        {
            _id: req.params.shareId,

            owner: getUserId(req),

            isRevoked: false
        },

        {
            $set: {
                isRevoked: true
            }
        },

        { new: true }

    );

    if (!link) {
        throw httpError(404, "Active share link not found");
    }

    res.status(200).json({

        success: true,

        message: "Share link revoked successfully"

    });

};


// PUBLIC ACCESS TO SHARED RESOURCE
export const accessShareLink = async (req, res) => {

    const link = await findValidShareLink(req.params.token);

    if (!link.permissions.includes("view")) {
        throw httpError(403, "Viewing is not permitted");
    }

    const resource = await getSharedResource(link);

    res.status(200).json({

        success: true,

        share: {

            resource,

            permissions: link.permissions,

            expiresAt: link.expiresAt

        }

    });

};


// DOWNLOAD SHARED FILE
export const downloadSharedFile = async (req, res, next) => {

    const link = await findValidShareLink(req.params.token);

    if (!link.permissions.includes("download")) {
        throw httpError(403, "Downloading is not permitted");
    }

    if (link.resourceType !== "file") {
        throw httpError(400, "This endpoint only downloads shared files");
    }

    const file = await File.findOne({

        _id: link.resourceId,

        owner: link.owner,

        isTrashed: false,

        status: "ready"

    });

    if (!file) {
        throw httpError(404, "Shared file is unavailable");
    }

    const root = path.resolve(
        process.env.STORAGE_DIR || "uploads"
    );

    const userDirectory = path.resolve(
        root,
        link.owner.toString()
    );

    const filePath = path.resolve(
        userDirectory,
        file.storageKey
    );

    if (!filePath.startsWith(userDirectory + path.sep)) {
        throw httpError(400, "Invalid file path");
    }

    await access(filePath).catch(() => {
        throw httpError(404, "Physical file not found");
    });

    // Atomically enforce expiration, revocation and download limits.
    const now = new Date();

    const filter = {

        _id: link._id,

        isRevoked: false,

        $and: [

            {
                $or: [
                    { expiresAt: null },
                    { expiresAt: { $gt: now } }
                ]
            },

            {
                $or: [
                    { maxDownloads: null },
                    {
                        $expr: {
                            $lt: ["$downloadCount", "$maxDownloads"]
                        }
                    }
                ]
            }

        ]

    };

    const updatedLink = await ShareLink.findOneAndUpdate(

        filter,

        {
            $inc: {
                downloadCount: 1
            }
        },

        { new: true }

    );

    if (!updatedLink) {
        throw httpError(410, "Share link is no longer available");
    }

    res.download(

        filePath,

        file.originalName,

        (error) => {

            if (error && !res.headersSent) {
                next(error);
            }

        }

    );

};