
import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
    {
        // User's full name
        name: {
            type: String,
            required: [true, "Name is required"],
            trim: true,
            minlength: 2,
            maxlength: 100
        },

        // User's email address
        email: {
            type: String,
            required: [true, "Email is required"],
            unique: true,
            lowercase: true,
            trim: true,
            maxlength: 254
        },

        // Hashed password (never store plain passwords)
        passwordHash: {
            type: String,
            required: true,
            select: false
        },

        // Account role
        role: {
            type: String,
            enum: ["user", "admin"],
            default: "user"
        },

        // Storage limit: 5 GB by default
        storageQuotaBytes: {
            type: Number,
            default: 5 * 1024 * 1024 * 1024,
            min: 0
        },

        // Current storage usage
        storageUsedBytes: {
            type: Number,
            default: 0,
            min: 0
        },

        // Account status
        isActive: {
            type: Boolean,
            default: true
        },

        // Email verification status
        emailVerified: {
            type: Boolean,
            default: false
        },

        // Last login timestamp
        lastLoginAt: {
            type: Date,
            default: null
        }
    },
    {
        timestamps: true,
        collection: "users"
    }
);

// Useful for account lookups
userSchema.index({ email: 1 }, { unique: true });

const User =
    mongoose.models.User ||
    mongoose.model("User", userSchema);

export default User;