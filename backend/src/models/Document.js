import mongoose from 'mongoose';

const documentSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    fileName: {
        type: String,
        required: true,
    },
    filePath: {
        type: String,
        required: true,
    },
    fileType: {
        type: String,
        required: true,
    },
    fileSize: {
        type: Number,
    },
    pageCount: {
        type: Number,
    },
    status: {
        type: String,
        enum: ['pending', 'paid', 'processing', 'complete', 'failed'],
        default: 'pending',
    },
    language: {
        type: String,
        default: 'en',
    },
    result: {
        type: mongoose.Schema.Types.Mixed, // Store JSON result
        default: null,
    },
    amount: {
        type: Number, // In paise
    },
    paymentId: {
        type: String,
    },
    orderId: {
        type: String,
    },
    // Encrypted document content storage
    encryptedContent: {
        type: String, // Base64 encoded encrypted content
    },
    contentIv: {
        type: String, // Base64 encoded IV
    },
    contentTag: {
        type: String, // Base64 encoded auth tag
    },
    viewedAt: {
        type: Date, // Timestamp of first view
        default: null,
    },
    expiresAt: {
        type: Date,
    },
}, {
    timestamps: true,
});

// Indexes for common queries
documentSchema.index({ userId: 1, createdAt: -1 });
documentSchema.index({ status: 1 });
documentSchema.index({ expiresAt: 1 });

const Document = mongoose.model('Document', documentSchema);

export default Document;
