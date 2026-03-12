'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { FileText, Mail, Lock, ArrowRight, Loader2, ArrowLeft, CheckCircle } from 'lucide-react';
import styles from './login.module.css';

type AuthMode =
    | 'login'
    | 'register-email'
    | 'register-otp'
    | 'register-password'
    | 'forgot-email'
    | 'forgot-otp'
    | 'forgot-password'
    | 'reset-success';

function LoginContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const {
        isAuthenticated,
        login,
        registerRequestOtp,
        registerVerifyOtp,
        registerComplete,
        forgotPasswordRequestOtp,
        forgotPasswordVerifyOtp,
        forgotPasswordReset,
    } = useAuth();

    const [mode, setMode] = useState<AuthMode>(searchParams.get('register') ? 'register-email' : 'login');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [otpCode, setOtpCode] = useState('');
    const [verificationToken, setVerificationToken] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        if (isAuthenticated) {
            router.push('/upload');
        }
    }, [isAuthenticated, router]);

    // ============ LOGIN ============
    async function handleLogin(e: React.FormEvent) {
        e.preventDefault();
        setError('');
        setIsLoading(true);

        try {
            await login(email, password);
            router.push('/upload');
        } catch (err: any) {
            setError(err.message || 'Login failed');
        } finally {
            setIsLoading(false);
        }
    }

    // ============ REGISTRATION FLOW ============
    async function handleRegisterRequestOtp(e: React.FormEvent) {
        e.preventDefault();
        setError('');
        setIsLoading(true);

        try {
            await registerRequestOtp(email);
            setMode('register-otp');
        } catch (err: any) {
            setError(err.message || 'Failed to send OTP');
        } finally {
            setIsLoading(false);
        }
    }

    async function handleRegisterVerifyOtp(e: React.FormEvent) {
        e.preventDefault();
        setError('');
        setIsLoading(true);

        try {
            const { verificationToken: token } = await registerVerifyOtp(email, otpCode);
            setVerificationToken(token);
            setOtpCode('');
            setMode('register-password');
        } catch (err: any) {
            setError(err.message || 'Invalid OTP');
        } finally {
            setIsLoading(false);
        }
    }

    async function handleRegisterComplete(e: React.FormEvent) {
        e.preventDefault();
        setError('');

        if (password !== confirmPassword) {
            setError('Passwords do not match');
            return;
        }

        if (password.length < 8) {
            setError('Password must be at least 8 characters');
            return;
        }

        setIsLoading(true);

        try {
            await registerComplete(email, password, verificationToken);
            router.push('/upload');
        } catch (err: any) {
            setError(err.message || 'Registration failed');
        } finally {
            setIsLoading(false);
        }
    }

    // ============ FORGOT PASSWORD FLOW ============
    async function handleForgotRequestOtp(e: React.FormEvent) {
        e.preventDefault();
        setError('');
        setIsLoading(true);

        try {
            await forgotPasswordRequestOtp(email);
            setMode('forgot-otp');
        } catch (err: any) {
            setError(err.message || 'Failed to send OTP');
        } finally {
            setIsLoading(false);
        }
    }

    async function handleForgotVerifyOtp(e: React.FormEvent) {
        e.preventDefault();
        setError('');
        setIsLoading(true);

        try {
            const { verificationToken: token } = await forgotPasswordVerifyOtp(email, otpCode);
            setVerificationToken(token);
            setOtpCode('');
            setMode('forgot-password');
        } catch (err: any) {
            setError(err.message || 'Invalid OTP');
        } finally {
            setIsLoading(false);
        }
    }

    async function handleResetPassword(e: React.FormEvent) {
        e.preventDefault();
        setError('');

        if (password !== confirmPassword) {
            setError('Passwords do not match');
            return;
        }

        if (password.length < 8) {
            setError('Password must be at least 8 characters');
            return;
        }

        setIsLoading(true);

        try {
            await forgotPasswordReset(email, password, verificationToken);
            setMode('reset-success');
        } catch (err: any) {
            setError(err.message || 'Password reset failed');
        } finally {
            setIsLoading(false);
        }
    }

    function resetForm() {
        setEmail('');
        setPassword('');
        setConfirmPassword('');
        setOtpCode('');
        setVerificationToken('');
        setError('');
    }

    function goToLogin() {
        resetForm();
        setMode('login');
    }

    function goToRegister() {
        resetForm();
        setMode('register-email');
    }

    function goToForgotPassword() {
        resetForm();
        setMode('forgot-email');
    }

    // ============ RENDER ============
    const titles: Record<AuthMode, { title: string; subtitle: string }> = {
        'login': { title: 'Welcome Back', subtitle: 'Log in to continue' },
        'register-email': { title: 'Create Account', subtitle: 'Enter your email to get started' },
        'register-otp': { title: 'Verify Email', subtitle: `Enter the code sent to ${email}` },
        'register-password': { title: 'Set Password', subtitle: 'Create a secure password' },
        'forgot-email': { title: 'Forgot Password', subtitle: 'Enter your email to reset password' },
        'forgot-otp': { title: 'Verify Email', subtitle: `Enter the code sent to ${email}` },
        'forgot-password': { title: 'New Password', subtitle: 'Create your new password' },
        'reset-success': { title: 'Password Reset!', subtitle: 'You can now login with your new password' },
    };

    const { title, subtitle } = titles[mode];

    return (
        <div className={styles.page}>
            <Link href="/" className={styles.logo}>
                <FileText size={28} />
                <span>DocSimplify</span>
            </Link>

            <div className={styles.container}>
                <div className={styles.card}>
                    <h1>{title}</h1>
                    <p className={styles.subtitle}>{subtitle}</p>

                    {error && <div className={styles.error}>{error}</div>}

                    {/* LOGIN */}
                    {mode === 'login' && (
                        <form onSubmit={handleLogin} className={styles.form}>
                            <div className={styles.inputGroup}>
                                <Mail size={20} className={styles.inputIcon} />
                                <input
                                    type="email"
                                    placeholder="Email address"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    className="input"
                                    required
                                />
                            </div>
                            <div className={styles.inputGroup}>
                                <Lock size={20} className={styles.inputIcon} />
                                <input
                                    type="password"
                                    placeholder="Password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="input"
                                    required
                                />
                            </div>
                            <button type="button" className={styles.forgotLink} onClick={goToForgotPassword}>
                                Forgot password?
                            </button>
                            <button type="submit" className="btn btn-primary btn-lg" disabled={isLoading}>
                                {isLoading ? <Loader2 size={20} className="animate-spin" /> : <>Log In <ArrowRight size={20} /></>}
                            </button>
                        </form>
                    )}

                    {/* REGISTER - Step 1: Email */}
                    {mode === 'register-email' && (
                        <form onSubmit={handleRegisterRequestOtp} className={styles.form}>
                            <div className={styles.inputGroup}>
                                <Mail size={20} className={styles.inputIcon} />
                                <input
                                    type="email"
                                    placeholder="Email address"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    className="input"
                                    required
                                />
                            </div>
                            <button type="submit" className="btn btn-primary btn-lg" disabled={isLoading}>
                                {isLoading ? <Loader2 size={20} className="animate-spin" /> : <>Send Verification Code <ArrowRight size={20} /></>}
                            </button>
                        </form>
                    )}

                    {/* REGISTER - Step 2: OTP */}
                    {mode === 'register-otp' && (
                        <form onSubmit={handleRegisterVerifyOtp} className={styles.form}>
                            <div className={styles.inputGroup}>
                                <input
                                    type="text"
                                    placeholder="Enter 6-digit code"
                                    value={otpCode}
                                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                                    className={`input ${styles.otpInput}`}
                                    required
                                    maxLength={6}
                                />
                            </div>
                            <button type="submit" className="btn btn-primary btn-lg" disabled={isLoading || otpCode.length !== 6}>
                                {isLoading ? <Loader2 size={20} className="animate-spin" /> : <>Verify Code <ArrowRight size={20} /></>}
                            </button>
                            <button type="button" className={styles.resendBtn} onClick={() => setMode('register-email')}>
                                <ArrowLeft size={16} /> Change email
                            </button>
                        </form>
                    )}

                    {/* REGISTER - Step 3: Password */}
                    {mode === 'register-password' && (
                        <form onSubmit={handleRegisterComplete} className={styles.form}>
                            <div className={styles.inputGroup}>
                                <Lock size={20} className={styles.inputIcon} />
                                <input
                                    type="password"
                                    placeholder="Create password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="input"
                                    required
                                    minLength={8}
                                />
                            </div>
                            <div className={styles.inputGroup}>
                                <Lock size={20} className={styles.inputIcon} />
                                <input
                                    type="password"
                                    placeholder="Confirm password"
                                    value={confirmPassword}
                                    onChange={(e) => setConfirmPassword(e.target.value)}
                                    className="input"
                                    required
                                    minLength={8}
                                />
                            </div>
                            <p className={styles.hint}>Password must be at least 8 characters</p>
                            <button type="submit" className="btn btn-primary btn-lg" disabled={isLoading}>
                                {isLoading ? <Loader2 size={20} className="animate-spin" /> : <>Create Account <ArrowRight size={20} /></>}
                            </button>
                        </form>
                    )}

                    {/* FORGOT PASSWORD - Step 1: Email */}
                    {mode === 'forgot-email' && (
                        <form onSubmit={handleForgotRequestOtp} className={styles.form}>
                            <div className={styles.inputGroup}>
                                <Mail size={20} className={styles.inputIcon} />
                                <input
                                    type="email"
                                    placeholder="Email address"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    className="input"
                                    required
                                />
                            </div>
                            <button type="submit" className="btn btn-primary btn-lg" disabled={isLoading}>
                                {isLoading ? <Loader2 size={20} className="animate-spin" /> : <>Send Reset Code <ArrowRight size={20} /></>}
                            </button>
                        </form>
                    )}

                    {/* FORGOT PASSWORD - Step 2: OTP */}
                    {mode === 'forgot-otp' && (
                        <form onSubmit={handleForgotVerifyOtp} className={styles.form}>
                            <div className={styles.inputGroup}>
                                <input
                                    type="text"
                                    placeholder="Enter 6-digit code"
                                    value={otpCode}
                                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                                    className={`input ${styles.otpInput}`}
                                    required
                                    maxLength={6}
                                />
                            </div>
                            <button type="submit" className="btn btn-primary btn-lg" disabled={isLoading || otpCode.length !== 6}>
                                {isLoading ? <Loader2 size={20} className="animate-spin" /> : <>Verify Code <ArrowRight size={20} /></>}
                            </button>
                            <button type="button" className={styles.resendBtn} onClick={() => setMode('forgot-email')}>
                                <ArrowLeft size={16} /> Change email
                            </button>
                        </form>
                    )}

                    {/* FORGOT PASSWORD - Step 3: New Password */}
                    {mode === 'forgot-password' && (
                        <form onSubmit={handleResetPassword} className={styles.form}>
                            <div className={styles.inputGroup}>
                                <Lock size={20} className={styles.inputIcon} />
                                <input
                                    type="password"
                                    placeholder="New password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="input"
                                    required
                                    minLength={8}
                                />
                            </div>
                            <div className={styles.inputGroup}>
                                <Lock size={20} className={styles.inputIcon} />
                                <input
                                    type="password"
                                    placeholder="Confirm new password"
                                    value={confirmPassword}
                                    onChange={(e) => setConfirmPassword(e.target.value)}
                                    className="input"
                                    required
                                    minLength={8}
                                />
                            </div>
                            <p className={styles.hint}>Password must be at least 8 characters</p>
                            <button type="submit" className="btn btn-primary btn-lg" disabled={isLoading}>
                                {isLoading ? <Loader2 size={20} className="animate-spin" /> : <>Reset Password <ArrowRight size={20} /></>}
                            </button>
                        </form>
                    )}

                    {/* RESET SUCCESS */}
                    {mode === 'reset-success' && (
                        <div className={styles.successBox}>
                            <CheckCircle size={48} className={styles.successIcon} />
                            <button className="btn btn-primary btn-lg" onClick={goToLogin} style={{ width: '100%' }}>
                                Go to Login <ArrowRight size={20} />
                            </button>
                        </div>
                    )}

                    {/* Navigation Links */}
                    {(mode === 'login' || mode === 'register-email') && (
                        <p className={styles.toggle}>
                            {mode === 'login' ? (
                                <>Don't have an account? <button onClick={goToRegister}>Sign up</button></>
                            ) : (
                                <>Already have an account? <button onClick={goToLogin}>Log in</button></>
                            )}
                        </p>
                    )}

                    {(mode.startsWith('forgot') && mode !== 'reset-success') && (
                        <p className={styles.toggle}>
                            <button onClick={goToLogin}><ArrowLeft size={14} /> Back to login</button>
                        </p>
                    )}

                    {(mode === 'register-otp' || mode === 'register-password') && (
                        <p className={styles.toggle}>
                            <button onClick={goToLogin}><ArrowLeft size={14} /> Back to login</button>
                        </p>
                    )}
                </div>
            </div>
        </div>
    );
}

export default function LoginPage() {
    return (
        <Suspense fallback={<div className={styles.loading}><div className="loader"></div></div>}>
            <LoginContent />
        </Suspense>
    );
}
