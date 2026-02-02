"use client";

import { useEffect, useState } from 'react';
import {
    ArrowLeft, CheckCircle, XCircle, Clock, User, Calendar,
    FolderPlus, FileText, Users, Database, Download, Eye,
    Plus, Edit2, Trash2, AlertCircle, BarChart3, TrendingUp
} from 'lucide-react';

type AdminTab = 'submissions' | 'categories' | 'words' | 'users' | 'export';

interface Submission {
    id: number;
    word_text: string;
    word_th: string;
    user_name: string;
    category_name: string;
    r2_video_url: string;
    r2_object_key: string;
    status: 'pending' | 'approved' | 'rejected';
    duration: number;
    created_at: number;
    feedback?: string;
}

interface Category {
    id: number;
    name: string;
    title_th: string;
    icon: string;
    total_words?: number;
    completed_submissions?: number;
}

interface Word {
    id: number;
    category_id: number;
    word_text: string;
    word_th: string;
    target_quota: number;
    current_submissions?: number;
}

interface UserStats {
    id: number;
    name: string;
    phone_number: string;
    role: string;
    total_submissions: number;
    approved: number;
    rejected: number;
    pending: number;
    created_at: number;
}

interface AdminDashboardProps {
    onBack: () => void;
}

export default function AdminDashboard({ onBack }: AdminDashboardProps) {
    const [activeTab, setActiveTab] = useState<AdminTab>('submissions');
    const [submissions, setSubmissions] = useState<Submission[]>([]);
    const [categories, setCategories] = useState<Category[]>([]);
    const [words, setWords] = useState<Word[]>([]);
    const [users, setUsers] = useState<UserStats[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    // Submission review state
    const [selectedSubmission, setSelectedSubmission] = useState<Submission | null>(null);
    const [feedback, setFeedback] = useState('');
    const [isProcessing, setIsProcessing] = useState(false);
    const [filter, setFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('pending');

    // Category/Word management state
    const [showCategoryForm, setShowCategoryForm] = useState(false);
    const [showWordForm, setShowWordForm] = useState(false);
    const [editingCategory, setEditingCategory] = useState<Category | null>(null);
    const [editingWord, setEditingWord] = useState<Word | null>(null);
    const [selectedCategoryForWords, setSelectedCategoryForWords] = useState<number | null>(null);

    // Form data
    const [categoryForm, setCategoryForm] = useState({ name: '', title_th: '', icon: 'sun' });
    const [wordForm, setWordForm] = useState({ word_text: '', word_th: '', target_quota: 50 });

    useEffect(() => {
        fetchData();
    }, [activeTab]);

    const fetchData = async () => {
        setIsLoading(true);
        try {
            if (activeTab === 'submissions') {
                await fetchSubmissions();
            } else if (activeTab === 'categories') {
                await fetchCategories();
            } else if (activeTab === 'words') {
                await fetchCategories();
                await fetchWords();
            } else if (activeTab === 'users') {
                await fetchUsers();
            }
        } catch (error) {
            console.error('Error fetching data:', error);
        } finally {
            setIsLoading(false);
        }
    };

    const fetchSubmissions = async () => {
        const response = await fetch('http://127.0.0.1:8787/api/admin/submissions');
        const data = await response.json();
        setSubmissions(data);
    };

    const fetchCategories = async () => {
        const response = await fetch('http://127.0.0.1:8787/api/admin/categories');
        const data = await response.json();
        setCategories(data);
    };

    const fetchWords = async () => {
        const response = await fetch('http://127.0.0.1:8787/api/admin/words');
        const data = await response.json();
        setWords(data);
    };

    const fetchUsers = async () => {
        const response = await fetch('http://127.0.0.1:8787/api/admin/users');
        const data = await response.json();
        setUsers(data);
    };

    const handleStatusUpdate = async (submissionId: number, status: 'approved' | 'rejected') => {
        setIsProcessing(true);
        try {
            const response = await fetch(`http://127.0.0.1:8787/api/submissions/${submissionId}/status`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status, feedback: feedback || null })
            });

            if (response.ok) {
                await fetchSubmissions();
                setSelectedSubmission(null);
                setFeedback('');
            }
        } catch (error) {
            console.error('Error updating status:', error);
            alert('เกิดข้อผิดพลาดในการอัปเดตสถานะ');
        } finally {
            setIsProcessing(false);
        }
    };

    const handleSaveCategory = async () => {
        try {
            const url = editingCategory
                ? `http://127.0.0.1:8787/api/admin/categories/${editingCategory.id}`
                : 'http://127.0.0.1:8787/api/admin/categories';

            const response = await fetch(url, {
                method: editingCategory ? 'PUT' : 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(categoryForm)
            });

            if (response.ok) {
                await fetchCategories();
                setShowCategoryForm(false);
                setEditingCategory(null);
                setCategoryForm({ name: '', title_th: '', icon: 'sun' });
            }
        } catch (error) {
            console.error('Error saving category:', error);
            alert('เกิดข้อผิดพลาดในการบันทึกหมวดหมู่');
        }
    };

    const handleSaveWord = async () => {
        if (!selectedCategoryForWords) return;

        try {
            const url = editingWord
                ? `http://127.0.0.1:8787/api/admin/words/${editingWord.id}`
                : 'http://127.0.0.1:8787/api/admin/words';

            const response = await fetch(url, {
                method: editingWord ? 'PUT' : 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ...wordForm, category_id: selectedCategoryForWords })
            });

            if (response.ok) {
                await fetchWords();
                setShowWordForm(false);
                setEditingWord(null);
                setWordForm({ word_text: '', word_th: '', target_quota: 50 });
            }
        } catch (error) {
            console.error('Error saving word:', error);
            alert('เกิดข้อผิดพลาดในการบันทึกคำศัพท์');
        }
    };

    const handleDeleteCategory = async (id: number) => {
        if (!confirm('คุณแน่ใจหรือไม่ที่จะลบหมวดหมู่นี้?')) return;

        try {
            await fetch(`http://127.0.0.1:8787/api/admin/categories/${id}`, { method: 'DELETE' });
            await fetchCategories();
        } catch (error) {
            console.error('Error deleting category:', error);
        }
    };

    const handleDeleteWord = async (id: number) => {
        if (!confirm('คุณแน่ใจหรือไม่ที่จะลบคำศัพท์นี้?')) return;

        try {
            await fetch(`http://127.0.0.1:8787/api/admin/words/${id}`, { method: 'DELETE' });
            await fetchWords();
        } catch (error) {
            console.error('Error deleting word:', error);
        }
    };

    const handleBanUser = async (userId: number) => {
        if (!confirm('คุณแน่ใจหรือไม่ที่จะระงับผู้ใช้นี้?')) return;

        try {
            await fetch(`http://127.0.0.1:8787/api/admin/users/${userId}/ban`, { method: 'POST' });
            await fetchUsers();
        } catch (error) {
            console.error('Error banning user:', error);
        }
    };

    const handleExportData = async (type: 'json' | 'csv', categoryId?: number) => {
        try {
            const url = categoryId
                ? `http://127.0.0.1:8787/api/admin/export/${type}?category_id=${categoryId}`
                : `http://127.0.0.1:8787/api/admin/export/${type}`;

            const response = await fetch(url);
            const blob = await response.blob();
            const downloadUrl = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = downloadUrl;
            a.download = `dlife-export-${Date.now()}.${type}`;
            a.click();
        } catch (error) {
            console.error('Error exporting data:', error);
        }
    };

    const filteredSubmissions = submissions.filter(s =>
        filter === 'all' ? true : s.status === filter
    );

    const stats = {
        total: submissions.length,
        pending: submissions.filter(s => s.status === 'pending').length,
        approved: submissions.filter(s => s.status === 'approved').length,
        rejected: submissions.filter(s => s.status === 'rejected').length,
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
            {/* Header */}
            <div className="bg-white/80 backdrop-blur-xl border-b border-gray-200 sticky top-0 z-10 shadow-sm">
                <div className="max-w-7xl mx-auto px-4 py-6">
                    <button
                        onClick={onBack}
                        className="flex items-center gap-2 text-gray-700 hover:text-gray-900 mb-4 transition-colors font-medium"
                    >
                        <ArrowLeft className="w-5 h-5" />
                        <span>ออกจากระบบ</span>
                    </button>

                    <h1 className="text-3xl font-bold text-gray-900 mb-6">
                        ระบบจัดการ Admin
                    </h1>

                    {/* Tab Navigation */}
                    <div className="flex gap-2 overflow-x-auto">
                        <button
                            onClick={() => setActiveTab('submissions')}
                            className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors whitespace-nowrap ${activeTab === 'submissions'
                                    ? 'bg-blue-600 text-white'
                                    : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-300'
                                }`}
                        >
                            <CheckCircle className="w-4 h-4" />
                            ตรวจสอบวิดีโอ
                        </button>
                        <button
                            onClick={() => setActiveTab('categories')}
                            className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors whitespace-nowrap ${activeTab === 'categories'
                                    ? 'bg-blue-600 text-white'
                                    : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-300'
                                }`}
                        >
                            <FolderPlus className="w-4 h-4" />
                            จัดการหมวดหมู่
                        </button>
                        <button
                            onClick={() => setActiveTab('words')}
                            className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors whitespace-nowrap ${activeTab === 'words'
                                    ? 'bg-blue-600 text-white'
                                    : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-300'
                                }`}
                        >
                            <FileText className="w-4 h-4" />
                            จัดการคำศัพท์
                        </button>
                        <button
                            onClick={() => setActiveTab('users')}
                            className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors whitespace-nowrap ${activeTab === 'users'
                                    ? 'bg-blue-600 text-white'
                                    : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-300'
                                }`}
                        >
                            <Users className="w-4 h-4" />
                            จัดการผู้ใช้
                        </button>
                        <button
                            onClick={() => setActiveTab('export')}
                            className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors whitespace-nowrap ${activeTab === 'export'
                                    ? 'bg-blue-600 text-white'
                                    : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-300'
                                }`}
                        >
                            <Database className="w-4 h-4" />
                            ส่งออกข้อมูล
                        </button>
                    </div>
                </div>
            </div>

            {/* Content */}
            <div className="max-w-7xl mx-auto px-4 py-8">
                {isLoading ? (
                    <div className="text-center py-16">
                        <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                        <p className="text-gray-700 font-medium">กำลังโหลดข้อมูล...</p>
                    </div>
                ) : (
                    <>
                        {/* Submissions Tab */}
                        {activeTab === 'submissions' && (
                            <SubmissionsTab
                                submissions={filteredSubmissions}
                                stats={stats}
                                filter={filter}
                                setFilter={setFilter}
                                selectedSubmission={selectedSubmission}
                                setSelectedSubmission={setSelectedSubmission}
                                feedback={feedback}
                                setFeedback={setFeedback}
                                isProcessing={isProcessing}
                                handleStatusUpdate={handleStatusUpdate}
                            />
                        )}

                        {/* Categories Tab */}
                        {activeTab === 'categories' && (
                            <CategoriesTab
                                categories={categories}
                                showForm={showCategoryForm}
                                setShowForm={setShowCategoryForm}
                                editing={editingCategory}
                                setEditing={setEditingCategory}
                                form={categoryForm}
                                setForm={setCategoryForm}
                                onSave={handleSaveCategory}
                                onDelete={handleDeleteCategory}
                            />
                        )}

                        {/* Words Tab */}
                        {activeTab === 'words' && (
                            <WordsTab
                                words={words}
                                categories={categories}
                                selectedCategory={selectedCategoryForWords}
                                setSelectedCategory={setSelectedCategoryForWords}
                                showForm={showWordForm}
                                setShowForm={setShowWordForm}
                                editing={editingWord}
                                setEditing={setEditingWord}
                                form={wordForm}
                                setForm={setWordForm}
                                onSave={handleSaveWord}
                                onDelete={handleDeleteWord}
                            />
                        )}

                        {/* Users Tab */}
                        {activeTab === 'users' && (
                            <UsersTab
                                users={users}
                                onBan={handleBanUser}
                            />
                        )}

                        {/* Export Tab */}
                        {activeTab === 'export' && (
                            <ExportTab
                                categories={categories}
                                submissions={submissions}
                                onExport={handleExportData}
                            />
                        )}
                    </>
                )}
            </div>
        </div>
    );
}

// Submissions Tab Component
function SubmissionsTab({ submissions, stats, filter, setFilter, selectedSubmission, setSelectedSubmission, feedback, setFeedback, isProcessing, handleStatusUpdate }: any) {
    return (
        <>
            {/* Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                <div className="bg-white rounded-xl p-4 border-2 border-gray-200">
                    <p className="text-sm text-gray-600 font-medium">ทั้งหมด</p>
                    <p className="text-2xl font-bold text-gray-900">{stats.total}</p>
                </div>
                <div className="bg-yellow-50 rounded-xl p-4 border-2 border-yellow-300">
                    <p className="text-sm text-yellow-800 font-medium">รอตรวจสอบ</p>
                    <p className="text-2xl font-bold text-yellow-900">{stats.pending}</p>
                </div>
                <div className="bg-green-50 rounded-xl p-4 border-2 border-green-300">
                    <p className="text-sm text-green-800 font-medium">อนุมัติแล้ว</p>
                    <p className="text-2xl font-bold text-green-900">{stats.approved}</p>
                </div>
                <div className="bg-red-50 rounded-xl p-4 border-2 border-red-300">
                    <p className="text-sm text-red-800 font-medium">ปฏิเสธ</p>
                    <p className="text-2xl font-bold text-red-900">{stats.rejected}</p>
                </div>
            </div>

            {/* Filter Tabs */}
            <div className="flex gap-2 mb-6">
                {(['all', 'pending', 'approved', 'rejected'] as const).map((f) => (
                    <button
                        key={f}
                        onClick={() => setFilter(f)}
                        className={`px-4 py-2 rounded-lg font-medium transition-colors ${filter === f
                                ? 'bg-blue-600 text-white'
                                : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-300'
                            }`}
                    >
                        {f === 'all' ? 'ทั้งหมด' : f === 'pending' ? 'รอตรวจสอบ' : f === 'approved' ? 'อนุมัติแล้ว' : 'ปฏิเสธ'}
                    </button>
                ))}
            </div>

            {/* Submissions Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {submissions.map((submission: Submission) => (
                    <div
                        key={submission.id}
                        className="bg-white rounded-xl p-6 border-2 border-gray-200 hover:border-gray-300 transition-all"
                    >
                        <div className="flex items-start justify-between mb-4">
                            <div>
                                <h3 className="text-xl font-bold text-gray-900 mb-1">
                                    {submission.word_th}
                                </h3>
                                <p className="text-sm text-gray-600">
                                    {submission.word_text} • {submission.category_name}
                                </p>
                            </div>
                            <span className={`px-3 py-1 rounded-full text-xs font-bold ${submission.status === 'pending'
                                    ? 'bg-yellow-100 text-yellow-800'
                                    : submission.status === 'approved'
                                        ? 'bg-green-100 text-green-800'
                                        : 'bg-red-100 text-red-800'
                                }`}>
                                {submission.status === 'pending' ? 'รอตรวจสอบ' : submission.status === 'approved' ? 'อนุมัติ' : 'ปฏิเสธ'}
                            </span>
                        </div>

                        <div className="flex items-center gap-4 mb-4 text-sm text-gray-600">
                            <div className="flex items-center gap-1">
                                <User className="w-4 h-4" />
                                <span>{submission.user_name}</span>
                            </div>
                            <div className="flex items-center gap-1">
                                <Calendar className="w-4 h-4" />
                                <span>{new Date(submission.created_at * 1000).toLocaleDateString('th-TH')}</span>
                            </div>
                            <div className="flex items-center gap-1">
                                <Clock className="w-4 h-4" />
                                <span>{submission.duration.toFixed(1)}s</span>
                            </div>
                        </div>

                        <div className="bg-gray-900 rounded-lg overflow-hidden mb-4 aspect-video">
                            <video
                                src={submission.r2_video_url}
                                controls
                                className="w-full h-full object-contain"
                            />
                        </div>

                        {submission.feedback && (
                            <div className="bg-gray-50 rounded-lg p-3 mb-4 border border-gray-200">
                                <p className="text-sm font-medium text-gray-700">ข้อเสนอแนะ:</p>
                                <p className="text-sm text-gray-600 mt-1">{submission.feedback}</p>
                            </div>
                        )}

                        {submission.status === 'pending' && (
                            <button
                                onClick={() => setSelectedSubmission(submission)}
                                className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg transition-colors"
                            >
                                ตรวจสอบ
                            </button>
                        )}
                    </div>
                ))}
            </div>

            {submissions.length === 0 && (
                <div className="text-center py-16">
                    <p className="text-gray-600 text-lg font-medium">ไม่มีวิดีโอในหมวดนี้</p>
                </div>
            )}

            {/* Review Modal */}
            {selectedSubmission && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
                        <div className="p-6">
                            <h2 className="text-2xl font-bold text-gray-900 mb-4">
                                ตรวจสอบวิดีโอ: {selectedSubmission.word_th}
                            </h2>

                            <div className="bg-gray-900 rounded-lg overflow-hidden mb-6 aspect-video">
                                <video
                                    src={selectedSubmission.r2_video_url}
                                    controls
                                    autoPlay
                                    className="w-full h-full object-contain"
                                />
                            </div>

                            <div className="mb-6">
                                <label className="block text-sm font-semibold text-gray-800 mb-2">
                                    ข้อเสนอแนะ (ถ้ามี)
                                </label>
                                <textarea
                                    value={feedback}
                                    onChange={(e) => setFeedback(e.target.value)}
                                    placeholder="เช่น: มือไม่ชัดเจน, แสงน้อยเกินไป, ท่าทางไม่ถูกต้อง..."
                                    rows={3}
                                    className="w-full px-4 py-3 bg-gray-50 border-2 border-gray-300 rounded-lg text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                />
                            </div>

                            <div className="flex gap-3">
                                <button
                                    onClick={() => {
                                        setSelectedSubmission(null);
                                        setFeedback('');
                                    }}
                                    disabled={isProcessing}
                                    className="flex-1 py-3 bg-gray-200 hover:bg-gray-300 text-gray-800 font-bold rounded-lg transition-colors disabled:opacity-50"
                                >
                                    ยกเลิก
                                </button>
                                <button
                                    onClick={() => handleStatusUpdate(selectedSubmission.id, 'rejected')}
                                    disabled={isProcessing}
                                    className="flex-1 py-3 bg-red-600 hover:bg-red-700 text-white font-bold rounded-lg transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
                                >
                                    <XCircle className="w-5 h-5" />
                                    ปฏิเสธ
                                </button>
                                <button
                                    onClick={() => handleStatusUpdate(selectedSubmission.id, 'approved')}
                                    disabled={isProcessing}
                                    className="flex-1 py-3 bg-green-600 hover:bg-green-700 text-white font-bold rounded-lg transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
                                >
                                    <CheckCircle className="w-5 h-5" />
                                    อนุมัติ
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}

// Categories Tab Component
function CategoriesTab({ categories, showForm, setShowForm, editing, setEditing, form, setForm, onSave, onDelete }: any) {
    return (
        <>
            <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-gray-900">จัดการหมวดหมู่</h2>
                <button
                    onClick={() => {
                        setShowForm(true);
                        setEditing(null);
                        setForm({ name: '', title_th: '', icon: 'sun' });
                    }}
                    className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg transition-colors"
                >
                    <Plus className="w-5 h-5" />
                    เพิ่มหมวดหมู่
                </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {categories.map((category: Category) => (
                    <div key={category.id} className="bg-white rounded-xl p-6 border-2 border-gray-200">
                        <div className="flex justify-between items-start mb-4">
                            <div>
                                <h3 className="text-xl font-bold text-gray-900">{category.title_th}</h3>
                                <p className="text-sm text-gray-600">{category.name}</p>
                            </div>
                            <div className="flex gap-2">
                                <button
                                    onClick={() => {
                                        setEditing(category);
                                        setForm({ name: category.name, title_th: category.title_th, icon: category.icon });
                                        setShowForm(true);
                                    }}
                                    className="p-2 bg-blue-100 hover:bg-blue-200 text-blue-700 rounded-lg transition-colors"
                                >
                                    <Edit2 className="w-4 h-4" />
                                </button>
                                <button
                                    onClick={() => onDelete(category.id)}
                                    className="p-2 bg-red-100 hover:bg-red-200 text-red-700 rounded-lg transition-colors"
                                >
                                    <Trash2 className="w-4 h-4" />
                                </button>
                            </div>
                        </div>

                        {category.total_words !== undefined && (
                            <div className="space-y-2">
                                <div className="flex justify-between text-sm">
                                    <span className="text-gray-600">จำนวนคำ:</span>
                                    <span className="font-bold text-gray-900">{category.total_words} คำ</span>
                                </div>
                                <div className="flex justify-between text-sm">
                                    <span className="text-gray-600">วิดีโอที่อนุมัติ:</span>
                                    <span className="font-bold text-green-600">{category.completed_submissions || 0}</span>
                                </div>
                            </div>
                        )}
                    </div>
                ))}
            </div>

            {/* Category Form Modal */}
            {showForm && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-2xl max-w-md w-full p-6">
                        <h2 className="text-2xl font-bold text-gray-900 mb-4">
                            {editing ? 'แก้ไขหมวดหมู่' : 'เพิ่มหมวดหมู่ใหม่'}
                        </h2>

                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-semibold text-gray-800 mb-2">
                                    ชื่อภาษาอังกฤษ
                                </label>
                                <input
                                    type="text"
                                    value={form.name}
                                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                                    placeholder="Education"
                                    className="w-full px-4 py-3 bg-gray-50 border-2 border-gray-300 rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-semibold text-gray-800 mb-2">
                                    ชื่อภาษาไทย
                                </label>
                                <input
                                    type="text"
                                    value={form.title_th}
                                    onChange={(e) => setForm({ ...form, title_th: e.target.value })}
                                    placeholder="หมวดการศึกษา"
                                    className="w-full px-4 py-3 bg-gray-50 border-2 border-gray-300 rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-semibold text-gray-800 mb-2">
                                    ไอคอน
                                </label>
                                <select
                                    value={form.icon}
                                    onChange={(e) => setForm({ ...form, icon: e.target.value })}
                                    className="w-full px-4 py-3 bg-gray-50 border-2 border-gray-300 rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                >
                                    <option value="sun">sun</option>
                                    <option value="activity">activity</option>
                                    <option value="alert-circle">alert-circle</option>
                                    <option value="utensils">utensils</option>
                                </select>
                            </div>
                        </div>

                        <div className="flex gap-3 mt-6">
                            <button
                                onClick={() => {
                                    setShowForm(false);
                                    setEditing(null);
                                }}
                                className="flex-1 py-3 bg-gray-200 hover:bg-gray-300 text-gray-800 font-bold rounded-lg transition-colors"
                            >
                                ยกเลิก
                            </button>
                            <button
                                onClick={onSave}
                                className="flex-1 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg transition-colors"
                            >
                                บันทึก
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}

// Words Tab Component
function WordsTab({ words, categories, selectedCategory, setSelectedCategory, showForm, setShowForm, editing, setEditing, form, setForm, onSave, onDelete }: any) {
    const filteredWords = selectedCategory
        ? words.filter((w: Word) => w.category_id === selectedCategory)
        : words;

    return (
        <>
            <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-gray-900">จัดการคำศัพท์</h2>
                <button
                    onClick={() => {
                        if (!selectedCategory) {
                            alert('กรุณาเลือกหมวดหมู่ก่อน');
                            return;
                        }
                        setShowForm(true);
                        setEditing(null);
                        setForm({ word_text: '', word_th: '', target_quota: 50 });
                    }}
                    className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg transition-colors"
                >
                    <Plus className="w-5 h-5" />
                    เพิ่มคำศัพท์
                </button>
            </div>

            {/* Category Filter */}
            <div className="flex gap-2 mb-6 overflow-x-auto">
                <button
                    onClick={() => setSelectedCategory(null)}
                    className={`px-4 py-2 rounded-lg font-medium transition-colors whitespace-nowrap ${!selectedCategory
                            ? 'bg-blue-600 text-white'
                            : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-300'
                        }`}
                >
                    ทั้งหมด
                </button>
                {categories.map((cat: Category) => (
                    <button
                        key={cat.id}
                        onClick={() => setSelectedCategory(cat.id)}
                        className={`px-4 py-2 rounded-lg font-medium transition-colors whitespace-nowrap ${selectedCategory === cat.id
                                ? 'bg-blue-600 text-white'
                                : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-300'
                            }`}
                    >
                        {cat.title_th}
                    </button>
                ))}
            </div>

            {/* Words Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredWords.map((word: Word) => {
                    const progress = word.current_submissions && word.target_quota
                        ? (word.current_submissions / word.target_quota) * 100
                        : 0;
                    const isUrgent = progress < 30;
                    const isFull = progress >= 100;

                    return (
                        <div key={word.id} className={`bg-white rounded-xl p-6 border-2 ${isFull ? 'border-green-300 bg-green-50' : isUrgent ? 'border-red-300 bg-red-50' : 'border-gray-200'
                            }`}>
                            <div className="flex justify-between items-start mb-4">
                                <div className="flex-1">
                                    <h3 className="text-xl font-bold text-gray-900">{word.word_th}</h3>
                                    <p className="text-sm text-gray-600">{word.word_text}</p>
                                </div>
                                <div className="flex gap-2">
                                    <button
                                        onClick={() => {
                                            setEditing(word);
                                            setForm({ word_text: word.word_text, word_th: word.word_th, target_quota: word.target_quota });
                                            setSelectedCategory(word.category_id);
                                            setShowForm(true);
                                        }}
                                        className="p-2 bg-blue-100 hover:bg-blue-200 text-blue-700 rounded-lg transition-colors"
                                    >
                                        <Edit2 className="w-4 h-4" />
                                    </button>
                                    <button
                                        onClick={() => onDelete(word.id)}
                                        className="p-2 bg-red-100 hover:bg-red-200 text-red-700 rounded-lg transition-colors"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>

                            <div className="space-y-2">
                                <div className="flex justify-between text-sm">
                                    <span className="text-gray-600">เป้าหมาย:</span>
                                    <span className="font-bold text-gray-900">{word.target_quota} วิดีโอ</span>
                                </div>
                                <div className="flex justify-between text-sm">
                                    <span className="text-gray-600">ปัจจุบัน:</span>
                                    <span className={`font-bold ${isFull ? 'text-green-600' : isUrgent ? 'text-red-600' : 'text-blue-600'}`}>
                                        {word.current_submissions || 0} วิดีโอ
                                    </span>
                                </div>
                                <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
                                    <div
                                        className={`h-full transition-all ${isFull ? 'bg-green-500' : isUrgent ? 'bg-red-500' : 'bg-blue-500'}`}
                                        style={{ width: `${Math.min(progress, 100)}%` }}
                                    />
                                </div>
                                {isFull && (
                                    <span className="inline-block bg-green-500 text-white text-xs font-bold px-2 py-1 rounded-full">
                                        เต็มแล้ว ✓
                                    </span>
                                )}
                                {isUrgent && !isFull && (
                                    <span className="inline-block bg-red-500 text-white text-xs font-bold px-2 py-1 rounded-full">
                                        ด่วน! {progress.toFixed(0)}%
                                    </span>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Word Form Modal */}
            {showForm && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-2xl max-w-md w-full p-6">
                        <h2 className="text-2xl font-bold text-gray-900 mb-4">
                            {editing ? 'แก้ไขคำศัพท์' : 'เพิ่มคำศัพท์ใหม่'}
                        </h2>

                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-semibold text-gray-800 mb-2">
                                    คำภาษาอังกฤษ
                                </label>
                                <input
                                    type="text"
                                    value={form.word_text}
                                    onChange={(e) => setForm({ ...form, word_text: e.target.value })}
                                    placeholder="Hello"
                                    className="w-full px-4 py-3 bg-gray-50 border-2 border-gray-300 rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-semibold text-gray-800 mb-2">
                                    คำภาษาไทย
                                </label>
                                <input
                                    type="text"
                                    value={form.word_th}
                                    onChange={(e) => setForm({ ...form, word_th: e.target.value })}
                                    placeholder="สวัสดี"
                                    className="w-full px-4 py-3 bg-gray-50 border-2 border-gray-300 rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-semibold text-gray-800 mb-2">
                                    เป้าหมายจำนวนวิดีโอ
                                </label>
                                <input
                                    type="number"
                                    value={form.target_quota}
                                    onChange={(e) => setForm({ ...form, target_quota: parseInt(e.target.value) })}
                                    placeholder="50"
                                    className="w-full px-4 py-3 bg-gray-50 border-2 border-gray-300 rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                />
                            </div>
                        </div>

                        <div className="flex gap-3 mt-6">
                            <button
                                onClick={() => {
                                    setShowForm(false);
                                    setEditing(null);
                                }}
                                className="flex-1 py-3 bg-gray-200 hover:bg-gray-300 text-gray-800 font-bold rounded-lg transition-colors"
                            >
                                ยกเลิก
                            </button>
                            <button
                                onClick={onSave}
                                className="flex-1 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg transition-colors"
                            >
                                บันทึก
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}

// Users Tab Component
function UsersTab({ users, onBan }: any) {
    return (
        <>
            <h2 className="text-2xl font-bold text-gray-900 mb-6">จัดการผู้ใช้</h2>

            <div className="bg-white rounded-xl border-2 border-gray-200 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase">ชื่อ</th>
                                <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase">เบอร์โทร</th>
                                <th className="px-6 py-3 text-center text-xs font-bold text-gray-700 uppercase">ทั้งหมด</th>
                                <th className="px-6 py-3 text-center text-xs font-bold text-gray-700 uppercase">อนุมัติ</th>
                                <th className="px-6 py-3 text-center text-xs font-bold text-gray-700 uppercase">ปฏิเสธ</th>
                                <th className="px-6 py-3 text-center text-xs font-bold text-gray-700 uppercase">รอตรวจ</th>
                                <th className="px-6 py-3 text-center text-xs font-bold text-gray-700 uppercase">การจัดการ</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200">
                            {users.map((user: UserStats) => (
                                <tr key={user.id} className="hover:bg-gray-50">
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <div className="font-medium text-gray-900">{user.name}</div>
                                        <div className="text-sm text-gray-500">{user.role}</div>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                                        {user.phone_number}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-center">
                                        <span className="font-bold text-gray-900">{user.total_submissions}</span>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-center">
                                        <span className="font-bold text-green-600">{user.approved}</span>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-center">
                                        <span className="font-bold text-red-600">{user.rejected}</span>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-center">
                                        <span className="font-bold text-yellow-600">{user.pending}</span>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-center">
                                        {user.role !== 'admin' && (
                                            <button
                                                onClick={() => onBan(user.id)}
                                                className="px-3 py-1 bg-red-100 hover:bg-red-200 text-red-700 font-medium rounded-lg transition-colors text-sm"
                                            >
                                                ระงับ
                                            </button>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </>
    );
}

// Export Tab Component
function ExportTab({ categories, submissions, onExport }: any) {
    return (
        <>
            <h2 className="text-2xl font-bold text-gray-900 mb-6">ส่งออกข้อมูล (Data Export Hub)</h2>

            {/* Quick Export */}
            <div className="bg-white rounded-xl p-6 border-2 border-gray-200 mb-6">
                <h3 className="text-xl font-bold text-gray-900 mb-4">ส่งออกทั้งหมด</h3>
                <div className="flex gap-3">
                    <button
                        onClick={() => onExport('json')}
                        className="flex items-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg transition-colors"
                    >
                        <Download className="w-5 h-5" />
                        ดาวน์โหลด JSON
                    </button>
                    <button
                        onClick={() => onExport('csv')}
                        className="flex items-center gap-2 px-6 py-3 bg-green-600 hover:bg-green-700 text-white font-bold rounded-lg transition-colors"
                    >
                        <Download className="w-5 h-5" />
                        ดาวน์โหลด CSV
                    </button>
                </div>
                <p className="text-sm text-gray-600 mt-3">
                    ไฟล์จะรวมข้อมูล: ชื่อไฟล์, คำศัพท์, หมวดหมู่, ผู้สร้าง, สถานะ, URL วิดีโอ
                </p>
            </div>

            {/* Export by Category */}
            <div className="bg-white rounded-xl p-6 border-2 border-gray-200">
                <h3 className="text-xl font-bold text-gray-900 mb-4">ส่งออกตามหมวดหมู่</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {categories.map((category: Category) => {
                        const categorySubmissions = submissions.filter((s: Submission) =>
                            s.category_name === category.title_th && s.status === 'approved'
                        );

                        return (
                            <div key={category.id} className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                                <div className="flex justify-between items-start mb-3">
                                    <div>
                                        <h4 className="font-bold text-gray-900">{category.title_th}</h4>
                                        <p className="text-sm text-gray-600">
                                            {categorySubmissions.length} วิดีโอที่อนุมัติ
                                        </p>
                                    </div>
                                </div>
                                <div className="flex gap-2">
                                    <button
                                        onClick={() => onExport('json', category.id)}
                                        className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-blue-100 hover:bg-blue-200 text-blue-700 font-medium rounded-lg transition-colors text-sm"
                                    >
                                        <Download className="w-4 h-4" />
                                        JSON
                                    </button>
                                    <button
                                        onClick={() => onExport('csv', category.id)}
                                        className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-green-100 hover:bg-green-200 text-green-700 font-medium rounded-lg transition-colors text-sm"
                                    >
                                        <Download className="w-4 h-4" />
                                        CSV
                                    </button>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* File List */}
            <div className="bg-white rounded-xl p-6 border-2 border-gray-200 mt-6">
                <h3 className="text-xl font-bold text-gray-900 mb-4">รายการไฟล์ทั้งหมด</h3>
                <div className="space-y-2 max-h-96 overflow-y-auto">
                    {submissions
                        .filter((s: Submission) => s.status === 'approved')
                        .map((submission: Submission) => (
                            <div key={submission.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-200">
                                <div className="flex-1">
                                    <p className="font-medium text-gray-900">{submission.word_th} - {submission.user_name}</p>
                                    <p className="text-sm text-gray-600">{submission.r2_object_key}</p>
                                </div>
                                <div className="flex gap-2">
                                    <a
                                        href={submission.r2_video_url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="p-2 bg-blue-100 hover:bg-blue-200 text-blue-700 rounded-lg transition-colors"
                                    >
                                        <Eye className="w-4 h-4" />
                                    </a>
                                    <a
                                        href={submission.r2_video_url}
                                        download
                                        className="p-2 bg-green-100 hover:bg-green-200 text-green-700 rounded-lg transition-colors"
                                    >
                                        <Download className="w-4 h-4" />
                                    </a>
                                </div>
                            </div>
                        ))}
                </div>
            </div>
        </>
    );
}
