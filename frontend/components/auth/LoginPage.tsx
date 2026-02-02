"use client";

import { useState } from 'react';
import { Phone, User } from 'lucide-react';

interface LoginPageProps {
    onLogin: (user: any) => void;
}

export default function LoginPage({ onLogin }: LoginPageProps) {
    const [phoneNumber, setPhoneNumber] = useState('');
    const [name, setName] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [showNameInput, setShowNameInput] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);

        try {
            const response = await fetch('http://127.0.0.1:8787/api/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    phone_number: phoneNumber,
                    name: showNameInput ? name : undefined
                })
            });

            const data = await response.json();

            if (data.error && data.error.includes('Name required')) {
                setShowNameInput(true);
                setIsLoading(false);
                return;
            }

            if (data.user) {
                onLogin(data.user);
            }
        } catch (error) {
            console.error('Login error:', error);
            alert('เกิดข้อผิดพลาดในการเข้าสู่ระบบ');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-100 via-indigo-50 to-purple-100 p-4">
            <div className="w-full max-w-md">
                {/* Logo/Header */}
                <div className="text-center mb-8">
                    <div className="inline-flex items-center justify-center w-20 h-20 bg-blue-600 rounded-full mb-4 shadow-xl">
                        <Phone className="w-10 h-10 text-white" />
                    </div>
                    <h1 className="text-4xl font-bold text-gray-900 mb-2">
                        Dlife
                    </h1>
                    <p className="text-gray-700 text-lg font-medium">
                        โครงการเก็บข้อมูลภาษามือไทย
                    </p>
                </div>

                {/* Login Card */}
                <div className="bg-white rounded-2xl p-8 shadow-2xl border border-gray-200">
                    <h2 className="text-2xl font-bold text-gray-900 mb-6 text-center">
                        เข้าสู่ระบบ
                    </h2>

                    <form onSubmit={handleSubmit} className="space-y-6">
                        {/* Phone Number Input */}
                        <div>
                            <label className="block text-sm font-semibold text-gray-800 mb-2">
                                หมายเลขโทรศัพท์
                            </label>
                            <div className="relative">
                                <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500" />
                                <input
                                    type="tel"
                                    value={phoneNumber}
                                    onChange={(e) => setPhoneNumber(e.target.value)}
                                    placeholder="0812345678"
                                    required
                                    className="w-full pl-12 pr-4 py-3 bg-gray-50 border-2 border-gray-300 rounded-lg text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                />
                            </div>
                        </div>

                        {/* Name Input (shown for new users) */}
                        {showNameInput && (
                            <div className="animate-fadeIn">
                                <label className="block text-sm font-semibold text-gray-800 mb-2">
                                    ชื่อของคุณ
                                </label>
                                <div className="relative">
                                    <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500" />
                                    <input
                                        type="text"
                                        value={name}
                                        onChange={(e) => setName(e.target.value)}
                                        placeholder="กรอกชื่อของคุณ"
                                        required
                                        className="w-full pl-12 pr-4 py-3 bg-gray-50 border-2 border-gray-300 rounded-lg text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                    />
                                </div>
                            </div>
                        )}

                        {/* Submit Button */}
                        <button
                            type="submit"
                            disabled={isLoading}
                            className="w-full py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white font-bold rounded-lg transition-colors shadow-lg hover:shadow-xl disabled:shadow-none"
                        >
                            {isLoading ? 'กำลังเข้าสู่ระบบ...' : 'เข้าสู่ระบบ'}
                        </button>
                    </form>

                    {/* Info Text */}
                    <p className="mt-6 text-center text-sm text-gray-600">
                        ระบบจะสร้างบัญชีใหม่ให้อัตโนมัติ<br />
                        หากคุณเป็นผู้ใช้งานครั้งแรก
                    </p>
                </div>

                {/* Footer */}
                <p className="mt-8 text-center text-sm text-gray-700 font-medium">
                    ร่วมเป็นส่วนหนึ่งในการพัฒนา AI เพื่อชุมชนคนหูหนวก
                </p>
            </div>
        </div>
    );
}
