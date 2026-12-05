import express from "express";

import {
    getProfile,
    updateProfile,
    changePassword,
    getStorageUsage
} from "../controllers/user.controller.js";

import { asyncHandler } from "../controllers/helpers.js";
import { protect } from "../middleware/auth.middleware.js";

const router = express.Router();

// All user routes require authentication
router.use(protect);

router.get("/profile", asyncHandler(getProfile));

router.put("/profile", asyncHandler(updateProfile));

router.patch("/change-password", asyncHandler(changePassword));

router.get("/storage", asyncHandler(getStorageUsage));

export default router;