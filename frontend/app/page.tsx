"use client";

import { useState } from 'react';
import LoginPage from '@/components/auth/LoginPage';
import CategoryList from '@/components/dashboard/CategoryList';
import WordList from '@/components/dashboard/WordList';
import SmartRecorder from '@/components/SmartRecorder';
import AdminDashboard from '@/components/admin/AdminDashboard';

type AppView = 'login' | 'categories' | 'words' | 'recorder' | 'admin';

interface User {
    id: number;
    name: string;
    phone_number: string;
    role?: string;
}

interface Category {
    id: number;
    name: string;
    title_th: string;
    icon: string;
    total_words: number;
    completed_count: number;
}

interface Word {
    id: number;
    word_text: string;
    word_th: string;
    example_video_url?: string;
    is_completed: number;
    submission_status?: string;
    feedback?: string;
}

export default function Home() {
    const [currentView, setCurrentView] = useState<AppView>('login');
    const [user, setUser] = useState<User | null>(null);
    const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);
    const [selectedWord, setSelectedWord] = useState<Word | null>(null);

    const handleLogin = (userData: User) => {
        setUser(userData);
        // Check if admin
        if (userData.role === 'admin') {
            setCurrentView('admin');
        } else {
            setCurrentView('categories');
        }
    };

    const handleLogout = () => {
        setUser(null);
        setSelectedCategory(null);
        setSelectedWord(null);
        setCurrentView('login');
    };

    const handleSelectCategory = (category: Category) => {
        setSelectedCategory(category);
        setCurrentView('words');
    };

    const handleSelectWord = (word: Word) => {
        setSelectedWord(word);
        setCurrentView('recorder');
    };

    const handleBackToCategories = () => {
        setSelectedCategory(null);
        setCurrentView('categories');
    };

    const handleBackToWords = () => {
        setSelectedWord(null);
        setCurrentView('words');
    };

    const handleBackToLogin = () => {
        setUser(null);
        setCurrentView('login');
    };

    const handleUpload = async (blob: Blob, duration: number) => {
        if (!user || !selectedWord) return;

        try {
            console.log("เริ่มอัปโหลด...", blob.size, duration);

            // 1. Get Presigned URL
            const validFilename = `video-${Date.now()}.webm`;
            const uploadUrlRes = await fetch('http://127.0.0.1:8787/api/upload-url', {
                method: 'POST',
                body: JSON.stringify({ filename: validFilename, fileType: 'video/webm' }),
                headers: { 'Content-Type': 'application/json' }
            });

            if (!uploadUrlRes.ok) throw new Error('ไม่สามารถรับ URL สำหรับอัปโหลดได้');
            const { url, key } = await uploadUrlRes.json();

            // 2. Upload to R2
            const uploadRes = await fetch(url, {
                method: 'PUT',
                body: blob,
                headers: { 'Content-Type': 'video/webm' }
            });

            if (!uploadRes.ok) throw new Error('ไม่สามารถอัปโหลดไปยัง R2 ได้');

            // 3. Save Submission to D1
            const submissionRes = await fetch('http://127.0.0.1:8787/api/submissions', {
                method: 'POST',
                body: JSON.stringify({
                    word_id: selectedWord.id,
                    user_id: user.id,
                    r2_object_key: key,
                    r2_video_url: url.split('?')[0],
                    duration: duration
                }),
                headers: { 'Content-Type': 'application/json' }
            });

            if (!submissionRes.ok) throw new Error('ไม่สามารถบันทึกข้อมูลได้');

            console.log("อัปโหลดสำเร็จ!");
        } catch (e) {
            console.error(e);
            throw e;
        }
    };

    // Render based on current view
    if (currentView === 'login') {
        return <LoginPage onLogin={handleLogin} />;
    }

    if (currentView === 'admin') {
        return <AdminDashboard onBack={handleBackToLogin} />;
    }

    if (currentView === 'categories' && user) {
        return (
            <CategoryList
                userId={user.id}
                userName={user.name}
                onSelectCategory={handleSelectCategory}
                onLogout={handleLogout}
            />
        );
    }

    if (currentView === 'words' && selectedCategory && user) {
        return (
            <WordList
                categoryId={selectedCategory.id}
                categoryName={selectedCategory.title_th}
                userId={user.id}
                onSelectWord={handleSelectWord}
                onBack={handleBackToCategories}
            />
        );
    }

    if (currentView === 'recorder' && selectedWord) {
        return (
            <SmartRecorder
                word={selectedWord.word_th}
                exampleVideoUrl={selectedWord.example_video_url}
                onUpload={handleUpload}
                onCancel={handleBackToWords}
            />
        );
    }

    return null;
}
