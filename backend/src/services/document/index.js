import { Document } from '../../models/index.js';
import { config } from '../../config/index.js';

/**
 * Create a new document record
 */
export async function createDocument({ userId, fileName, filePath, fileType, fileSize, pageCount }) {
  const expiresAt = new Date(Date.now() + config.storage.fileExpiryHours * 60 * 60 * 1000);

  const document = new Document({
    userId,
    fileName,
    filePath,
    fileType,
    fileSize,
    pageCount,
    expiresAt,
  });

  await document.save();
  return document;
}

/**
 * Find document by ID
 */
export async function findDocumentById(id) {
  return Document.findById(id);
}

/**
 * Find document by ID and user ID (for authorization)
 */
export async function findUserDocument(id, userId) {
  return Document.findOne({ _id: id, userId });
}

/**
 * Get user's document history
 */
export async function getUserDocuments(userId, limit = 50) {
  const documents = await Document.find({ userId })
    .sort({ createdAt: -1 })
    .limit(limit)
    .select('fileName fileType status language createdAt result');

  return documents.map(doc => ({
    id: doc._id.toString(),
    fileName: doc.fileName,
    fileType: doc.fileType,
    status: doc.status,
    language: doc.language,
    createdAt: doc.createdAt,
    documentType: doc.result?.documentType || null,
    summary: doc.result?.summary || null,
  }));
}

/**
 * Update document status
 */
export async function updateDocumentStatus(id, status) {
  await Document.findByIdAndUpdate(id, { status });
}

/**
 * Update document with payment info
 */
export async function updateDocumentPayment(id, { orderId, paymentId, amount, language }) {
  await Document.findByIdAndUpdate(id, {
    orderId,
    paymentId,
    amount,
    language,
    status: 'paid',
  });
}

/**
 * Update document with analysis result
 */
export async function updateDocumentResult(id, result) {
  await Document.findByIdAndUpdate(id, {
    result,
    status: 'complete',
  });
}

/**
 * Mark document as failed
 */
export async function markDocumentFailed(id, error) {
  await Document.findByIdAndUpdate(id, {
    status: 'failed',
    result: { error },
  });
}

/**
 * Delete expired documents (for cleanup job)
 */
export async function deleteExpiredDocuments() {
  const expired = await Document.find({
    expiresAt: { $lt: new Date() },
  }).select('_id filePath');

  if (expired.length > 0) {
    await Document.deleteMany({
      expiresAt: { $lt: new Date() },
    });
  }

  return expired.map(doc => ({
    id: doc._id.toString(),
    filePath: doc.filePath,
  }));
}

/**
 * Get user's documents segregated by status
 */
export async function getUserDocumentsSegregated(userId, limit = 100) {
  const documents = await Document.find({ userId })
    .sort({ createdAt: -1 })
    .limit(limit)
    .select('fileName fileType status language createdAt result viewedAt');

  const segregated = {
    analyzed: [],
    pending: [],
  };

  documents.forEach(doc => {
    const docData = {
      id: doc._id.toString(),
      fileName: doc.fileName,
      fileType: doc.fileType,
      status: doc.status,
      language: doc.language,
      createdAt: doc.createdAt,
      viewedAt: doc.viewedAt,
      documentType: doc.result?.documentType || null,
      summary: doc.result?.summary || null,
    };

    if (doc.status === 'complete') {
      segregated.analyzed.push(docData);
    } else {
      segregated.pending.push(docData);
    }
  });

  return segregated;
}

/**
 * Store encrypted document content
 */
export async function storeDocumentContent(id, { encryptedContent, contentIv, contentTag }) {
  await Document.findByIdAndUpdate(id, {
    encryptedContent,
    contentIv,
    contentTag,
  });
}

/**
 * Get document content (encrypted)
 */
export async function getDocumentContentEncrypted(id) {
  const doc = await Document.findById(id).select('encryptedContent contentIv contentTag');
  if (!doc || !doc.encryptedContent) {
    return null;
  }
  return {
    encrypted: doc.encryptedContent,
    iv: doc.contentIv,
    tag: doc.contentTag,
  };
}

/**
 * Mark document as viewed
 */
export async function markDocumentViewed(id) {
  const doc = await Document.findById(id);
  if (doc && !doc.viewedAt) {
    doc.viewedAt = new Date();
    await doc.save();
  }
}
