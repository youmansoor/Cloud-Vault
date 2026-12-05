
import crypto from "node:crypto";
import path from "node:path";

import {
    mkdir,
    rename,
    unlink,
    access
} from "node:fs/promises";

import { createWriteStream } from "node:fs";
import { Transform } from "node:stream";
import { pipeline } from "node:stream/promises";

import User from "../models/User.js";
import File from "../models/File.js";
import Folder from "../models/Folder.js";

import {
    getUserId,
    httpError,
    isValidId
} from "./helpers.js";

const MAX_FILE_SIZE = 100 * 1024 * 1024;

const getStorageRoot = () => {
    return path.resolve(process.env.STORAGE_DIR || "uploads");
};


// GET SAFE FILE PATH
const getStoredFilePath = (userId, storageKey) => {

    if (!/^[a-zA-Z0-9_-]+(?:\.[a-zA-Z0-9]+)?$/.test(storageKey)) {
        throw httpError(400, "Invalid storage key");
    }

    const userDirectory = path.resolve(
        getStorageRoot(),
        userId.toString()
    );

    const filePath = path.resolve(
        userDirectory,
        storageKey
    );

    if (!filePath.startsWith(userDirectory + path.sep)) {
        throw httpError(400, "Invalid file path");
    }

    return filePath;

};


// GET PUBLIC FILE INFORMATION
const publicFile = (file) => ({

    id: file._id,

    originalName: file.originalName,

    mimeType: file.mimeType,

    extension: file.extension,

    size: file.size,

    folder: file.folder,

    createdAt: file.createdAt,

    updatedAt: file.updatedAt

});


// VALIDATE PARENT FOLDER
const validateFolder = async (folderId, userId) => {

    if (!folderId || folderId === "null" || folderId === "root") {
        return null;
    }

    if (!isValidId(folderId)) {
        throw httpError(400, "Invalid folder ID");
    }

    const folder = await Folder.findOne({

        _id: folderId,

        owner: userId,

        isTrashed: false

    });

    if (!folder) {
        throw httpError(404, "Folder not found");
    }

    return folder._id;

};


// GET FILE NAME FROM HEADER
const getUploadName = (req) => {

    const header = req.headers["x-file-name"];

    if (!header || typeof header !== "string") {
        throw httpError(400, "X-File-Name header is required");
    }

    let decodedName;

    try {
        decodedName = decodeURIComponent(header);
    } catch {
        throw httpError(400, "Invalid encoded file name");
    }

    const name = path.posix.basename(
        decodedName.replace(/\\/g, "/")
    ).trim();

    if (
        !name ||
        name.length > 255 ||
        name === "." ||
        name === ".." ||
        /[\u0000-\u001f\u007f]/.test(name)
    ) {
        throw httpError(400, "Invalid file name");
    }

    return name;

};


// UPLOAD FILE
// Expected: raw request body, not multipart/form-data.
export const uploadFile = async (req, res) => {

    const userId = getUserId(req);

    const originalName = getUploadName(req);

    const folderId = await validateFolder(
        req.headers["x-folder-id"],
        userId
    );

    const contentType = (
        req.headers["content-type"] ||
        "application/octet-stream"
    ).split(";")[0].trim().toLowerCase();

    if (
        contentType.length > 150 ||
        !/^[a-z0-9.+-]+\/[a-z0-9.+-]+$/.test(contentType)
    ) {
        throw httpError(400, "Invalid content type");
    }

    const root = getStorageRoot();

    const tempDirectory = path.join(root, ".tmp");

    const tempPath = path.join(
        tempDirectory,
        crypto.randomUUID() + ".tmp"
    );

    const storageExtension = path.extname(originalName)
        .toLowerCase()
        .replace(/[^.a-z0-9]/g, "")
        .slice(0, 16);

    const storageKey = crypto.randomUUID() + storageExtension;

    const destination = getStoredFilePath(
        userId,
        storageKey
    );

    let size = 0;

    let quotaReserved = false;

    let destinationCreated = false;

    const checksum = crypto.createHash("sha256");

    try {

        await mkdir(tempDirectory, { recursive: true });

        // Stream request body into temporary storage.
        const meter = new Transform({

            transform(chunk, encoding, callback) {

                size += chunk.length;

                if (size > MAX_FILE_SIZE) {

                    return callback(
                        httpError(413, "Maximum file size is 100 MB")
                    );

                }

                checksum.update(chunk);

                callback(null, chunk);

            }

        });

        await pipeline(
            req,
            meter,
            createWriteStream(tempPath, { flags: "wx" })
        );

        // Reserve storage quota atomically.
        const reservation = await User.updateOne(

            {
                _id: userId,
                isActive: true,

                $expr: {
                    $lte: [
                        {
                            $add: [
                                { $ifNull: ["$storageUsedBytes", 0] },
                                size
                            ]
                        },
                        "$storageQuotaBytes"
                    ]
                }

            },

            {
                $inc: {
                    storageUsedBytes: size
                }
            }

        );

        if (reservation.matchedCount !== 1) {

            const userExists = await User.exists({
                _id: userId,
                isActive: true
            });

            if (!userExists) {
                throw httpError(403, "User account unavailable");
            }

            throw httpError(413, "Insufficient storage space");

        }

        quotaReserved = true;

        // Create private user directory.
        await mkdir(path.dirname(destination), {
            recursive: true
        });

        // Move uploaded file to permanent storage.
        await rename(tempPath, destination);

        destinationCreated = true;

        const file = await File.create({

            owner: userId,

            originalName,

            storageKey,

            mimeType: contentType,

            extension: storageExtension,

            size,

            checksum: checksum.digest("hex"),

            folder: folderId,

            status: "ready"

        });

        res.status(201).json({

            success: true,

            message: "File uploaded successfully",

            file: publicFile(file)

        });

    } catch (error) {

        if (destinationCreated) {
            await unlink(destination).catch(() => {});
        }

        if (quotaReserved) {

            await User.updateOne(

                { _id: userId },

                { $inc: { storageUsedBytes: -size } }

            ).catch(() => {});

        }

        await unlink(tempPath).catch(() => {});

        throw error;

    }

};


// GET USER FILES
export const getFiles = async (req, res) => {

    const userId = getUserId(req);

    const {
        folderId,
        search,
        page = 1,
        limit = 20
    } = req.query;

    const folder = await validateFolder(folderId, userId);

    const currentPage = Math.max(
        1,
        Number.parseInt(page, 10) || 1
    );

    const pageSize = Math.min(
        100,
        Math.max(1, Number.parseInt(limit, 10) || 20)
    );

    const filter = {

        owner: userId,

        folder,

        isTrashed: false,

        status: "ready"

    };

    if (typeof search === "string" && search.trim()) {

        const escaped = search.trim().replace(
            /[.*+?^${}()|[\]\\]/g,
            "\\$&"
        );

        filter.originalName = {
            $regex: escaped,
            $options: "i"
        };

    }

    const [files, total] = await Promise.all([

        File.find(filter)
            .sort({ createdAt: -1 })
            .skip((currentPage - 1) * pageSize)
            .limit(pageSize),

        File.countDocuments(filter)

    ]);

    res.status(200).json({

        success: true,

        files: files.map(publicFile),

        pagination: {

            total,

            page: currentPage,

            limit: pageSize,

            totalPages: Math.ceil(total / pageSize)

        }

    });

};


// DOWNLOAD FILE
export const downloadFile = async (req, res, next) => {

    const userId = getUserId(req);

    const file = await File.findOne({

        _id: req.params.fileId,

        owner: userId,

        isTrashed: false,

        status: "ready"

    });

    if (!file) {
        throw httpError(404, "File not found");
    }

    const filePath = getStoredFilePath(
        userId,
        file.storageKey
    );

    await access(filePath).catch(() => {
        throw httpError(404, "Physical file not found");
    });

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


// RENAME FILE
export const renameFile = async (req, res) => {

    const { newName } = req.body;

    if (
        typeof newName !== "string" ||
        !newName.trim() ||
        newName.trim().length > 255
    ) {
        throw httpError(400, "Invalid file name");
    }

    const safeName = path.posix.basename(
        newName.replace(/\\/g, "/")
    ).trim();

    if (
        !safeName ||
        safeName === "." ||
        safeName === ".." ||
        /[\u0000-\u001f\u007f]/.test(safeName)
    ) {
        throw httpError(400, "Invalid file name");
    }

    const file = await File.findOne({

        _id: req.params.fileId,

        owner: getUserId(req),

        isTrashed: false

    });

    if (!file) {
        throw httpError(404, "File not found");
    }

    file.originalName = safeName;

    file.extension = path.extname(safeName).toLowerCase();

    await file.save();

    res.status(200).json({

        success: true,

        message: "File renamed successfully",

        file: publicFile(file)

    });

};


// MOVE FILE TO ANOTHER FOLDER
export const moveFile = async (req, res) => {

    const userId = getUserId(req);

    const file = await File.findOne({

        _id: req.params.fileId,

        owner: userId,

        isTrashed: false

    });

    if (!file) {
        throw httpError(404, "File not found");
    }

    const folder = await validateFolder(
        req.body.folderId,
        userId
    );

    file.folder = folder;

    await file.save();

    res.status(200).json({

        success: true,

        message: "File moved successfully",

        file: publicFile(file)

    });

};


// MOVE FILE TO RECYCLE BIN
export const trashFile = async (req, res) => {

    const file = await File.findOneAndUpdate(

        {
            _id: req.params.fileId,
            owner: getUserId(req),
            isTrashed: false
        },

        {
            $set: {
                isTrashed: true,
                trashedAt: new Date()
            }
        },

        { new: true }

    );

    if (!file) {
        throw httpError(404, "File not found");
    }

    res.status(200).json({

        success: true,

        message: "File moved to recycle bin"

    });

};


// GET RECYCLE BIN
export const getTrashedFiles = async (req, res) => {

    const files = await File.find({

        owner: getUserId(req),

        isTrashed: true

    }).sort({ trashedAt: -1 });

    res.status(200).json({

        success: true,

        files: files.map(publicFile)

    });

};


// RESTORE FILE
export const restoreFile = async (req, res) => {

    const userId = getUserId(req);

    const file = await File.findOne({

        _id: req.params.fileId,

        owner: userId,

        isTrashed: true

    });

    if (!file) {
        throw httpError(404, "Trashed file not found");
    }

    if (file.folder) {

        const parent = await Folder.findOne({

            _id: file.folder,

            owner: userId,

            isTrashed: false

        });

        if (!parent) {
            throw httpError(409, "Restore the parent folder first");
        }

    }

    file.isTrashed = false;

    file.trashedAt = null;

    await file.save();

    res.status(200).json({

        success: true,

        message: "File restored successfully",

        file: publicFile(file)

    });

};


// PERMANENTLY DELETE FILE
export const permanentlyDeleteFile = async (req, res) => {

    const userId = getUserId(req);

    const file = await File.findOne({

        _id: req.params.fileId,

        owner: userId,

        isTrashed: true

    });

    if (!file) {
        throw httpError(404, "Trashed file not found");
    }

    const filePath = getStoredFilePath(
        userId,
        file.storageKey
    );

    try {

        await unlink(filePath);

    } catch (error) {

        if (error.code !== "ENOENT") {
            throw error;
        }

    }

    await File.deleteOne({
        _id: file._id,
        owner: userId
    });

    // Reduce storage usage without allowing negative values.
    await User.updateOne(

        { _id: userId },

        [
            {
                $set: {
                    storageUsedBytes: {
                        $max: [
                            0,
                            {
                                $subtract: [
                                    { $ifNull: ["$storageUsedBytes", 0] },
                                    file.size
                                ]
                            }
                        ]
                    }
                }
            }
        ]

    );

    res.status(200).json({

        success: true,

        message: "File permanently deleted"

    });

};