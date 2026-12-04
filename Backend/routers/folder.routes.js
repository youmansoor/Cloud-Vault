import express from "express";

import {
    createFolder,
    getFolders,
    getTrashedFolders,
    renameFolder,
    moveFolder,
    trashFolder,
    restoreFolder
} from "../controllers/folder.controller.js";

import { asyncHandler } from "../controllers/helpers.js";
import { protect } from "../middleware/auth.middleware.js";

const router = express.Router();

// All folder routes require authentication
router.use(protect);

// Create folder
router.post("/", asyncHandler(createFolder));

// Get folders
router.get("/", asyncHandler(getFolders));

// Get recycle bin folders
router.get("/trash", asyncHandler(getTrashedFolders));

// Rename folder
router.patch(
    "/:folderId/rename",
    asyncHandler(renameFolder)
);

// Move folder
router.patch(
    "/:folderId/move",
    asyncHandler(moveFolder)
);

// Move folder to recycle bin
router.patch(
    "/:folderId/trash",
    asyncHandler(trashFolder)
);

// Restore folder
router.patch(
    "/:folderId/restore",
    asyncHandler(restoreFolder)
);

export default router;