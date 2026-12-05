
import mongoose from "mongoose";

const fileSchema = new mongoose.Schema(
    {
        // File owner
        owner: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true
        },

        // Original file name
        originalName: {
            type: String,
            required: true,
            trim: true,
            maxlength: 255
        },

        // Random generated storage identifier
        storageKey: {
            type: String,
            required: true,
            unique: true
        },

        // File MIME type
        mimeType: {
            type: String,
            required: true,
            maxlength: 150
        },

        // File extension
        extension: {
            type: String,
            default: ""
        },

        // File size in bytes
        size: {
            type: Number,
            required: true,
            min: 0
        },

        // File checksum (SHA-256)
        checksum: {
            type: String,
            default: null
        },

        // File storage provider
        storageProvider: {
            type: String,
            enum: ["local", "s3"],
            default: "local"
        },

        // Parent folder
        folder: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Folder",
            default: null
        },

        // Upload status
        status: {
            type: String,
            enum: ["uploading", "ready", "failed"],
            default: "uploading"
        },

        // Recycle bin status
        isTrashed: {
            type: Boolean,
            default: false
        },

        // When the file was moved to recycle bin
        trashedAt: {
            type: Date,
            default: null
        }
    },
    {
        timestamps: true,
        collection: "files"
    }
);

// File listing and filtering
fileSchema.index({
    owner: 1,
    folder: 1,
    isTrashed: 1,
    createdAt: -1
});

// File searching
fileSchema.index({
    owner: 1,
    originalName: 1
});

const File =
    mongoose.models.File ||
    mongoose.model("File", fileSchema);

export default File;