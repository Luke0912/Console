'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import {
    FileText, Loader2, AlertTriangle, CheckCircle,
    Calendar, DollarSign, Clock, ArrowRight, Shield
} from 'lucide-react';
import styles from './result.module.css';

export default function ResultPage() {
    const router = useRouter();
    const params = useParams();
    const documentId = params.documentId as string;
    const { isAuthenticated, isLoading: authLoading } = useAuth();

    const [result, setResult] = useState<any>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        if (!authLoading && !isAuthenticated) {
            router.push('/login');
            return;
        }

        if (documentId) {
            pollResult();
        }
    }, [authLoading, isAuthenticated, documentId, router]);

    async function pollResult() {
        try {
            const data = await api.getResult(documentId);
            setResult(data);

            // If still processing, poll again
            if (data.status === 'processing' || data.status === 'paid') {
                setTimeout(pollResult, 3000);
            }
        } catch (err: any) {
            setError(err.message || 'Failed to load result');
        } finally {
            setIsLoading(false);
        }
    }

    function getSeverityClass(severity: string) {
        switch (severity) {
            case 'critical': return styles.critical;
            case 'warning': return styles.warning;
            default: return styles.info;
        }
    }

    function getImportanceClass(importance: string) {
        switch (importance) {
            case 'high': return styles.high;
            case 'medium': return styles.medium;
            default: return styles.low;
        }
    }

    if (authLoading || isLoading) {
        return (
            <div className={styles.loading}>
                <div className="loader"></div>
            </div>
        );
    }

    if (error) {
        return (
            <div className={styles.errorPage}>
                <AlertTriangle size={48} />
                <h2>Something went wrong</h2>
                <p>{error}</p>
                <Link href="/upload" className="btn btn-primary">
                    Try Again
                </Link>
            </div>
        );
    }

    if (result?.status === 'processing' || result?.status === 'paid') {
        return (
            <div className={styles.processing}>
                <div className="loader"></div>
                <h2>Analyzing Your Document</h2>
                <p>Our AI is reading and understanding your document...</p>
                <div className={styles.progressSteps}>
                    <div className={`${styles.step} ${styles.complete}`}>
                        <CheckCircle size={20} />
                        <span>Document uploaded</span>
                    </div>
                    <div className={`${styles.step} ${styles.complete}`}>
                        <CheckCircle size={20} />
                        <span>Payment verified</span>
                    </div>
                    <div className={`${styles.step} ${styles.active}`}>
                        <Loader2 size={20} className="animate-spin" />
                        <span>AI analysis in progress</span>
                    </div>
                </div>
            </div>
        );
    }

    if (result?.status === 'failed') {
        return (
            <div className={styles.errorPage}>
                <AlertTriangle size={48} />
                <h2>Analysis Failed</h2>
                <p>{result.error || 'We could not analyze this document'}</p>
                <p className={styles.refundNote}>A refund has been initiated to your account.</p>
                <Link href="/upload" className="btn btn-primary">
                    Try Another Document
                </Link>
            </div>
        );
    }

    const analysis = result?.result;

    return (
        <div className={styles.page}>
            <nav className={styles.nav}>
                <Link href="/" className={styles.logo}>
                    <FileText size={28} />
                    <span>DocSimplify</span>
                </Link>
                <div className={styles.navLinks}>
                    <Link href="/upload" className="btn btn-secondary">New Document</Link>
                    <Link href="/history" className="btn btn-primary">My Documents</Link>
                </div>
            </nav>

            <main className={styles.main}>
                <div className={styles.header}>
                    <div className={styles.docBadge}>
                        {analysis?.documentType || 'Document'}
                    </div>
                    <h1>{result?.fileName}</h1>
                    <p className={styles.date}>Analyzed on {new Date(result?.createdAt).toLocaleDateString()}</p>
                </div>

                {/* Summary */}
                <section className={styles.section}>
                    <h2>Summary</h2>
                    <div className={styles.summaryCard}>
                        <p>{analysis?.summary}</p>
                    </div>
                </section>

                {/* Risks */}
                {analysis?.risks?.length > 0 && (
                    <section className={styles.section}>
                        <h2>
                            <Shield size={20} />
                            Risks & Warnings
                        </h2>
                        <div className={styles.risksGrid}>
                            {analysis.risks.map((risk: any, i: number) => (
                                <div key={i} className={`${styles.riskCard} ${getSeverityClass(risk.severity)}`}>
                                    <div className={styles.riskHeader}>
                                        <AlertTriangle size={18} />
                                        <span className={styles.riskTitle}>{risk.title}</span>
                                        <span className={styles.riskBadge}>{risk.severity}</span>
                                    </div>
                                    <p>{risk.description}</p>
                                </div>
                            ))}
                        </div>
                    </section>
                )}

                {/* Key Points */}
                {analysis?.keyPoints?.length > 0 && (
                    <section className={styles.section}>
                        <h2>Key Points</h2>
                        <div className={styles.keyPointsGrid}>
                            {analysis.keyPoints.map((point: any, i: number) => (
                                <div key={i} className={styles.keyPointCard}>
                                    <div className={styles.keyPointHeader}>
                                        <span className={styles.keyPointTitle}>{point.title}</span>
                                        <span className={`${styles.importanceBadge} ${getImportanceClass(point.importance)}`}>
                                            {point.importance}
                                        </span>
                                    </div>
                                    <p>{point.explanation}</p>
                                </div>
                            ))}
                        </div>
                    </section>
                )}

                {/* Important Dates & Numbers */}
                <div className={styles.twoColumns}>
                    {analysis?.importantDates?.length > 0 && (
                        <section className={styles.section}>
                            <h2>
                                <Calendar size={20} />
                                Important Dates
                            </h2>
                            <div className={styles.listCard}>
                                {analysis.importantDates.map((item: any, i: number) => (
                                    <div key={i} className={styles.listItem}>
                                        <strong>{item.date}</strong>
                                        <span>{item.context}</span>
                                    </div>
                                ))}
                            </div>
                        </section>
                    )}

                    {analysis?.importantNumbers?.length > 0 && (
                        <section className={styles.section}>
                            <h2>
                                <DollarSign size={20} />
                                Key Numbers
                            </h2>
                            <div className={styles.listCard}>
                                {analysis.importantNumbers.map((item: any, i: number) => (
                                    <div key={i} className={styles.listItem}>
                                        <strong>{item.value}</strong>
                                        <span>{item.context}</span>
                                    </div>
                                ))}
                            </div>
                        </section>
                    )}
                </div>

                {/* Simplified Explanation */}
                <section className={styles.section}>
                    <h2>Plain Language Explanation</h2>
                    <div className={styles.explanationCard}>
                        <p>{analysis?.simplifiedExplanation}</p>
                    </div>
                </section>

                {/* Hindi Translation */}
                {analysis?.hindiTranslation && (
                    <section className={styles.section}>
                        <h2>हिंदी में सारांश</h2>
                        <div className={styles.explanationCard}>
                            <p><strong>सारांश:</strong> {analysis.hindiTranslation.summary}</p>
                            <p className={styles.hindiExplain}>{analysis.hindiTranslation.simplifiedExplanation}</p>
                        </div>
                    </section>
                )}
            </main>
        </div>
    );
}
