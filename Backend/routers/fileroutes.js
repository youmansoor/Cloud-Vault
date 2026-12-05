import express from "express";

import {
    uploadFile,
    getFiles,
    downloadFile,
    renameFile,
    moveFile,
    trashFile,
    getTrashedFiles,
    restoreFile,
    permanentlyDeleteFile
} from "../controllers/file.controller.js";

import { asyncHandler } from "../controllers/helpers.js";
import { protect } from "../middleware/auth.middleware.js";

const router = express.Router();

// All file routes require authentication
router.use(protect);

// File upload (raw binary request body)
router.post("/", asyncHandler(uploadFile));

// Get user files
router.get("/", asyncHandler(getFiles));

// Recycle bin
router.get("/trash", asyncHandler(getTrashedFiles));

// Download file
router.get(
    "/:fileId/download",
    asyncHandler(downloadFile)
);

// Rename file
router.patch(
    "/:fileId/rename",
    asyncHandler(renameFile)
);

// Move file
router.patch(
    "/:fileId/move",
    asyncHandler(moveFile)
);

// Move to recycle bin
router.patch(
    "/:fileId/trash",
    asyncHandler(trashFile)
);

// Restore file
router.patch(
    "/:fileId/restore",
    asyncHandler(restoreFile)
);

// Permanently delete file
router.delete(
    "/:fileId/permanent",
    asyncHandler(permanentlyDeleteFile)
);

export default router;