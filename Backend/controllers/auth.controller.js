
import crypto from "node:crypto";

import User from "../models/User.js";
import RefreshToken from "../models/RefreshToken.js";

import {
    httpError,
    hashPassword,
    verifyPassword,
    hashToken,
    getBearerToken,
    publicUser,
    isDuplicateError
} from "./helpers.js";

const SESSION_DAYS = 30;


// CREATE LOGIN SESSION
const createSession = async (user) => {

    const rawToken = crypto.randomBytes(32).toString("base64url");

    const tokenHash = hashToken(rawToken);

    const expiresAt = new Date(
        Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000
    );

    await RefreshToken.create({

        user: user._id,

        tokenHash,

        familyId: crypto.randomUUID(),

        expiresAt

    });

    return rawToken;
};


// REGISTER
export const register = async (req, res) => {

    const { name, email, password } = req.body;

    if (!name || !email || !password) {
        throw httpError(400, "Name, email and password are required");
    }

    if (
        typeof name !== "string" ||
        name.trim().length < 2 ||
        name.trim().length > 100
    ) {
        throw httpError(400, "Name must contain 2 to 100 characters");
    }

    if (typeof email !== "string") {
        throw httpError(400, "Invalid email address");
    }

    const normalizedEmail = email.trim().toLowerCase();

    if (
        normalizedEmail.length > 254 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)
    ) {
        throw httpError(400, "Please enter a valid email address");
    }

    if (
        typeof password !== "string" ||
        password.length < 8 ||
        Buffer.byteLength(password, "utf8") > 1024
    ) {
        throw httpError(400, "Password must be at least 8 characters and no more than 1024 UTF-8 bytes");
    }

    const passwordHash = await hashPassword(password);

    try {

        const user = await User.create({

            name: name.trim(),

            email: normalizedEmail,

            passwordHash

        });

        const accessToken = await createSession(user);

        res.status(201).json({

            success: true,

            message: "Account created successfully",

            accessToken,

            user: publicUser(user)

        });

    } catch (error) {

        if (isDuplicateError(error)) {
            throw httpError(409, "Email already registered");
        }

        throw error;

    }

};


// LOGIN
export const login = async (req, res) => {

    const { email, password } = req.body;

    if (
        typeof email !== "string" ||
        typeof password !== "string" ||
        !email.trim()
    ) {
        throw httpError(400, "Email and password are required");
    }

    const user = await User.findOne({

        email: email.trim().toLowerCase()

    }).select("+passwordHash");

    if (!user) {
        throw httpError(401, "Invalid email or password");
    }

    const validPassword = await verifyPassword(
        password,
        user.passwordHash
    );

    if (!validPassword) {
        throw httpError(401, "Invalid email or password");
    }

    if (!user.isActive) {
        throw httpError(403, "Your account is disabled");
    }

    user.lastLoginAt = new Date();

    await user.save();

    const accessToken = await createSession(user);

    res.status(200).json({

        success: true,

        message: "Login successful",

        accessToken,

        user: publicUser(user)

    });

};


// LOGOUT
export const logout = async (req, res) => {

    const token = getBearerToken(req);

    if (token) {

        await RefreshToken.updateOne(

            {
                tokenHash: hashToken(token),
                revokedAt: null
            },

            {
                $set: {
                    revokedAt: new Date()
                }
            }

        );

    }

    res.status(200).json({

        success: true,

        message: "Logout successful"

    });

};


// CURRENT USER
export const getMe = async (req, res) => {

    const userId = req.user?.id;

    const user = await User.findById(userId);

    if (!user) {
        throw httpError(404, "User not found");
    }

    res.status(200).json({

        success: true,

        user: publicUser(user)

    });

};