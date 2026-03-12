import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User, Otp, RefreshToken } from '../../models/index.js';
import { config } from '../../config/index.js';
import { sendOtpEmail } from './email.js';

// ============ USER OPERATIONS ============

export async function findUserByEmail(email) {
    return User.findOne({ email: email.toLowerCase() });
}

export async function findUserById(id) {
    return User.findById(id);
}

// ============ OTP OPERATIONS ============

function generateOtp() {
    return Math.floor(100000 + Math.random() * 900000).toString();
}

/**
 * Request OTP for registration or forgot password
 * @param {string} email 
 * @param {string} type - 'register' | 'forgot_password'
 */
export async function requestOtp(email, type = 'register') {
    const normalizedEmail = email.toLowerCase();

    // For registration, check if email already exists
    if (type === 'register') {
        const existingUser = await findUserByEmail(normalizedEmail);
        if (existingUser) {
            throw new Error('Email already registered');
        }
    }

    // For forgot password, check if email exists
    if (type === 'forgot_password') {
        const existingUser = await findUserByEmail(normalizedEmail);
        if (!existingUser) {
            throw new Error('No account found with this email');
        }
    }

    const code = generateOtp();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes

    // Invalidate previous OTPs of same type
    await Otp.updateMany(
        { email: normalizedEmail, type, used: false },
        { used: true }
    );

    // Create new OTP
    const otp = new Otp({
        email: normalizedEmail,
        code,
        type,
        expiresAt,
    });
    await otp.save();

    // Send email
    await sendOtpEmail(email, code, type);

    return { expiresIn: 300 };
}

/**
 * Verify OTP and return verification token
 */
export async function verifyOtp(email, code, type = 'register') {
    const normalizedEmail = email.toLowerCase();

    const otp = await Otp.findOne({
        email: normalizedEmail,
        code,
        type,
        used: false,
        expiresAt: { $gt: new Date() },
    }).sort({ createdAt: -1 });

    if (!otp) {
        throw new Error('Invalid or expired OTP');
    }

    // Mark as used
    otp.used = true;
    await otp.save();

    // Return a short-lived verification token (10 mins)
    const verificationToken = jwt.sign(
        { email: normalizedEmail, type, verified: true },
        config.jwt.secret,
        { expiresIn: '10m' }
    );

    return { verified: true, verificationToken };
}

// ============ REGISTRATION (OTP verified first, then password) ============

export async function registerWithPassword(email, password, verificationToken) {
    // Verify the token
    let payload;
    try {
        payload = jwt.verify(verificationToken, config.jwt.secret);
    } catch {
        throw new Error('Verification expired. Please verify email again.');
    }

    if (payload.email !== email.toLowerCase() || payload.type !== 'register' || !payload.verified) {
        throw new Error('Invalid verification token');
    }

    // Check if already registered (race condition protection)
    const existing = await findUserByEmail(email);
    if (existing) {
        throw new Error('Email already registered');
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const user = new User({
        email: email.toLowerCase(),
        passwordHash,
        authProvider: 'email',
    });
    await user.save();

    return user;
}

// ============ LOGIN ============

export async function loginWithPassword(email, password) {
    const user = await findUserByEmail(email);
    if (!user || !user.passwordHash) {
        throw new Error('Invalid email or password');
    }

    const isValid = await bcrypt.compare(password, user.passwordHash);
    if (!isValid) {
        throw new Error('Invalid email or password');
    }

    return user;
}

// ============ FORGOT PASSWORD ============

export async function resetPassword(email, newPassword, verificationToken) {
    // Verify the token
    let payload;
    try {
        payload = jwt.verify(verificationToken, config.jwt.secret);
    } catch {
        throw new Error('Verification expired. Please verify email again.');
    }

    if (payload.email !== email.toLowerCase() || payload.type !== 'forgot_password' || !payload.verified) {
        throw new Error('Invalid verification token');
    }

    const user = await findUserByEmail(email);
    if (!user) {
        throw new Error('User not found');
    }

    const passwordHash = await bcrypt.hash(newPassword, 12);
    user.passwordHash = passwordHash;
    await user.save();

    // Revoke all existing refresh tokens (security: log out all sessions)
    await RefreshToken.deleteMany({ userId: user._id });

    return user;
}

// ============ JWT TOKENS ============

export async function generateTokens(user) {
    const accessToken = jwt.sign(
        { userId: user._id.toString(), email: user.email },
        config.jwt.secret,
        { expiresIn: config.jwt.expiresIn }
    );

    const refreshToken = jwt.sign(
        { userId: user._id.toString(), type: 'refresh' },
        config.jwt.refreshSecret,
        { expiresIn: config.jwt.refreshExpiresIn }
    );

    // Store refresh token hash
    const tokenHash = bcrypt.hashSync(refreshToken, 10);
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

    const refreshTokenDoc = new RefreshToken({
        userId: user._id,
        tokenHash,
        expiresAt,
    });
    await refreshTokenDoc.save();

    return { accessToken, refreshToken };
}

export function verifyAccessToken(token) {
    return jwt.verify(token, config.jwt.secret);
}

export async function refreshAccessToken(refreshToken) {
    const payload = jwt.verify(refreshToken, config.jwt.refreshSecret);

    const storedTokens = await RefreshToken.find({
        userId: payload.userId,
        expiresAt: { $gt: new Date() },
    });

    const validToken = storedTokens.find(t => bcrypt.compareSync(refreshToken, t.tokenHash));
    if (!validToken) {
        throw new Error('Invalid refresh token');
    }

    const user = await findUserById(payload.userId);
    if (!user) {
        throw new Error('User not found');
    }

    return generateTokens(user);
}

export async function revokeRefreshToken(userId) {
    await RefreshToken.deleteMany({ userId });
}
