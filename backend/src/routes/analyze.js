import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.js';
import { findUserDocument, updateDocumentStatus, updateDocumentResult, markDocumentFailed } from '../services/document/index.js';
import { analyzeDocument } from '../services/ai/index.js';
import { extractText } from '../services/extraction/index.js';
import { initiateRefund } from '../services/payment/index.js';
import { config } from '../config/index.js';

const router = Router();

// Start analysis (called after payment verification)
router.post('/:documentId', authMiddleware, async (req, res, next) => {
    try {
        const { documentId } = req.params;

        // Verify document belongs to user and is paid
        const document = await findUserDocument(documentId, req.user._id);
        if (!document) {
            return res.status(404).json({ error: 'Document not found' });
        }

        // Check payment status (allow pending if bypass is enabled)
        const validStatuses = config.payment.bypassPayment
            ? ['pending', 'paid']
            : ['paid'];

        if (!validStatuses.includes(document.status)) {
            return res.status(400).json({
                error: 'Document not ready for analysis',
                currentStatus: document.status,
                paymentRequired: !config.payment.bypassPayment,
            });
        }

        // Auto-upgrade to paid if bypassing
        if (config.payment.bypassPayment && document.status === 'pending') {
            await updateDocumentStatus(documentId, 'paid');
        }

        // Update status to processing
        await updateDocumentStatus(documentId, 'processing');

        // Process asynchronously (but respond immediately)
        res.json({
            status: 'processing',
            documentId,
            message: 'Analysis started. Poll /api/result/:id for updates.',
        });

        // Start analysis in background
        processDocument(document).catch(error => {
            console.error(`Analysis failed for ${documentId}:`, error);
        });
    } catch (error) {
        next(error);
    }
});

// Background processing function
async function processDocument(document) {
    try {
        // Extract text from stored file
        const { text } = await extractText(document.filePath, document.fileType);

        // Analyze with AI
        const result = await analyzeDocument(text, {
            language: document.language || 'en',
        });

        // Store result
        await updateDocumentResult(document._id, result);

        console.log(`✓ Analysis complete for document ${document._id}`);
    } catch (error) {
        console.error(`✗ Analysis failed for document ${document._id}:`, error);

        // Mark as failed
        await markDocumentFailed(document._id, error.message);

        // Attempt refund if payment was made
        if (document.paymentId) {
            try {
                await initiateRefund(document.paymentId);
                console.log(`Refund initiated for document ${document._id}`);
            } catch (refundError) {
                console.error(`Refund failed for document ${document._id}:`, refundError);
            }
        }
    }
}

export default router;
