
import mongoose from "mongoose";

const shareLinkSchema = new mongoose.Schema(
    {
        // User who created the sharing link
        owner: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        // Shared resource type
        resourceType: {
            type: String,
            enum: ["file", "folder"],
            required: true
        },

        // ID of shared file or folder
        resourceId: {
            type: mongoose.Schema.Types.ObjectId,
            required: true
        },

        // Hashed random sharing token
        tokenHash: {
            type: String,
            required: true,
            unique: true,
            select: false
        },

        // Optional password hash for protected sharing
        passwordHash: {
            type: String,
            default: null,
            select: false
        },

        // Link permissions
        permissions: {
            type: [{
                type: String,
                enum: ["view", "download"]
            }],
            default: ["view", "download"],
            validate: {
                validator: value => value.length > 0,
                message: "At least one permission is required"
            }
        },

        // Link expiration
        expiresAt: {
            type: Date,
            default: null
        },

        // Maximum permitted downloads
        maxDownloads: {
            type: Number,
            default: null,
            min: 1
        },

        // Current download count
        downloadCount: {
            type: Number,
            default: 0,
            min: 0
        },

        // Link revocation
        isRevoked: {
            type: Boolean,
            default: false
        }
    },
    {
        timestamps: true,
        collection: "share_links"
    }
);

// Token lookup
shareLinkSchema.index(
    { tokenHash: 1 },
    { unique: true }
);

// Automatically remove expired links
shareLinkSchema.index(
    { expiresAt: 1 },
    { expireAfterSeconds: 0 }
);

shareLinkSchema.index({
    owner: 1,
    resourceId: 1
});

const ShareLink =
    mongoose.models.ShareLink ||
    mongoose.model("ShareLink", shareLinkSchema);

export default ShareLink;