import RefreshToken from "../models/RefreshToken.js";
import User from "../models/User.js";
import { getBearerToken, hashToken, httpError } from "../controllers/helpers.js";

/**
 * Authenticates requests using the opaque Bearer session token stored in RefreshToken.
 */
export const protect = async (req, res, next) => {
    try {
        const token = getBearerToken(req);

        if (!token) {
            return next(httpError(401, "Authentication required"));
        }

        const tokenHash = hashToken(token);

        const session = await RefreshToken.findOne({
            tokenHash,
            revokedAt: null,
            expiresAt: { $gt: new Date() }
        });

        if (!session) {
            return next(httpError(401, "Invalid or expired session"));
        }

        const user = await User.findById(session.user);

        if (!user || !user.isActive) {
            return next(httpError(401, "User account unavailable"));
        }

        req.user = {
            id: user._id,
            _id: user._id,
            role: user.role,
            email: user.email,
            name: user.name
        };

        next();
    } catch (error) {
        next(error);
    }
};
