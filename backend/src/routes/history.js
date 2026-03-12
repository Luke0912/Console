import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.js';
import { getUserDocuments, getUserDocumentsSegregated, findUserDocument, getDocumentContentEncrypted, markDocumentViewed } from '../services/document/index.js';
import { decrypt } from '../services/encryption/index.js';

const router = Router();

// Get user's document history
router.get('/', authMiddleware, async (req, res, next) => {
    try {
        const limit = Math.min(parseInt(req.query.limit) || 50, 100);
        const documents = await getUserDocuments(req.user._id, limit);

        res.json({
            documents,
            total: documents.length,
        });
    } catch (error) {
        next(error);
    }
});

// Get segregated document history (analyzed vs pending)
router.get('/segregated', authMiddleware, async (req, res, next) => {
    try {
        const limit = Math.min(parseInt(req.query.limit) || 100, 200);
        const segregated = await getUserDocumentsSegregated(req.user._id, limit);

        res.json({
            analyzed: segregated.analyzed,
            pending: segregated.pending,
            totalAnalyzed: segregated.analyzed.length,
            totalPending: segregated.pending.length,
        });
    } catch (error) {
        next(error);
    }
});

// View document content
router.get('/:documentId/content', authMiddleware, async (req, res, next) => {
    try {
        const { documentId } = req.params;

        // Verify document belongs to user
        const document = await findUserDocument(documentId, req.user._id);
        if (!document) {
            return res.status(404).json({ error: 'Document not found' });
        }

        // Get encrypted content
        const encryptedData = await getDocumentContentEncrypted(documentId);
        if (!encryptedData) {
            return res.status(404).json({
                error: 'Document content not available',
                message: 'This document was uploaded before content storage was enabled'
            });
        }

        // Decrypt content
        const content = decrypt(encryptedData);

        // Mark as viewed
        await markDocumentViewed(documentId);

        res.json({
            documentId,
            fileName: document.fileName,
            content,
            status: document.status,
            result: document.result,
        });
    } catch (error) {
        next(error);
    }
});

export default router;
