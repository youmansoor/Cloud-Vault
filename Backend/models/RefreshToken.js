
import mongoose from "mongoose";

const refreshTokenSchema = new mongoose.Schema(
    {
        // User associated with this session
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        // Hashed refresh token
        tokenHash: {
            type: String,
            required: true,
            unique: true,
            select: false
        },

        // Session family identifier
        familyId: {
            type: String,
            required: true
        },

        // Token expiration
        expiresAt: {
            type: Date,
            required: true
        },

        // Revocation timestamp
        revokedAt: {
            type: Date,
            default: null
        },

        // Hash of replacement refresh token
        replacedByTokenHash: {
            type: String,
            default: null,
            select: false
        }
    },
    {
        timestamps: true,
        collection: "refresh_tokens"
    }
);

// Automatically remove expired refresh tokens
refreshTokenSchema.index(
    { expiresAt: 1 },
    { expireAfterSeconds: 0 }
);

// Find sessions belonging to a user
refreshTokenSchema.index({
    user: 1,
    revokedAt: 1
});

// Find token rotation families
refreshTokenSchema.index({
    familyId: 1
});

const RefreshToken =
    mongoose.models.RefreshToken ||
    mongoose.model("RefreshToken", refreshTokenSchema);

export default RefreshToken;