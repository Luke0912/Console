import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import '@/styles/globals.css';
import { AuthProvider } from '@/context/AuthContext';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
    title: 'Document Simplifier - Understand Any Document in Minutes',
    description: 'Upload your legal, financial, or any complex document and get a clear, simple explanation with risk highlights and key points.',
    keywords: 'document simplifier, legal document explanation, contract analysis, document translator',
};

export default function RootLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <html lang="en">
            <body className={inter.className}>
                <AuthProvider>
                    {children}
                </AuthProvider>
            </body>
        </html>
    );
}
