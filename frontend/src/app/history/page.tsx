'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import { FileText, Upload, Clock, CheckCircle, XCircle, Loader2, ArrowRight, LogOut } from 'lucide-react';
import styles from './history.module.css';

interface Document {
    id: string;
    fileName: string;
    fileType: string;
    status: string;
    documentType: string | null;
    summary: string | null;
    language: string;
    createdAt: string;
}

export default function HistoryPage() {
    const router = useRouter();
    const { isAuthenticated, isLoading: authLoading, user, logout } = useAuth();

    const [documents, setDocuments] = useState<Document[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        if (!authLoading && !isAuthenticated) {
            router.push('/login');
            return;
        }

        if (isAuthenticated) {
            loadHistory();
        }
    }, [authLoading, isAuthenticated, router]);

    async function loadHistory() {
        try {
            const data = await api.getHistory();
            setDocuments(data.documents);
        } catch (err: any) {
            setError(err.message || 'Failed to load history');
        } finally {
            setIsLoading(false);
        }
    }

    async function handleLogout() {
        await logout();
        router.push('/');
    }

    function getStatusIcon(status: string) {
        switch (status) {
            case 'complete':
                return <CheckCircle size={18} className={styles.iconSuccess} />;
            case 'processing':
            case 'paid':
                return <Loader2 size={18} className={`${styles.iconProcessing} animate-spin`} />;
            case 'failed':
                return <XCircle size={18} className={styles.iconFailed} />;
            default:
                return <Clock size={18} className={styles.iconPending} />;
        }
    }

    function getStatusLabel(status: string) {
        switch (status) {
            case 'complete': return 'Complete';
            case 'processing': return 'Processing';
            case 'paid': return 'Analyzing';
            case 'failed': return 'Failed';
            default: return 'Pending';
        }
    }

    if (authLoading || isLoading) {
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
                <div className={styles.navRight}>
                    <span className={styles.email}>{user?.email}</span>
                    <Link href="/upload" className="btn btn-primary">
                        <Upload size={18} />
                        New Document
                    </Link>
                    <button className={styles.logoutBtn} onClick={handleLogout}>
                        <LogOut size={18} />
                    </button>
                </div>
            </nav>

            <main className={styles.main}>
                <div className={styles.header}>
                    <h1>My Documents</h1>
                    <p>View your document analysis history</p>
                </div>

                {error && <div className={styles.error}>{error}</div>}

                {documents.length === 0 ? (
                    <div className={styles.empty}>
                        <FileText size={64} />
                        <h2>No Documents Yet</h2>
                        <p>Upload your first document to get started</p>
                        <Link href="/upload" className="btn btn-primary btn-lg">
                            <Upload size={20} />
                            Upload Document
                        </Link>
                    </div>
                ) : (
                    <div className={styles.docGrid}>
                        {documents.map((doc) => (
                            <Link
                                key={doc.id}
                                href={doc.status === 'complete' ? `/result/${doc.id}` : '#'}
                                className={`${styles.docCard} ${doc.status !== 'complete' ? styles.disabled : ''}`}
                            >
                                <div className={styles.docHeader}>
                                    <div className={styles.docIcon}>
                                        <FileText size={24} />
                                    </div>
                                    <div className={styles.docStatus}>
                                        {getStatusIcon(doc.status)}
                                        <span>{getStatusLabel(doc.status)}</span>
                                    </div>
                                </div>
                                <h3 className={styles.docName}>{doc.fileName}</h3>
                                {doc.summary && (
                                    <p className={styles.docSummary}>{doc.summary.slice(0, 120)}...</p>
                                )}
                                <div className={styles.docMeta}>
                                    {doc.documentType && (
                                        <span className={styles.docType}>{doc.documentType}</span>
                                    )}
                                    <span className={styles.docDate}>
                                        {new Date(doc.createdAt).toLocaleDateString()}
                                    </span>
                                </div>
                                {doc.status === 'complete' && (
                                    <div className={styles.viewLink}>
                                        View Analysis <ArrowRight size={16} />
                                    </div>
                                )}
                            </Link>
                        ))}
                    </div>
                )}
            </main>
        </div>
    );
}
