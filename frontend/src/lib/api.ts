const API_BASE = '/api';

interface RequestOptions extends RequestInit {
    skipAuth?: boolean;
}

class ApiClient {
    private accessToken: string | null = null;
    private refreshToken: string | null = null;

    constructor() {
        if (typeof window !== 'undefined') {
            this.accessToken = localStorage.getItem('accessToken');
            this.refreshToken = localStorage.getItem('refreshToken');
        }
    }

    setTokens(accessToken: string, refreshToken: string) {
        this.accessToken = accessToken;
        this.refreshToken = refreshToken;
        localStorage.setItem('accessToken', accessToken);
        localStorage.setItem('refreshToken', refreshToken);
    }

    clearTokens() {
        this.accessToken = null;
        this.refreshToken = null;
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
    }

    private async request<T>(endpoint: string, options: RequestOptions = {}): Promise<T> {
        const { skipAuth, ...fetchOptions } = options;

        const headers: HeadersInit = {
            ...(fetchOptions.headers || {}),
        };

        if (!skipAuth && this.accessToken) {
            (headers as Record<string, string>)['Authorization'] = `Bearer ${this.accessToken}`;
        }

        if (!(fetchOptions.body instanceof FormData)) {
            (headers as Record<string, string>)['Content-Type'] = 'application/json';
        }

        const response = await fetch(`${API_BASE}${endpoint}`, {
            ...fetchOptions,
            headers,
        });

        // Handle token expiration
        if (response.status === 401 && !skipAuth && this.refreshToken) {
            const refreshed = await this.refreshAccessToken();
            if (refreshed) {
                (headers as Record<string, string>)['Authorization'] = `Bearer ${this.accessToken}`;
                const retryResponse = await fetch(`${API_BASE}${endpoint}`, {
                    ...fetchOptions,
                    headers,
                });
                return this.handleResponse(retryResponse);
            }
        }

        return this.handleResponse(response);
    }

    private async handleResponse<T>(response: Response): Promise<T> {
        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || 'Request failed');
        }

        return data;
    }

    private async refreshAccessToken(): Promise<boolean> {
        try {
            const response = await fetch(`${API_BASE}/auth/refresh`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ refreshToken: this.refreshToken }),
            });

            if (!response.ok) {
                this.clearTokens();
                return false;
            }

            const data = await response.json();
            this.setTokens(data.accessToken, data.refreshToken);
            return true;
        } catch {
            this.clearTokens();
            return false;
        }
    }

    // ============ REGISTRATION (3-step flow) ============

    async registerRequestOtp(email: string) {
        return this.request<{ message: string; expiresIn: number }>(
            '/auth/register/request-otp',
            { method: 'POST', body: JSON.stringify({ email }), skipAuth: true }
        );
    }

    async registerVerifyOtp(email: string, code: string) {
        return this.request<{ verified: boolean; verificationToken: string }>(
            '/auth/register/verify-otp',
            { method: 'POST', body: JSON.stringify({ email, code }), skipAuth: true }
        );
    }

    async registerComplete(email: string, password: string, verificationToken: string) {
        const data = await this.request<{ user: any; accessToken: string; refreshToken: string }>(
            '/auth/register/complete',
            { method: 'POST', body: JSON.stringify({ email, password, verificationToken }), skipAuth: true }
        );
        this.setTokens(data.accessToken, data.refreshToken);
        return data;
    }

    // ============ LOGIN ============

    async login(email: string, password: string) {
        const data = await this.request<{ user: any; accessToken: string; refreshToken: string }>(
            '/auth/login',
            { method: 'POST', body: JSON.stringify({ email, password }), skipAuth: true }
        );
        this.setTokens(data.accessToken, data.refreshToken);
        return data;
    }

    // ============ FORGOT PASSWORD (3-step flow) ============

    async forgotPasswordRequestOtp(email: string) {
        return this.request<{ message: string; expiresIn: number }>(
            '/auth/forgot-password/request-otp',
            { method: 'POST', body: JSON.stringify({ email }), skipAuth: true }
        );
    }

    async forgotPasswordVerifyOtp(email: string, code: string) {
        return this.request<{ verified: boolean; verificationToken: string }>(
            '/auth/forgot-password/verify-otp',
            { method: 'POST', body: JSON.stringify({ email, code }), skipAuth: true }
        );
    }

    async forgotPasswordReset(email: string, newPassword: string, verificationToken: string) {
        return this.request<{ message: string }>(
            '/auth/forgot-password/reset',
            { method: 'POST', body: JSON.stringify({ email, newPassword, verificationToken }), skipAuth: true }
        );
    }

    // ============ SESSION ============

    async logout() {
        try {
            await this.request('/auth/logout', { method: 'POST' });
        } finally {
            this.clearTokens();
        }
    }

    async getMe() {
        return this.request<{ user: any }>('/auth/me');
    }

    // ============ DOCUMENT ============

    async uploadDocument(file: File) {
        const formData = new FormData();
        formData.append('file', file);
        return this.request<{
            documentId: string;
            fileName: string;
            pageCount: number;
            estimatedCost: number;
            estimatedCostPaise: number;
            expiresAt: string;
        }>('/upload', { method: 'POST', body: formData });
    }

    async createPaymentOrder(documentId: string, language: string = 'en') {
        return this.request<{
            orderId: string;
            amount: number;
            currency: string;
            documentId: string;
            keyId: string;
        }>('/payment/create', {
            method: 'POST',
            body: JSON.stringify({ documentId, language })
        });
    }

    async verifyPayment(data: {
        documentId: string;
        orderId: string;
        paymentId: string;
        signature: string;
        language: string;
    }) {
        return this.request<{ success: boolean; documentId: string }>(
            '/payment/verify',
            { method: 'POST', body: JSON.stringify(data) }
        );
    }

    async startAnalysis(documentId: string) {
        return this.request<{ status: string; documentId: string }>(
            `/analyze/${documentId}`,
            { method: 'POST' }
        );
    }

    async getResult(documentId: string) {
        return this.request<{
            documentId: string;
            fileName: string;
            status: string;
            result?: any;
            error?: string;
        }>(`/result/${documentId}`);
    }

    async getHistory(limit: number = 50) {
        return this.request<{ documents: any[]; total: number }>(
            `/history?limit=${limit}`
        );
    }
}

export const api = new ApiClient();
