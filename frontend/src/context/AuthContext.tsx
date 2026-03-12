'use client';

import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { api } from '@/lib/api';

interface User {
    id: string;
    email: string;
}

interface AuthContextType {
    user: User | null;
    isLoading: boolean;
    isAuthenticated: boolean;
    login: (email: string, password: string) => Promise<void>;
    registerRequestOtp: (email: string) => Promise<void>;
    registerVerifyOtp: (email: string, code: string) => Promise<{ verificationToken: string }>;
    registerComplete: (email: string, password: string, verificationToken: string) => Promise<void>;
    forgotPasswordRequestOtp: (email: string) => Promise<void>;
    forgotPasswordVerifyOtp: (email: string, code: string) => Promise<{ verificationToken: string }>;
    forgotPasswordReset: (email: string, newPassword: string, verificationToken: string) => Promise<void>;
    logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        checkAuth();
    }, []);

    async function checkAuth() {
        try {
            const { user } = await api.getMe();
            setUser(user);
        } catch {
            setUser(null);
        } finally {
            setIsLoading(false);
        }
    }

    async function login(email: string, password: string) {
        const { user } = await api.login(email, password);
        setUser(user);
    }

    async function registerRequestOtp(email: string) {
        await api.registerRequestOtp(email);
    }

    async function registerVerifyOtp(email: string, code: string) {
        const { verificationToken } = await api.registerVerifyOtp(email, code);
        return { verificationToken };
    }

    async function registerComplete(email: string, password: string, verificationToken: string) {
        const { user } = await api.registerComplete(email, password, verificationToken);
        setUser(user);
    }

    async function forgotPasswordRequestOtp(email: string) {
        await api.forgotPasswordRequestOtp(email);
    }

    async function forgotPasswordVerifyOtp(email: string, code: string) {
        const { verificationToken } = await api.forgotPasswordVerifyOtp(email, code);
        return { verificationToken };
    }

    async function forgotPasswordReset(email: string, newPassword: string, verificationToken: string) {
        await api.forgotPasswordReset(email, newPassword, verificationToken);
    }

    async function logout() {
        await api.logout();
        setUser(null);
    }

    return (
        <AuthContext.Provider
            value={{
                user,
                isLoading,
                isAuthenticated: !!user,
                login,
                registerRequestOtp,
                registerVerifyOtp,
                registerComplete,
                forgotPasswordRequestOtp,
                forgotPasswordVerifyOtp,
                forgotPasswordReset,
                logout,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
}
