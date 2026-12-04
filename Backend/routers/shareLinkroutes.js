import express from "express";

import {
    createShareLink,
    getShareLinks,
    revokeShareLink,
    accessShareLink,
    downloadSharedFile
} from "../controllers/shareLink.controller.js";

import { asyncHandler } from "../controllers/helpers.js";
import { protect } from "../middleware/auth.middleware.js";

const router = express.Router();

// Protected: Create share link
router.post(
    "/",
    protect,
    asyncHandler(createShareLink)
);

// Protected: Get user's sharing links
router.get(
    "/",
    protect,
    asyncHandler(getShareLinks)
);

// Protected: Revoke share link
router.patch(
    "/:shareId/revoke",
    protect,
    asyncHandler(revokeShareLink)
);

// Public: Access shared resource
router.get(
    "/:token",
    asyncHandler(accessShareLink)
);

// Public: Download shared file
router.post(
    "/:token/download",
    asyncHandler(downloadSharedFile)
);

export default router;