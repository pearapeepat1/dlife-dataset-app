import type { Metadata } from 'next';
import { Inter, Prompt } from 'next/font/google';
import './globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });
const prompt = Prompt({
    weight: ['300', '400', '500', '700'],
    subsets: ['thai', 'latin'],
    variable: '--font-prompt'
});

export const metadata: Metadata = {
    title: 'Dlife - โครงการเก็บข้อมูลภาษามือไทย',
    description: 'แพลตฟอร์มรวบรวมข้อมูลภาษามือเพื่อ AI',
};

export default function RootLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <html lang="th">
            <body className={`${inter.variable} ${prompt.variable} font-sans antialiased bg-gradient-to-br from-blue-50 via-white to-indigo-50 text-gray-900`}>{children}</body>
        </html>
    );
}
