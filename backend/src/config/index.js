import 'dotenv/config';

export const config = {
    port: process.env.PORT || 5002,
    nodeEnv: process.env.NODE_ENV || 'development',

    database: {
        uri: process.env.MONGODB_URI || 'mongodb://localhost:27017/document-simplifier',
    },

    jwt: {
        secret: process.env.JWT_SECRET,
        refreshSecret: process.env.JWT_REFRESH_SECRET,
        expiresIn: process.env.JWT_EXPIRES_IN || '15m',
        refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
    },

    google: {
        clientId: process.env.GOOGLE_CLIENT_ID,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    },

    email: {
        host: process.env.SMTP_HOST,
        port: parseInt(process.env.SMTP_PORT || '587'),
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
        from: process.env.EMAIL_FROM,
    },

    openai: {
        apiKey: process.env.OPENAI_API_KEY,
    },

    razorpay: {
        keyId: process.env.RAZORPAY_KEY_ID,
        keySecret: process.env.RAZORPAY_KEY_SECRET,
    },

    payment: {
        bypassPayment: process.env.BYPASS_PAYMENT === 'true',
    },

    frontend: {
        url: process.env.FRONTEND_URL || 'http://localhost:3000',
    },

    storage: {
        uploadDir: process.env.UPLOAD_DIR || './uploads',
        maxFileSizeMB: parseInt(process.env.MAX_FILE_SIZE_MB || '10'),
        fileExpiryHours: parseInt(process.env.FILE_EXPIRY_HOURS || '72'),
    },

    encryption: {
        key: process.env.ENCRYPTION_KEY,
    },
};
