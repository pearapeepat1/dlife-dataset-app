"use client";

import { useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle, Circle, Video } from 'lucide-react';

interface Word {
    id: number;
    word_text: string;
    word_th: string;
    example_video_url?: string;
    is_completed: number;
    submission_status?: string;
    feedback?: string;
}

interface WordListProps {
    categoryId: number;
    categoryName: string;
    userId: number;
    onSelectWord: (word: Word) => void;
    onBack: () => void;
}

export default function WordList({ categoryId, categoryName, userId, onSelectWord, onBack }: WordListProps) {
    const [words, setWords] = useState<Word[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        fetchWords();
    }, [categoryId, userId]);

    const fetchWords = async () => {
        try {
            const response = await fetch(
                `http://127.0.0.1:8787/api/categories/${categoryId}/words?user_id=${userId}`
            );
            const data = await response.json();
            setWords(data);
        } catch (error) {
            console.error('Error fetching words:', error);
        } finally {
            setIsLoading(false);
        }
    };

    if (isLoading) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50 flex items-center justify-center">
                <div className="text-center">
                    <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                    <p className="text-gray-700 font-medium">กำลังโหลดคำศัพท์...</p>
                </div>
            </div>
        );
    }

    const completedCount = words.filter(w => w.is_completed).length;
    const totalCount = words.length;
    const progress = totalCount > 0 ? (completedCount / totalCount) * 100 : 0;

    return (
        <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
            {/* Header */}
            <div className="bg-white/80 backdrop-blur-xl border-b border-gray-200 sticky top-0 z-10 shadow-sm">
                <div className="max-w-4xl mx-auto px-4 py-6">
                    <button
                        onClick={onBack}
                        className="flex items-center gap-2 text-gray-700 hover:text-gray-900 mb-4 transition-colors font-medium"
                    >
                        <ArrowLeft className="w-5 h-5" />
                        <span>กลับ</span>
                    </button>

                    <div className="mb-4">
                        <h1 className="text-2xl font-bold text-gray-900 mb-2">
                            {categoryName}
                        </h1>
                        <div className="flex items-center gap-3">
                            <span className="text-gray-700 text-sm font-medium">
                                ความคืบหน้า: {completedCount}/{totalCount} คำ
                            </span>
                            <span className="text-blue-600 font-bold text-sm">
                                {progress.toFixed(0)}%
                            </span>
                        </div>
                    </div>

                    {/* Progress Bar */}
                    <div className="w-full h-2.5 bg-gray-200 rounded-full overflow-hidden">
                        <div
                            className="h-full bg-gradient-to-r from-blue-500 to-blue-400 transition-all duration-500"
                            style={{ width: `${progress}%` }}
                        />
                    </div>
                </div>
            </div>

            {/* Word List */}
            <div className="max-w-4xl mx-auto px-4 py-8">
                <div className="space-y-3">
                    {words.map((word) => {
                        const isCompleted = word.is_completed === 1;
                        const isPending = word.submission_status === 'pending';
                        const isRejected = word.submission_status === 'rejected';

                        return (
                            <button
                                key={word.id}
                                onClick={() => onSelectWord(word)}
                                disabled={isCompleted && !isRejected}
                                className={`w-full group relative bg-white rounded-xl p-5 border-2 transition-all duration-300 ${isCompleted && !isRejected
                                    ? 'border-green-300 bg-green-50'
                                    : isPending
                                        ? 'border-yellow-300 bg-yellow-50'
                                        : 'border-gray-200 hover:border-blue-500 hover:shadow-lg'
                                    } ${!isCompleted || isRejected ? 'hover:-translate-y-0.5' : 'cursor-not-allowed opacity-75'
                                    }`}
                            >
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-4">
                                        {/* Status Icon */}
                                        <div className={`w-10 h-10 rounded-full flex items-center justify-center ${isCompleted && !isRejected
                                            ? 'bg-green-100'
                                            : isPending
                                                ? 'bg-yellow-100'
                                                : 'bg-blue-100 group-hover:bg-blue-200'
                                            } transition-colors`}>
                                            {isCompleted && !isRejected ? (
                                                <CheckCircle className="w-6 h-6 text-green-600" />
                                            ) : (
                                                <Circle className={`w-6 h-6 ${isPending ? 'text-yellow-600' : 'text-gray-400 group-hover:text-blue-600'
                                                    }`} />
                                            )}
                                        </div>

                                        {/* Word Info */}
                                        <div className="text-left">
                                            <h3 className="text-xl font-bold text-gray-900 mb-1">
                                                {word.word_th}
                                            </h3>
                                            <p className="text-sm text-gray-600 font-medium">
                                                {word.word_text}
                                            </p>
                                        </div>
                                    </div>

                                    {/* Status Badge */}
                                    <div className="flex items-center gap-2">
                                        {word.example_video_url && (
                                            <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                                                <Video className="w-4 h-4 text-blue-600" />
                                            </div>
                                        )}

                                        {isCompleted && !isRejected && (
                                            <span className="bg-green-500 text-white text-xs font-bold px-3 py-1 rounded-full shadow">
                                                เสร็จสิ้น
                                            </span>
                                        )}

                                        {isPending && (
                                            <span className="bg-yellow-500 text-white text-xs font-bold px-3 py-1 rounded-full shadow">
                                                รอตรวจสอบ
                                            </span>
                                        )}

                                        {isRejected && (
                                            <span className="bg-red-500 text-white text-xs font-bold px-3 py-1 rounded-full shadow">
                                                บันทึกใหม่
                                            </span>
                                        )}
                                    </div>
                                </div>

                                {/* Rejection Feedback */}
                                {isRejected && word.feedback && (
                                    <div className="mt-4 bg-red-50 border-l-4 border-red-500 rounded-lg p-4">
                                        <div className="flex items-start gap-2">
                                            <div className="flex-shrink-0">
                                                <svg className="w-5 h-5 text-red-600 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                                                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                                                </svg>
                                            </div>
                                            <div className="flex-1">
                                                <p className="text-sm font-semibold text-red-800 mb-1">
                                                    เหตุผลที่ปฏิเสธ:
                                                </p>
                                                <p className="text-sm text-red-700">
                                                    {word.feedback}
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </button>
                        );
                    })}
                </div>

                {/* Empty State */}
                {words.length === 0 && (
                    <div className="text-center py-16">
                        <p className="text-gray-700 text-lg font-medium">
                            ยังไม่มีคำศัพท์ในหมวดหมู่นี้
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
}
