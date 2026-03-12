import crypto from 'crypto';
import { config } from '../../config/index.js';

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 16;
const TAG_LENGTH = 16;

/**
 * Validate encryption key
 */
function validateKey() {
    if (!config.encryption || !config.encryption.key) {
        throw new Error('ENCRYPTION_KEY not configured. Please add it to your .env file.');
    }
}

/**
 * Encrypt text using AES-256-GCM
 * @param {string} text - Plain text to encrypt
 * @returns {{ encrypted: string, iv: string, tag: string }}
 */
export function encrypt(text) {
    try {
        validateKey();
        const key = Buffer.from(config.encryption.key, 'hex');
        const iv = crypto.randomBytes(IV_LENGTH);

        const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
        let encrypted = cipher.update(text, 'utf8', 'base64');
        encrypted += cipher.final('base64');

        const tag = cipher.getAuthTag();

        return {
            encrypted,
            iv: iv.toString('base64'),
            tag: tag.toString('base64'),
        };
    } catch (error) {
        console.error('Encryption error:', error.message);
        throw error;
    }
}

/**
 * Decrypt text using AES-256-GCM
 * @param {{ encrypted: string, iv: string, tag: string }} data
 * @returns {string} Decrypted plain text
 */
export function decrypt({ encrypted, iv, tag }) {
    try {
        validateKey();
        const key = Buffer.from(config.encryption.key, 'hex');
        const ivBuffer = Buffer.from(iv, 'base64');
        const tagBuffer = Buffer.from(tag, 'base64');

        const decipher = crypto.createDecipheriv(ALGORITHM, key, ivBuffer);
        decipher.setAuthTag(tagBuffer);

        let decrypted = decipher.update(encrypted, 'base64', 'utf8');
        decrypted += decipher.final('utf8');

        return decrypted;
    } catch (error) {
        console.error('Decryption error:', error.message);
        throw error;
    }
}

/**
 * Generate a random 32-byte encryption key
 * @returns {string} Hex-encoded key
 */
export function generateKey() {
    return crypto.randomBytes(32).toString('hex');
}
