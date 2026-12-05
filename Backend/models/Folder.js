
import mongoose from "mongoose";

const folderSchema = new mongoose.Schema(
    {
        // Folder owner
        owner: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        // Folder name
        name: {
            type: String,
            required: true,
            trim: true,
            minlength: 1,
            maxlength: 100
        },

        // Normalized folder name for duplicate checking
        nameNormalized: {
            type: String,
            required: true
        },

        // Parent folder (null means root folder)
        parentFolder: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Folder",
            default: null
        },

        // Recycle bin status
        isTrashed: {
            type: Boolean,
            default: false
        },

        // Trash timestamp
        trashedAt: {
            type: Date,
            default: null
        }
    },
    {
        timestamps: true,
        collection: "folders"
    }
);

// Normalize folder names before validation
folderSchema.pre("validate", function () {
    if (typeof this.name === "string") {
        this.nameNormalized = this.name.trim().toLowerCase();
    }
});

// Prevent duplicate active folder names
// within the same parent folder and owner.
folderSchema.index(
    {
        owner: 1,
        parentFolder: 1,
        nameNormalized: 1
    },
    {
        unique: true,
        partialFilterExpression: {
            isTrashed: false
        }
    }
);

// Faster folder lookup
folderSchema.index({
    owner: 1,
    parentFolder: 1
});

const Folder =
    mongoose.models.Folder ||
    mongoose.model("Folder", folderSchema);

export default Folder;