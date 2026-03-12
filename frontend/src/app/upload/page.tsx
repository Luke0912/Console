'use client';

import { useState, useCallback, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import { FileText, Upload, X, FileCheck, Loader2, ArrowRight } from 'lucide-react';
import styles from './upload.module.css';

interface UploadResult {
    documentId: string;
    fileName: string;
    pageCount: number;
    estimatedCost: number;
    estimatedCostPaise: number;
    expiresAt: string;
}

export default function UploadPage() {
    const router = useRouter();
    const { isAuthenticated, isLoading: authLoading, user } = useAuth();

    const [file, setFile] = useState<File | null>(null);
    const [isDragging, setIsDragging] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    const [uploadResult, setUploadResult] = useState<UploadResult | null>(null);
    const [error, setError] = useState('');
    const [language, setLanguage] = useState('en');

    useEffect(() => {
        if (!authLoading && !isAuthenticated) {
            router.push('/login');
        }
    }, [authLoading, isAuthenticated, router]);

    const handleDragOver = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(true);
    }, []);

    const handleDragLeave = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(false);
    }, []);

    const handleDrop = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(false);

        const droppedFile = e.dataTransfer.files[0];
        if (droppedFile) {
            handleFile(droppedFile);
        }
    }, []);

    const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
        const selectedFile = e.target.files?.[0];
        if (selectedFile) {
            handleFile(selectedFile);
        }
    };

    const handleFile = (selectedFile: File) => {
        setError('');
        setUploadResult(null);

        // Validate file type
        const allowedTypes = [
            'application/pdf',
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            'application/msword',
            'text/plain',
        ];

        if (!allowedTypes.includes(selectedFile.type)) {
            setError('Invalid file type. Please upload a PDF, DOCX, or TXT file.');
            return;
        }

        // Validate size (10MB)
        if (selectedFile.size > 10 * 1024 * 1024) {
            setError('File too large. Maximum size is 10MB.');
            return;
        }

        setFile(selectedFile);
    };

    const uploadFile = async () => {
        if (!file) return;

        setIsUploading(true);
        setError('');

        try {
            const result = await api.uploadDocument(file);
            setUploadResult(result);
        } catch (err: any) {
            setError(err.message || 'Upload failed');
        } finally {
            setIsUploading(false);
        }
    };

    const proceedToPayment = () => {
        if (uploadResult) {
            router.push(`/payment?documentId=${uploadResult.documentId}&language=${language}`);
        }
    };

    const clearFile = () => {
        setFile(null);
        setUploadResult(null);
        setError('');
    };

    if (authLoading) {
        return (
            <div className={styles.loading}>
                <div className="loader"></div>
            </div>
        );
    }

    return (
        <div className={styles.page}>
            <nav className={styles.nav}>
                <Link href="/" className={styles.logo}>
                    <FileText size={28} />
                    <span>DocSimplify</span>
                </Link>
                <div className={styles.navLinks}>
                    <Link href="/history" className="btn btn-secondary">My Documents</Link>
                </div>
            </nav>

            <main className={styles.main}>
                <div className={styles.header}>
                    <h1>Upload Your Document</h1>
                    <p>Upload a PDF, DOCX, or TXT file to get started</p>
                </div>

                {error && <div className={styles.error}>{error}</div>}

                {!uploadResult ? (
                    <>
                        <div
                            className={`${styles.dropzone} ${isDragging ? styles.dragging : ''} ${file ? styles.hasFile : ''}`}
                            onDragOver={handleDragOver}
                            onDragLeave={handleDragLeave}
                            onDrop={handleDrop}
                        >
                            {file ? (
                                <div className={styles.selectedFile}>
                                    <FileCheck size={48} />
                                    <p className={styles.fileName}>{file.name}</p>
                                    <p className={styles.fileSize}>{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                                    <button className={styles.removeBtn} onClick={clearFile}>
                                        <X size={20} />
                                        Remove
                                    </button>
                                </div>
                            ) : (
                                <>
                                    <Upload size={48} />
                                    <p>Drag and drop your document here</p>
                                    <span>or</span>
                                    <label className="btn btn-secondary">
                                        Browse Files
                                        <input
                                            type="file"
                                            accept=".pdf,.docx,.doc,.txt"
                                            onChange={handleFileInput}
                                            hidden
                                        />
                                    </label>
                                    <p className={styles.hint}>PDF, DOCX, TXT up to 10MB</p>
                                </>
                            )}
                        </div>

                        {file && (
                            <button
                                className="btn btn-primary btn-lg"
                                onClick={uploadFile}
                                disabled={isUploading}
                                style={{ width: '100%', marginTop: '24px' }}
                            >
                                {isUploading ? (
                                    <><Loader2 size={20} className="animate-spin" /> Uploading...</>
                                ) : (
                                    <>Upload Document <ArrowRight size={20} /></>
                                )}
                            </button>
                        )}
                    </>
                ) : (
                    <div className={styles.uploadSuccess}>
                        <div className={styles.successIcon}>
                            <FileCheck size={48} />
                        </div>
                        <h2>Document Uploaded!</h2>

                        <div className={styles.docDetails}>
                            <div className={styles.detailRow}>
                                <span>File</span>
                                <strong>{uploadResult.fileName}</strong>
                            </div>
                            <div className={styles.detailRow}>
                                <span>Pages</span>
                                <strong>{uploadResult.pageCount}</strong>
                            </div>
                            <div className={styles.detailRow}>
                                <span>Price</span>
                                <strong className={styles.price}>₹{uploadResult.estimatedCost}</strong>
                            </div>
                        </div>

                        <div className={styles.languageSelect}>
                            <label>Output Language</label>
                            <div className={styles.languageOptions}>
                                <button
                                    className={`${styles.langBtn} ${language === 'en' ? styles.active : ''}`}
                                    onClick={() => setLanguage('en')}
                                >
                                    English
                                </button>
                                <button
                                    className={`${styles.langBtn} ${language === 'hi' ? styles.active : ''}`}
                                    onClick={() => setLanguage('hi')}
                                >
                                    English + Hindi
                                </button>
                            </div>
                        </div>

                        <button
                            className="btn btn-primary btn-lg"
                            onClick={proceedToPayment}
                            style={{ width: '100%' }}
                        >
                            Proceed to Payment <ArrowRight size={20} />
                        </button>

                        <button
                            className={styles.uploadAnother}
                            onClick={clearFile}
                        >
                            Upload a different document
                        </button>
                    </div>
                )}
            </main>
        </div>
    );
}
