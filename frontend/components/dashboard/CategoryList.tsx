"use client";

import { useEffect, useState } from 'react';
import { ChevronRight, Sun, Activity, AlertCircle, LogOut } from 'lucide-react';

interface Category {
    id: number;
    name: string;
    title_th: string;
    icon: string;
    total_words: number;
    completed_count: number;
}

interface CategoryListProps {
    userId: number;
    userName: string;
    onSelectCategory: (category: Category) => void;
    onLogout: () => void;
}

const iconMap: Record<string, any> = {
    'sun': Sun,
    'activity': Activity,
    'alert-circle': AlertCircle,
};

export default function CategoryList({ userId, userName, onSelectCategory, onLogout }: CategoryListProps) {
    const [categories, setCategories] = useState<Category[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        fetchCategories();
    }, [userId]);

    const fetchCategories = async () => {
        try {
            const response = await fetch(`http://127.0.0.1:8787/api/categories?user_id=${userId}`);
            const data = await response.json();
            setCategories(data);
        } catch (error) {
            console.error('Error fetching categories:', error);
        } finally {
            setIsLoading(false);
        }
    };

    if (isLoading) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50 flex items-center justify-center">
                <div className="text-center">
                    <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                    <p className="text-gray-700 font-medium">กำลังโหลด...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
            {/* Header */}
            <div className="bg-white/80 backdrop-blur-xl border-b border-gray-200 sticky top-0 z-10 shadow-sm">
                <div className="max-w-4xl mx-auto px-4 py-6">
                    <div className="flex items-center justify-between">
                        <div>
                            <h1 className="text-2xl font-bold text-gray-900 mb-1">
                                สวัสดี, {userName}
                            </h1>
                            <p className="text-gray-700 text-sm font-medium">
                                เลือกหมวดหมู่ที่ต้องการบันทึก
                            </p>
                        </div>
                        <button
                            onClick={onLogout}
                            className="flex items-center gap-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg text-gray-700 hover:text-gray-900 transition-colors border border-gray-300"
                        >
                            <LogOut className="w-4 h-4" />
                            <span className="hidden sm:inline font-medium">ออกจากระบบ</span>
                        </button>
                    </div>
                </div>
            </div>

            {/* Categories Grid */}
            <div className="max-w-4xl mx-auto px-4 py-8">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {categories.map((category) => {
                        const Icon = iconMap[category.icon] || Sun;
                        const progress = category.total_words > 0
                            ? (category.completed_count / category.total_words) * 100
                            : 0;
                        const isCompleted = category.completed_count >= category.total_words;

                        return (
                            <button
                                key={category.id}
                                onClick={() => onSelectCategory(category)}
                                className="group relative bg-white rounded-2xl p-6 border-2 border-gray-200 hover:border-blue-500 transition-all duration-300 hover:shadow-2xl hover:-translate-y-1"
                            >
                                {/* Icon */}
                                <div className="flex items-start justify-between mb-4">
                                    <div className="w-14 h-14 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                                        <Icon className="w-7 h-7 text-white" />
                                    </div>
                                    <ChevronRight className="w-6 h-6 text-gray-400 group-hover:text-blue-600 transition-colors" />
                                </div>

                                {/* Title */}
                                <h3 className="text-xl font-bold text-gray-900 mb-2 text-left">
                                    {category.title_th}
                                </h3>

                                {/* Progress */}
                                <div className="space-y-2">
                                    <div className="flex items-center justify-between text-sm">
                                        <span className="text-gray-600 font-medium">
                                            ความคืบหน้า
                                        </span>
                                        <span className={`font-bold ${isCompleted ? 'text-green-600' : 'text-blue-600'}`}>
                                            {category.completed_count}/{category.total_words} คำ
                                        </span>
                                    </div>

                                    {/* Progress Bar */}
                                    <div className="w-full h-2.5 bg-gray-200 rounded-full overflow-hidden">
                                        <div
                                            className={`h-full transition-all duration-500 ${isCompleted
                                                    ? 'bg-gradient-to-r from-green-500 to-green-400'
                                                    : 'bg-gradient-to-r from-blue-500 to-blue-400'
                                                }`}
                                            style={{ width: `${progress}%` }}
                                        />
                                    </div>
                                </div>

                                {/* Completion Badge */}
                                {isCompleted && (
                                    <div className="absolute top-4 right-4 bg-green-500 text-white text-xs font-bold px-3 py-1 rounded-full shadow-lg">
                                        เสร็จสิ้น ✓
                                    </div>
                                )}
                            </button>
                        );
                    })}
                </div>

                {/* Empty State */}
                {categories.length === 0 && (
                    <div className="text-center py-16">
                        <div className="w-20 h-20 bg-gray-200 rounded-full flex items-center justify-center mx-auto mb-4">
                            <AlertCircle className="w-10 h-10 text-gray-500" />
                        </div>
                        <p className="text-gray-700 text-lg font-medium">
                            ยังไม่มีหมวดหมู่ในระบบ
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
}
