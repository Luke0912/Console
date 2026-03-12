import fs from 'fs/promises';
import path from 'path';
import pdfParse from 'pdf-parse';
import mammoth from 'mammoth';

/**
 * Extract text from various document formats
 * @param {string} filePath - Path to the file
 * @param {string} mimeType - MIME type of the file
 * @returns {Promise<{text: string, pageCount: number}>}
 */
export async function extractText(filePath, mimeType) {
    const buffer = await fs.readFile(filePath);

    switch (mimeType) {
        case 'application/pdf':
            return extractFromPdf(buffer);

        case 'application/vnd.openxmlformats-officedocument.wordprocessingml.document':
        case 'application/msword':
            return extractFromDocx(buffer);

        case 'text/plain':
            return extractFromText(buffer);

        default:
            throw new Error(`Unsupported file type: ${mimeType}`);
    }
}

async function extractFromPdf(buffer) {
    const data = await pdfParse(buffer);
    return {
        text: data.text,
        pageCount: data.numpages,
    };
}

async function extractFromDocx(buffer) {
    const result = await mammoth.extractRawText({ buffer });
    // Estimate pages (roughly 500 words per page)
    const wordCount = result.value.split(/\s+/).length;
    const pageCount = Math.max(1, Math.ceil(wordCount / 500));

    return {
        text: result.value,
        pageCount,
    };
}

async function extractFromText(buffer) {
    const text = buffer.toString('utf-8');
    const wordCount = text.split(/\s+/).length;
    const pageCount = Math.max(1, Math.ceil(wordCount / 500));

    return {
        text,
        pageCount,
    };
}

/**
 * Validate file type and size
 */
export function validateFile(file, maxSizeMB = 10) {
    const allowedTypes = [
        'application/pdf',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/msword',
        'text/plain',
    ];

    if (!allowedTypes.includes(file.mimetype)) {
        throw new Error('Invalid file type. Allowed: PDF, DOCX, TXT');
    }

    const maxBytes = maxSizeMB * 1024 * 1024;
    if (file.size > maxBytes) {
        throw new Error(`File too large. Maximum: ${maxSizeMB}MB`);
    }

    return true;
}
