
import Folder from "../models/Folder.js";
import File from "../models/File.js";

import {
    getUserId,
    httpError,
    isValidId,
    isDuplicateError
} from "./helpers.js";


// VALIDATE PARENT FOLDER
const validateParentFolder = async (parentFolderId, userId) => {

    if (
        !parentFolderId ||
        parentFolderId === "null" ||
        parentFolderId === "root"
    ) {
        return null;
    }

    if (!isValidId(parentFolderId)) {
        throw httpError(400, "Invalid parent folder ID");
    }

    const parent = await Folder.findOne({

        _id: parentFolderId,

        owner: userId,

        isTrashed: false

    });

    if (!parent) {
        throw httpError(404, "Parent folder not found");
    }

    return parent._id;

};


// PUBLIC FOLDER INFORMATION
const publicFolder = (folder) => ({

    id: folder._id,

    name: folder.name,

    parentFolder: folder.parentFolder,

    createdAt: folder.createdAt,

    updatedAt: folder.updatedAt

});


// CREATE FOLDER
export const createFolder = async (req, res) => {

    const userId = getUserId(req);

    const { name } = req.body;

    if (
        typeof name !== "string" ||
        !name.trim() ||
        name.trim().length > 100
    ) {
        throw httpError(400, "Folder name must contain 1 to 100 characters");
    }

    const parentFolder = await validateParentFolder(
        req.body.parentFolderId,
        userId
    );

    try {

        const folder = await Folder.create({

            owner: userId,

            name: name.trim(),

            parentFolder

        });

        res.status(201).json({

            success: true,

            message: "Folder created successfully",

            folder: publicFolder(folder)

        });

    } catch (error) {

        if (isDuplicateError(error)) {
            throw httpError(409, "A folder with this name already exists");
        }

        throw error;

    }

};


// GET FOLDERS
export const getFolders = async (req, res) => {

    const userId = getUserId(req);

    const parentFolder = await validateParentFolder(
        req.query.parentFolderId,
        userId
    );

    const folders = await Folder.find({

        owner: userId,

        parentFolder,

        isTrashed: false

    }).sort({ nameNormalized: 1 });

    res.status(200).json({

        success: true,

        folders: folders.map(publicFolder)

    });

};


// GET RECYCLE BIN FOLDERS
export const getTrashedFolders = async (req, res) => {

    const folders = await Folder.find({

        owner: getUserId(req),

        isTrashed: true

    }).sort({ trashedAt: -1 });

    res.status(200).json({

        success: true,

        folders: folders.map(publicFolder)

    });

};


// RENAME FOLDER
export const renameFolder = async (req, res) => {

    const { newName } = req.body;

    if (
        typeof newName !== "string" ||
        !newName.trim() ||
        newName.trim().length > 100
    ) {
        throw httpError(400, "Folder name must contain 1 to 100 characters");
    }

    const folder = await Folder.findOne({

        _id: req.params.folderId,

        owner: getUserId(req),

        isTrashed: false

    });

    if (!folder) {
        throw httpError(404, "Folder not found");
    }

    folder.name = newName.trim();

    try {

        await folder.save();

    } catch (error) {

        if (isDuplicateError(error)) {
            throw httpError(409, "A folder with this name already exists");
        }

        throw error;

    }

    res.status(200).json({

        success: true,

        message: "Folder renamed successfully",

        folder: publicFolder(folder)

    });

};


// MOVE FOLDER
export const moveFolder = async (req, res) => {

    const userId = getUserId(req);

    const folder = await Folder.findOne({

        _id: req.params.folderId,

        owner: userId,

        isTrashed: false

    });

    if (!folder) {
        throw httpError(404, "Folder not found");
    }

    const newParentId = await validateParentFolder(
        req.body.parentFolderId,
        userId
    );

    // Prevent moving a folder inside itself or a descendant.
    let currentParent = newParentId;

    const visited = new Set();

    while (currentParent) {

        const currentId = currentParent.toString();

        if (currentId === folder._id.toString()) {
            throw httpError(400, "Cannot move a folder inside itself");
        }

        if (visited.has(currentId)) {
            throw httpError(409, "Invalid folder hierarchy detected");
        }

        visited.add(currentId);

        const parent = await Folder.findOne({

            _id: currentParent,

            owner: userId,

            isTrashed: false

        }).select("parentFolder");

        if (!parent) {
            throw httpError(404, "Parent folder not found");
        }

        currentParent = parent.parentFolder;

    }

    folder.parentFolder = newParentId;

    try {

        await folder.save();

    } catch (error) {

        if (isDuplicateError(error)) {
            throw httpError(409, "A folder with this name already exists in the destination");
        }

        throw error;

    }

    res.status(200).json({

        success: true,

        message: "Folder moved successfully",

        folder: publicFolder(folder)

    });

};


// MOVE EMPTY FOLDER TO RECYCLE BIN
export const trashFolder = async (req, res) => {

    const userId = getUserId(req);

    const folder = await Folder.findOne({

        _id: req.params.folderId,

        owner: userId,

        isTrashed: false

    });

    if (!folder) {
        throw httpError(404, "Folder not found");
    }

    // Do not trash a folder that still contains files or subfolders.
    const [hasFiles, hasFolders] = await Promise.all([

        File.exists({

            owner: userId,

            folder: folder._id

        }),

        Folder.exists({

            owner: userId,

            parentFolder: folder._id

        })

    ]);

    if (hasFiles || hasFolders) {

        throw httpError(
            409,
            "Move or delete the contents before deleting this folder"
        );

    }

    folder.isTrashed = true;

    folder.trashedAt = new Date();

    await folder.save();

    res.status(200).json({

        success: true,

        message: "Folder moved to recycle bin"

    });

};


// RESTORE FOLDER
export const restoreFolder = async (req, res) => {

    const userId = getUserId(req);

    const folder = await Folder.findOne({

        _id: req.params.folderId,

        owner: userId,

        isTrashed: true

    });

    if (!folder) {
        throw httpError(404, "Trashed folder not found");
    }

    if (folder.parentFolder) {

        const parent = await Folder.findOne({

            _id: folder.parentFolder,

            owner: userId,

            isTrashed: false

        });

        if (!parent) {
            throw httpError(409, "Restore the parent folder first");
        }

    }

    folder.isTrashed = false;

    folder.trashedAt = null;

    try {

        await folder.save();

    } catch (error) {

        if (isDuplicateError(error)) {
            throw httpError(409, "A folder with this name already exists");
        }

        throw error;

    }

    res.status(200).json({

        success: true,

        message: "Folder restored successfully",

        folder: publicFolder(folder)

    });

};