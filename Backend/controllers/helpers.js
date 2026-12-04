
import crypto from "node:crypto";
import mongoose from "mongoose";
import { promisify } from "node:util";

const scryptAsync = promisify(crypto.scrypt);

// ASYNC ERROR HANDLER
export const asyncHandler = (fn) => {
    return (req, res, next) => {
        Promise.resolve(fn(req, res, next)).catch(next);
    };
};


// GET AUTHENTICATED USER ID
export const getUserId = (req) => {
    return req.user?.id || req.user?._id || req.user?.userId;
};


// CREATE HTTP ERROR
export const httpError = (statusCode, message) => {
    const error = new Error(message);
    error.statusCode = statusCode;
    return error;
};


// VALIDATE MONGODB ID
export const isValidId = (id) => {
    return mongoose.isValidObjectId(id);
};


// HASH RANDOM TOKENS
export const hashToken = (token) => {
    return crypto
        .createHash("sha256")
        .update(token)
        .digest("hex");
};


// PASSWORD HASHING USING NODE.JS CRYPTO
export const hashPassword = async (password) => {

    const salt = crypto.randomBytes(16).toString("hex");

    const key = await scryptAsync(
        password,
        salt,
        64,
        {
            N: 16384,
            r: 8,
            p: 1,
            maxmem: 64 * 1024 * 1024
        }
    );

    return `scrypt$16384$8$1$${salt}$${key.toString("hex")}`;
};


// VERIFY PASSWORD
export const verifyPassword = async (password, storedHash) => {

    const parts = storedHash.split("$");

    if (parts.length !== 6 || parts[0] !== "scrypt") {
        return false;
    }

    const [, N, r, p, salt, savedKey] = parts;

    if (
        N !== "16384" ||
        r !== "8" ||
        p !== "1" ||
        !/^[a-f0-9]{32}$/i.test(salt) ||
        !/^[a-f0-9]{128}$/i.test(savedKey)
    ) {
        return false;
    }

    const key = await scryptAsync(
        password,
        salt,
        64,
        {
            N: 16384,
            r: 8,
            p: 1,
            maxmem: 64 * 1024 * 1024
        }
    );

    const storedKey = Buffer.from(savedKey, "hex");

    return crypto.timingSafeEqual(key, storedKey);
};


// PUBLIC USER INFORMATION
export const publicUser = (user) => {

    return {

        id: user._id,

        name: user.name,

        email: user.email,

        role: user.role,

        storageQuotaBytes: user.storageQuotaBytes,

        storageUsedBytes: user.storageUsedBytes,

        emailVerified: user.emailVerified,

        createdAt: user.createdAt

    };

};


// GET BEARER TOKEN
export const getBearerToken = (req) => {

    const authorization = req.headers.authorization || "";

    const match = authorization.match(/^Bearer ([A-Za-z0-9_-]+)$/);

    return match ? match[1] : null;

};


// DUPLICATE DATABASE ERROR
export const isDuplicateError = (error) => {
    return error?.code === 11000;
};