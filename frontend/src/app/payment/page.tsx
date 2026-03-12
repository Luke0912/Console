'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import { FileText, CreditCard, Shield, Loader2, CheckCircle } from 'lucide-react';
import styles from './payment.module.css';

declare global {
    interface Window {
        Razorpay: any;
    }
}

function PaymentContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const { isAuthenticated, isLoading: authLoading, user } = useAuth();

    const documentId = searchParams.get('documentId');
    const language = searchParams.get('language') || 'en';

    const [isLoading, setIsLoading] = useState(false);
    const [isPaying, setIsPaying] = useState(false);
    const [error, setError] = useState('');
    const [orderData, setOrderData] = useState<any>(null);

    useEffect(() => {
        if (!authLoading && !isAuthenticated) {
            router.push('/login');
            return;
        }

        if (!documentId) {
            router.push('/upload');
            return;
        }

        // Load Razorpay script
        const script = document.createElement('script');
        script.src = 'https://checkout.razorpay.com/v1/checkout.js';
        script.async = true;
        document.body.appendChild(script);

        // Create order
        createOrder();

        return () => {
            document.body.removeChild(script);
        };
    }, [authLoading, isAuthenticated, documentId, router]);

    async function createOrder() {
        setIsLoading(true);
        try {
            const data = await api.createPaymentOrder(documentId!, language);
            setOrderData(data);
        } catch (err: any) {
            setError(err.message || 'Failed to create order');
        } finally {
            setIsLoading(false);
        }
    }

    async function handlePayment() {
        if (!orderData || !window.Razorpay) return;

        setIsPaying(true);
        setError('');

        const options = {
            key: orderData.keyId,
            amount: orderData.amount,
            currency: orderData.currency,
            name: 'DocSimplify',
            description: 'Document Analysis',
            order_id: orderData.orderId,
            handler: async function (response: any) {
                try {
                    // Verify payment
                    await api.verifyPayment({
                        documentId: documentId!,
                        orderId: response.razorpay_order_id,
                        paymentId: response.razorpay_payment_id,
                        signature: response.razorpay_signature,
                        language,
                    });

                    // Start analysis
                    await api.startAnalysis(documentId!);

                    // Redirect to result page
                    router.push(`/result/${documentId}`);
                } catch (err: any) {
                    setError(err.message || 'Payment verification failed');
                    setIsPaying(false);
                }
            },
            prefill: {
                email: user?.email,
            },
            theme: {
                color: '#6366f1',
            },
            modal: {
                ondismiss: function () {
                    setIsPaying(false);
                },
            },
        };

        const razorpay = new window.Razorpay(options);
        razorpay.open();
    }

    if (authLoading || isLoading) {
        return (
            <div className={styles.loading}>
                <div className="loader"></div>
                <p>Preparing payment...</p>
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
            </nav>

            <main className={styles.main}>
                <div className={styles.card}>
                    <div className={styles.header}>
                        <CreditCard size={48} />
                        <h1>Complete Payment</h1>
                        <p>Secure payment powered by Razorpay</p>
                    </div>

                    {error && <div className={styles.error}>{error}</div>}

                    {orderData && (
                        <>
                            <div className={styles.orderSummary}>
                                <div className={styles.summaryRow}>
                                    <span>Document Analysis</span>
                                    <span>₹{(orderData.amount / 100).toFixed(0)}</span>
                                </div>
                                <div className={styles.summaryRow}>
                                    <span>Language</span>
                                    <span>{language === 'hi' ? 'English + Hindi' : 'English'}</span>
                                </div>
                                <div className={`${styles.summaryRow} ${styles.total}`}>
                                    <span>Total</span>
                                    <strong>₹{(orderData.amount / 100).toFixed(0)}</strong>
                                </div>
                            </div>

                            <button
                                className="btn btn-primary btn-lg"
                                onClick={handlePayment}
                                disabled={isPaying}
                                style={{ width: '100%' }}
                            >
                                {isPaying ? (
                                    <><Loader2 size={20} className="animate-spin" /> Processing...</>
                                ) : (
                                    <>Pay ₹{(orderData.amount / 100).toFixed(0)}</>
                                )}
                            </button>

                            <div className={styles.security}>
                                <Shield size={16} />
                                <span>256-bit SSL encrypted payment</span>
                            </div>

                            <div className={styles.features}>
                                <div className={styles.feature}>
                                    <CheckCircle size={16} />
                                    <span>Full document analysis</span>
                                </div>
                                <div className={styles.feature}>
                                    <CheckCircle size={16} />
                                    <span>Risk identification</span>
                                </div>
                                <div className={styles.feature}>
                                    <CheckCircle size={16} />
                                    <span>Plain language explanation</span>
                                </div>
                            </div>
                        </>
                    )}

                    <Link href="/upload" className={styles.backLink}>
                        ← Back to upload
                    </Link>
                </div>
            </main>
        </div>
    );
}

export default function PaymentPage() {
    return (
        <Suspense fallback={<div className={styles.loading}><div className="loader"></div></div>}>
            <PaymentContent />
        </Suspense>
    );
}
