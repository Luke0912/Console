'use client';

import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { FileText, Shield, Zap, Globe, ArrowRight, Check } from 'lucide-react';
import styles from './page.module.css';

export default function HomePage() {
    const { isAuthenticated, isLoading } = useAuth();

    return (
        <div className={styles.page}>
            {/* Navigation */}
            <nav className={styles.nav}>
                <div className={styles.navContainer}>
                    <Link href="/" className={styles.logo}>
                        <FileText size={28} />
                        <span>DocSimplify</span>
                    </Link>
                    <div className={styles.navLinks}>
                        {isLoading ? null : isAuthenticated ? (
                            <>
                                <Link href="/upload" className="btn btn-secondary">Upload Document</Link>
                                <Link href="/history" className="btn btn-primary">My Documents</Link>
                            </>
                        ) : (
                            <>
                                <Link href="/login" className="btn btn-secondary">Log In</Link>
                                <Link href="/login?register=true" className="btn btn-primary">Get Started</Link>
                            </>
                        )}
                    </div>
                </div>
            </nav>

            {/* Hero Section */}
            <section className={styles.hero}>
                <div className={styles.heroContent}>
                    <div className={styles.badge}>
                        <Zap size={16} />
                        AI-Powered Document Analysis
                    </div>
                    <h1>
                        Understand Any Document
                        <span className="text-gradient"> in Minutes</span>
                    </h1>
                    <p className={styles.heroSubtitle}>
                        Upload your legal contracts, financial documents, or any complex paperwork.
                        Get a clear, simple explanation with risk highlights, key points, and even Hindi translations.
                    </p>
                    <div className={styles.heroCta}>
                        <Link href={isAuthenticated ? '/upload' : '/login'} className="btn btn-primary btn-lg">
                            Analyze Your Document
                            <ArrowRight size={20} />
                        </Link>
                        <span className={styles.heroPrice}>Starting at ₹29 per document</span>
                    </div>
                </div>
                <div className={styles.heroVisual}>
                    <div className={styles.mockDocument}>
                        <div className={styles.docHeader}></div>
                        <div className={styles.docLine}></div>
                        <div className={styles.docLine}></div>
                        <div className={styles.docLine} style={{ width: '60%' }}></div>
                        <div className={styles.docHighlight}>
                            <Shield size={16} />
                            Risk Identified
                        </div>
                        <div className={styles.docLine}></div>
                        <div className={styles.docLine}></div>
                    </div>
                </div>
            </section>

            {/* Features */}
            <section className={styles.features}>
                <h2>How It Works</h2>
                <div className={styles.featuresGrid}>
                    <div className={`card card-hover ${styles.featureCard}`}>
                        <div className={styles.featureIcon}>
                            <FileText size={32} />
                        </div>
                        <h3>1. Upload</h3>
                        <p>Upload your PDF, DOCX, or text document. We support legal contracts, agreements, policies, and more.</p>
                    </div>
                    <div className={`card card-hover ${styles.featureCard}`}>
                        <div className={styles.featureIcon}>
                            <Zap size={32} />
                        </div>
                        <h3>2. Analyze</h3>
                        <p>Our AI reads and understands your document, extracting key information, dates, amounts, and potential risks.</p>
                    </div>
                    <div className={`card card-hover ${styles.featureCard}`}>
                        <div className={styles.featureIcon}>
                            <Check size={32} />
                        </div>
                        <h3>3. Understand</h3>
                        <p>Get a clear summary, highlighted risks, and a plain-language explanation anyone can understand.</p>
                    </div>
                </div>
            </section>

            {/* Benefits */}
            <section className={styles.benefits}>
                <div className={styles.benefitsContent}>
                    <h2>Why Choose DocSimplify?</h2>
                    <ul className={styles.benefitsList}>
                        <li>
                            <Check size={20} />
                            <span><strong>No Legal Expertise Required</strong> - We translate complex jargon into simple language</span>
                        </li>
                        <li>
                            <Check size={20} />
                            <span><strong>Risk Highlights</strong> - Know what to watch out for before you sign</span>
                        </li>
                        <li>
                            <Check size={20} />
                            <span><strong>Hindi Translation</strong> - Get explanations in Hindi too</span>
                        </li>
                        <li>
                            <Check size={20} />
                            <span><strong>Pay Per Document</strong> - No subscriptions, pay only for what you use</span>
                        </li>
                        <li>
                            <Check size={20} />
                            <span><strong>Privacy First</strong> - Documents auto-delete after 72 hours</span>
                        </li>
                    </ul>
                </div>
                <div className={styles.benefitsVisual}>
                    <div className={styles.pricingCard}>
                        <div className={styles.pricingBadge}>Simple Pricing</div>
                        <div className={styles.pricingAmount}>
                            <span className={styles.currency}>₹</span>
                            <span className={styles.price}>29</span>
                        </div>
                        <p>Starting price per document</p>
                        <ul className={styles.pricingFeatures}>
                            <li><Check size={16} /> Up to 5 pages</li>
                            <li><Check size={16} /> Full analysis & summary</li>
                            <li><Check size={16} /> Risk identification</li>
                            <li><Check size={16} /> Key dates & numbers</li>
                            <li><Check size={16} /> Hindi translation (optional)</li>
                        </ul>
                        <Link href={isAuthenticated ? '/upload' : '/login'} className="btn btn-primary" style={{ width: '100%' }}>
                            Get Started
                        </Link>
                    </div>
                </div>
            </section>

            {/* Footer */}
            <footer className={styles.footer}>
                <div className={styles.footerContent}>
                    <div className={styles.footerBrand}>
                        <FileText size={24} />
                        <span>DocSimplify</span>
                    </div>
                    <p>Simplify complex documents with AI-powered analysis.</p>
                    <div className={styles.footerLinks}>
                        <a href="#">Privacy Policy</a>
                        <a href="#">Terms of Service</a>
                        <a href="#">Contact</a>
                    </div>
                </div>
            </footer>
        </div>
    );
}
