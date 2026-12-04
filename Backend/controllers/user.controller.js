
import User from "../models/User.js";
import RefreshToken from "../models/RefreshToken.js";

import {
    getUserId,
    httpError,
    publicUser,
    hashPassword,
    verifyPassword
} from "./helpers.js";


// GET PROFILE
export const getProfile = async (req, res) => {

    const user = await User.findById(getUserId(req));

    if (!user) {
        throw httpError(404, "User not found");
    }

    res.status(200).json({

        success: true,

        user: publicUser(user)

    });

};


// UPDATE PROFILE
export const updateProfile = async (req, res) => {

    const { name } = req.body;

    if (
        typeof name !== "string" ||
        name.trim().length < 2 ||
        name.trim().length > 100
    ) {
        throw httpError(400, "Name must contain 2 to 100 characters");
    }

    const user = await User.findByIdAndUpdate(

        getUserId(req),

        {
            $set: {
                name: name.trim()
            }
        },

        {
            new: true,
            runValidators: true
        }

    );

    if (!user) {
        throw httpError(404, "User not found");
    }

    res.status(200).json({

        success: true,

        message: "Profile updated successfully",

        user: publicUser(user)

    });

};


// CHANGE PASSWORD
export const changePassword = async (req, res) => {

    const { currentPassword, newPassword } = req.body;

    if (
        typeof currentPassword !== "string" ||
        typeof newPassword !== "string"
    ) {
        throw httpError(400, "Current and new passwords are required");
    }

    if (
        newPassword.length < 8 ||
        Buffer.byteLength(newPassword, "utf8") > 1024
    ) {
        throw httpError(400, "New password must be at least 8 characters");
    }

    if (currentPassword === newPassword) {
        throw httpError(400, "New password must be different");
    }

    const user = await User.findById(
        getUserId(req)
    ).select("+passwordHash");

    if (!user) {
        throw httpError(404, "User not found");
    }

    const validPassword = await verifyPassword(
        currentPassword,
        user.passwordHash
    );

    if (!validPassword) {
        throw httpError(401, "Current password is incorrect");
    }

    user.passwordHash = await hashPassword(newPassword);

    await user.save();

    // Revoke all existing sessions.
    await RefreshToken.updateMany(

        {
            user: user._id,
            revokedAt: null
        },

        {
            $set: {
                revokedAt: new Date()
            }
        }

    );

    res.status(200).json({

        success: true,

        message: "Password changed. Please log in again."

    });

};


// GET STORAGE USAGE
export const getStorageUsage = async (req, res) => {

    const user = await User.findById(
        getUserId(req)
    ).select("storageQuotaBytes storageUsedBytes");

    if (!user) {
        throw httpError(404, "User not found");
    }

    const quota = user.storageQuotaBytes || 0;

    const used = user.storageUsedBytes || 0;

    const remaining = Math.max(0, quota - used);

    const percentage = quota > 0
        ? Number(((used / quota) * 100).toFixed(2))
        : 0;

    res.status(200).json({

        success: true,

        storage: {

            quotaBytes: quota,

            usedBytes: used,

            remainingBytes: remaining,

            usagePercentage: percentage,

            quotaExceeded: used > quota

        }

    });

};