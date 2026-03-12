import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.js';
import { findUserDocument, updateDocumentPayment } from '../services/document/index.js';
import { createOrder, verifyPaymentSignature } from '../services/payment/index.js';
import { estimateCost } from '../services/ai/index.js';
import { config } from '../config/index.js';

const router = Router();

// Create payment order
router.post('/create', authMiddleware, async (req, res, next) => {
    try {
        const { documentId, language = 'en' } = req.body;

        if (!documentId) {
            return res.status(400).json({ error: 'Document ID required' });
        }

        // Verify document belongs to user
        const document = await findUserDocument(documentId, req.user._id);
        if (!document) {
            return res.status(404).json({ error: 'Document not found' });
        }

        if (document.status !== 'pending') {
            return res.status(400).json({ error: 'Document already processed or in progress' });
        }

        // Calculate amount
        const amount = estimateCost(document.pageCount);

        // Create Razorpay order
        const order = await createOrder({
            amount,
            receipt: `doc_${documentId}`,
            notes: {
                documentId,
                userId: req.user._id.toString(),
                language,
            },
        });

        res.json({
            orderId: order.id,
            amount: order.amount,
            currency: order.currency,
            documentId,
            keyId: config.razorpay.keyId,
        });
    } catch (error) {
        next(error);
    }
});

// Verify payment
router.post('/verify', authMiddleware, async (req, res, next) => {
    try {
        const { documentId, orderId, paymentId, signature, language = 'en' } = req.body;

        if (!documentId || !orderId || !paymentId || !signature) {
            return res.status(400).json({ error: 'Missing payment details' });
        }

        // Verify document belongs to user
        const document = await findUserDocument(documentId, req.user._id);
        if (!document) {
            return res.status(404).json({ error: 'Document not found' });
        }

        // Verify signature
        const isValid = verifyPaymentSignature({ orderId, paymentId, signature });
        if (!isValid) {
            return res.status(400).json({ error: 'Invalid payment signature' });
        }

        // Update document with payment info
        const amount = estimateCost(document.pageCount);
        await updateDocumentPayment(documentId, {
            orderId,
            paymentId,
            amount,
            language,
        });

        res.json({
            success: true,
            documentId,
            message: 'Payment verified. Analysis will begin shortly.',
        });
    } catch (error) {
        next(error);
    }
});

export default router;
