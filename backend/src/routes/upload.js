import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { mkdirSync, existsSync } from 'fs';
import { authMiddleware } from '../middleware/auth.js';
import { extractText, validateFile } from '../services/extraction/index.js';
import { createDocument, storeDocumentContent } from '../services/document/index.js';
import { estimateCost } from '../services/ai/index.js';
import { config } from '../config/index.js';
import { encrypt } from '../services/encryption/index.js';

const router = Router();

// Ensure upload directory exists
if (!existsSync(config.storage.uploadDir)) {
    mkdirSync(config.storage.uploadDir, { recursive: true });
}

// Configure multer
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, config.storage.uploadDir);
    },
    filename: (req, file, cb) => {
        const uniqueName = `${uuidv4()}${path.extname(file.originalname)}`;
        cb(null, uniqueName);
    },
});

const upload = multer({
    storage,
    limits: {
        fileSize: config.storage.maxFileSizeMB * 1024 * 1024,
    },
    fileFilter: (req, file, cb) => {
        const allowedTypes = [
            'application/pdf',
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            'application/msword',
            'text/plain',
        ];

        if (allowedTypes.includes(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error('Invalid file type. Allowed: PDF, DOCX, TXT'));
        }
    },
});

// Upload document
router.post('/', authMiddleware, upload.single('file'), async (req, res, next) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'No file uploaded' });
        }

        // Extract text and get page count
        const { text, pageCount } = await extractText(req.file.path, req.file.mimetype);

        if (!text || text.trim().length < 50) {
            return res.status(400).json({ error: 'Document appears to be empty or unreadable' });
        }

        // Create document record
        const document = await createDocument({
            userId: req.user._id,
            fileName: req.file.originalname,
            filePath: req.file.path,
            fileType: req.file.mimetype,
            fileSize: req.file.size,
            pageCount,
        });

        // Encrypt and store document content
        const encryptedData = encrypt(text);
        await storeDocumentContent(document._id, {
            encryptedContent: encryptedData.encrypted,
            contentIv: encryptedData.iv,
            contentTag: encryptedData.tag,
        });

        // Auto-mark as paid if payment bypass is enabled
        if (config.payment.bypassPayment) {
            document.status = 'paid';
            await document.save();
        }

        // Calculate estimated cost
        const estimatedCost = estimateCost(pageCount);

        res.status(201).json({
            documentId: document._id.toString(),
            fileName: document.fileName,
            pageCount,
            status: document.status,
            estimatedCost: estimatedCost / 100, // Convert paise to rupees
            estimatedCostPaise: estimatedCost,
            expiresAt: document.expiresAt,
            paymentBypass: config.payment.bypassPayment,
        });
    } catch (error) {
        next(error);
    }
});

export default router;
