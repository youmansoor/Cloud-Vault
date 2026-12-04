import express from "express";

import {
    register,
    login,
    logout,
    getMe
} from "../controllers/auth.controller.js";

import { asyncHandler } from "../controllers/helpers.js";
import { protect } from "../middleware/auth.middleware.js";

const router = express.Router();

// Public routes
router.post("/register", asyncHandler(register));
router.post("/login", asyncHandler(login));

// Protected routes
router.post("/logout", protect, asyncHandler(logout));
router.get("/me", protect, asyncHandler(getMe));

export default router;