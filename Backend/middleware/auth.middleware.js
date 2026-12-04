import RefreshToken from "../models/RefreshToken.js";
import User from "../models/User.js";
import {
    asyncHandler,
    getBearerToken,
    hashToken,
    httpError
} from "../controllers/helpers.js";

/**
 * Authenticates requests using a Bearer session token stored in RefreshToken.
 */
export const protect = asyncHandler(async (req, res, next) => {
    const token = getBearerToken(req);

    if (!token) {
        throw httpError(401, "Authentication required");
    }

    const session = await RefreshToken.findOne({
        tokenHash: hashToken(token),
        revokedAt: null,
        expiresAt: { $gt: new Date() }
    });

    if (!session) {
        throw httpError(401, "Invalid or expired token");
    }

    const user = await User.findById(session.user);

    if (!user) {
        throw httpError(401, "User not found");
    }

    if (!user.isActive) {
        throw httpError(403, "Your account is disabled");
    }

    req.user = user;
    next();
});
