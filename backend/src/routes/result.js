import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.js';
import { findUserDocument } from '../services/document/index.js';

const router = Router();

// Get analysis result
router.get('/:documentId', authMiddleware, async (req, res, next) => {
    try {
        const { documentId } = req.params;

        // Verify document belongs to user
        const document = await findUserDocument(documentId, req.user._id);
        if (!document) {
            return res.status(404).json({ error: 'Document not found' });
        }

        const response = {
            documentId: document._id.toString(),
            fileName: document.fileName,
            status: document.status,
            language: document.language,
            createdAt: document.createdAt,
            expiresAt: document.expiresAt,
        };

        switch (document.status) {
            case 'pending':
                response.message = 'Payment required';
                break;

            case 'paid':
                response.message = 'Ready for analysis';
                break;

            case 'processing':
                response.message = 'Analysis in progress';
                response.progress = 50; // Simplified progress indicator
                break;

            case 'complete':
                response.result = document.result;
                break;

            case 'failed':
                response.error = document.result?.error || 'Analysis failed';
                response.refundInitiated = true;
                break;
        }

        res.json(response);
    } catch (error) {
        next(error);
    }
});

export default router;
