import { Router } from 'express';
import {
    registerWithPassword,
    loginWithPassword,
    requestOtp,
    verifyOtp,
    resetPassword,
    generateTokens,
    refreshAccessToken,
    revokeRefreshToken,
} from '../services/auth/index.js';
import { authMiddleware } from '../middleware/auth.js';

const router = Router();

// ============ REGISTRATION FLOW ============

// Step 1: Request OTP for registration
router.post('/register/request-otp', async (req, res, next) => {
    try {
        const { email } = req.body;

        if (!email) {
            return res.status(400).json({ error: 'Email required' });
        }

        const result = await requestOtp(email, 'register');
        res.json({ message: 'OTP sent to your email', ...result });
    } catch (error) {
        if (error.message === 'Email already registered') {
            return res.status(409).json({ error: error.message });
        }
        next(error);
    }
});

// Step 2: Verify OTP for registration
router.post('/register/verify-otp', async (req, res, next) => {
    try {
        const { email, code } = req.body;

        if (!email || !code) {
            return res.status(400).json({ error: 'Email and code required' });
        }

        const result = await verifyOtp(email, code, 'register');
        res.json(result);
    } catch (error) {
        if (error.message === 'Invalid or expired OTP') {
            return res.status(401).json({ error: error.message });
        }
        next(error);
    }
});

// Step 3: Complete registration with password
router.post('/register/complete', async (req, res, next) => {
    try {
        const { email, password, verificationToken } = req.body;

        if (!email || !password || !verificationToken) {
            return res.status(400).json({ error: 'Email, password, and verification token required' });
        }

        if (password.length < 8) {
            return res.status(400).json({ error: 'Password must be at least 8 characters' });
        }

        const user = await registerWithPassword(email, password, verificationToken);
        const tokens = await generateTokens(user);

        res.status(201).json({
            user: { id: user._id.toString(), email: user.email },
            ...tokens,
        });
    } catch (error) {
        if (error.message.includes('Verification expired') || error.message.includes('Invalid verification')) {
            return res.status(401).json({ error: error.message });
        }
        if (error.message === 'Email already registered') {
            return res.status(409).json({ error: error.message });
        }
        next(error);
    }
});

// ============ LOGIN ============

router.post('/login', async (req, res, next) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ error: 'Email and password required' });
        }

        const user = await loginWithPassword(email, password);
        const tokens = await generateTokens(user);

        res.json({
            user: { id: user._id.toString(), email: user.email },
            ...tokens,
        });
    } catch (error) {
        if (error.message === 'Invalid email or password') {
            return res.status(401).json({ error: error.message });
        }
        next(error);
    }
});

// ============ FORGOT PASSWORD FLOW ============

// Step 1: Request OTP for password reset
router.post('/forgot-password/request-otp', async (req, res, next) => {
    try {
        const { email } = req.body;

        if (!email) {
            return res.status(400).json({ error: 'Email required' });
        }

        const result = await requestOtp(email, 'forgot_password');
        res.json({ message: 'OTP sent to your email', ...result });
    } catch (error) {
        if (error.message === 'No account found with this email') {
            return res.status(404).json({ error: error.message });
        }
        next(error);
    }
});

// Step 2: Verify OTP for password reset
router.post('/forgot-password/verify-otp', async (req, res, next) => {
    try {
        const { email, code } = req.body;

        if (!email || !code) {
            return res.status(400).json({ error: 'Email and code required' });
        }

        const result = await verifyOtp(email, code, 'forgot_password');
        res.json(result);
    } catch (error) {
        if (error.message === 'Invalid or expired OTP') {
            return res.status(401).json({ error: error.message });
        }
        next(error);
    }
});

// Step 3: Reset password
router.post('/forgot-password/reset', async (req, res, next) => {
    try {
        const { email, newPassword, verificationToken } = req.body;

        if (!email || !newPassword || !verificationToken) {
            return res.status(400).json({ error: 'Email, new password, and verification token required' });
        }

        if (newPassword.length < 8) {
            return res.status(400).json({ error: 'Password must be at least 8 characters' });
        }

        await resetPassword(email, newPassword, verificationToken);

        res.json({ message: 'Password reset successfully. Please login with your new password.' });
    } catch (error) {
        if (error.message.includes('Verification expired') || error.message.includes('Invalid verification')) {
            return res.status(401).json({ error: error.message });
        }
        next(error);
    }
});

// ============ TOKEN MANAGEMENT ============

// Refresh token
router.post('/refresh', async (req, res, next) => {
    try {
        const { refreshToken } = req.body;

        if (!refreshToken) {
            return res.status(400).json({ error: 'Refresh token required' });
        }

        const tokens = await refreshAccessToken(refreshToken);
        res.json(tokens);
    } catch (error) {
        if (error.message === 'Invalid refresh token') {
            return res.status(401).json({ error: error.message });
        }
        next(error);
    }
});

// Logout
router.post('/logout', authMiddleware, async (req, res) => {
    await revokeRefreshToken(req.user._id);
    res.json({ message: 'Logged out' });
});

// Get current user
router.get('/me', authMiddleware, (req, res) => {
    res.json({
        user: {
            id: req.user._id.toString(),
            email: req.user.email,
            createdAt: req.user.createdAt,
        },
    });
});

export default router;
