"use client";

import React, { useRef, useState, useEffect } from "react";
import { RefreshCcw, CheckCircle, Video, Upload, X } from "lucide-react";

// Types
export interface SmartRecorderProps {
    word: string;
    exampleVideoUrl?: string; // Admin tutorial
    onUpload: (blob: Blob, duration: number) => Promise<void>;
    onCancel: () => void;
}

// Visual State
type RecorderState = "idle" | "countdown" | "recording" | "review" | "uploading" | "success";

const RECORDING_DURATION_MS = 15000;

export default function SmartRecorder({ word, exampleVideoUrl, onUpload, onCancel }: SmartRecorderProps) {
    const [recorderState, setRecorderState] = useState<RecorderState>("idle");
    const [timeLeft, setTimeLeft] = useState<number>(3); // Default to countdown start
    const [recordedUrl, setRecordedUrl] = useState<string | null>(null);

    const videoRef = useRef<HTMLVideoElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const mediaRecorderRef = useRef<MediaRecorder | null>(null);
    const chunksRef = useRef<Blob[]>([]);
    const recordedBlobRef = useRef<Blob | null>(null);
    const timerIntervalRef = useRef<NodeJS.Timeout | null>(null);
    const streamRef = useRef<MediaStream | null>(null);

    // --- Camera Management ---
    // Only active during these states
    const isCameraActive = ["idle", "countdown", "recording"].includes(recorderState);

    useEffect(() => {
        async function enableCamera() {
            if (!isCameraActive) return;

            // If we already have a stream and it's active, don't re-request
            if (streamRef.current && streamRef.current.active) return;

            try {
                const stream = await navigator.mediaDevices.getUserMedia({
                    video: {
                        width: { ideal: 1280 },
                        height: { ideal: 720 },
                        aspectRatio: { ideal: 16 / 9 },
                        facingMode: "user",
                    },
                    audio: false,
                });

                streamRef.current = stream;

                if (videoRef.current) {
                    videoRef.current.srcObject = stream;
                    videoRef.current.onloadedmetadata = () => {
                        videoRef.current?.play().catch(e => console.error("Play error:", e));
                    };
                }
            } catch (err) {
                console.error("Camera access denied:", err);
                alert("ต้องการสิทธิ์ในการเข้าถึงกล้อง");
            }
        }

        enableCamera();

        // Cleanup function
        return () => {
            if (!isCameraActive && streamRef.current) {
                streamRef.current.getTracks().forEach(track => track.stop());
                streamRef.current = null;
            }
        };
    }, [isCameraActive]);

    // Ensure video ref is attached if stream exists (handles re-renders)
    useEffect(() => {
        if (isCameraActive && videoRef.current && streamRef.current) {
            videoRef.current.srcObject = streamRef.current;
        }
    }, [isCameraActive, recorderState]);


    // --- Countdown Logic ---
    useEffect(() => {
        if (recorderState === "countdown") {
            setTimeLeft(3);
            const interval = setInterval(() => {
                setTimeLeft((prev) => {
                    const next = prev - 1;
                    if (next < 1) {
                        clearInterval(interval);
                        // Using timeout to push to next tick to avoid render clash
                        setTimeout(() => startRecording(), 0);
                    }
                    return next;
                });
            }, 1000);
            return () => clearInterval(interval);
        }
    }, [recorderState]);


    // --- Recording Logic ---

    // Helper for MIME types
    const getSupportedMimeType = () => {
        const types = [
            "video/webm;codecs=vp9",
            "video/webm;codecs=vp8",
            "video/webm",
            "video/mp4",
        ];
        for (const type of types) {
            if (MediaRecorder.isTypeSupported(type)) {
                return type;
            }
        }
        return "";
    };

    const startRecordingFlow = () => {
        setRecorderState("countdown");
    };

    const startRecording = () => {
        if (!videoRef.current || !videoRef.current.srcObject) {
            console.error("No stream available to record");
            setRecorderState("idle");
            return;
        }

        const stream = videoRef.current.srcObject as MediaStream;
        const mimeType = getSupportedMimeType();

        try {
            const options = mimeType ? { mimeType } : undefined;
            const mediaRecorder = new MediaRecorder(stream, options);

            mediaRecorderRef.current = mediaRecorder;
            chunksRef.current = [];

            mediaRecorder.ondataavailable = (event) => {
                if (event.data.size > 0) {
                    chunksRef.current.push(event.data);
                }
            };

            mediaRecorder.onstop = () => {
                const type = mimeType || "video/webm";
                const blob = new Blob(chunksRef.current, { type });
                recordedBlobRef.current = blob;
                const url = URL.createObjectURL(blob);
                setRecordedUrl(url);
                setRecorderState("review");

                // Stop camera explicitely for review mode
                if (streamRef.current) {
                    streamRef.current.getTracks().forEach(t => t.stop());
                    streamRef.current = null;
                }
            };

            mediaRecorder.start();
            setRecorderState("recording");

            // 15s Recording Timer
            setTimeLeft(15); // Start visual at 15

            if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);

            timerIntervalRef.current = setInterval(() => {
                setTimeLeft((prev) => {
                    const next = prev - 0.1;
                    if (next <= 0) {
                        if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
                        stopRecording();
                        return 0;
                    }
                    return next;
                });
            }, 100);

        } catch (err) {
            console.error("MediaRecorder error:", err);
            alert("ไม่สามารถเริ่มบันทึกได้");
            setRecorderState("idle");
        }
    };

    const stopRecording = () => {
        if (timerIntervalRef.current) {
            clearInterval(timerIntervalRef.current);
            timerIntervalRef.current = null;
        }
        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
            mediaRecorderRef.current.stop();
        }
    };

    const handleUpload = async () => {
        if (!recordedBlobRef.current) return;

        try {
            setRecorderState("uploading");
            await onUpload(recordedBlobRef.current, 15.0);
            setRecorderState("success");
        } catch (e) {
            console.error(e);
            alert("การอัปโหลดล้มเหลว");
            setRecorderState("review");
        }
    };

    const retake = () => {
        setRecordedUrl(null);
        recordedBlobRef.current = null;
        setRecorderState("idle");
    };

    // --- Rendering ---

    return (
        <div className="fixed inset-0 z-50 bg-black flex flex-col items-center justify-center text-white">
            {/* Header / Top Bar */}
            <div className="absolute top-0 w-full p-4 flex justify-between items-center z-10 bg-gradient-to-b from-black/60 to-transparent">
                <div className="flex items-center space-x-2">
                    <span className="bg-blue-600 px-3 py-1 rounded-full text-sm font-bold">เป้าหมาย: 15 วินาที</span>
                    <h1 className="text-xl font-bold">{word}</h1>
                </div>
                <button onClick={onCancel} className="p-2 bg-white/10 rounded-full hover:bg-white/20">
                    <X className="w-6 h-6" />
                </button>
            </div>

            {/* Main Content Area */}
            <div className="relative w-full h-full max-w-lg aspect-[9/16] md:aspect-video md:h-auto bg-gray-900 overflow-hidden shadow-2xl rounded-lg">

                {/* Idle State */}
                {recorderState === "idle" && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center z-20 bg-black/40 p-6 text-center">
                        {exampleVideoUrl && (
                            <div className="mb-4 w-full max-w-[200px] aspect-video bg-gray-800 rounded overflow-hidden mb-6">
                                {/* Placeholder for tutorial video */}
                                <div className="w-full h-full flex items-center justify-center text-xs text-gray-400">
                                    <Video className="w-8 h-8 mb-1" />
                                    <span>ดูตัวอย่าง</span>
                                </div>
                            </div>
                        )}

                        <div className="space-y-6">
                            <div className="flex flex-col items-center">
                                <div className="w-16 h-16 rounded-full border-4 border-dashed border-green-500 flex items-center justify-center mb-2">
                                    <div className="w-10 h-10 bg-green-500 rounded-full animate-pulse" />
                                </div>
                                <p className="text-lg font-medium">1. จัดท่าให้เห็นตัวบนชัดเจน</p>
                            </div>

                            <div className="flex flex-col items-center">
                                <p className="text-lg font-medium">2. รอนับถอยหลัง 3 วินาที</p>
                            </div>

                            <div className="flex flex-col items-center">
                                <p className="text-lg font-medium">3. ทำภาษามือ 15 วินาที</p>
                            </div>
                        </div>

                        <button
                            onClick={startRecordingFlow}
                            className="mt-8 px-8 py-4 bg-green-600 hover:bg-green-500 rounded-full text-xl font-bold flex items-center shadow-lg transition-transform transform active:scale-95"
                        >
                            เริ่มบันทึก
                        </button>
                    </div>
                )}

                {/* Countdown Overlay */}
                {recorderState === "countdown" && (
                    <div className="absolute inset-0 flex items-center justify-center z-30 bg-black/20 backdrop-blur-sm">
                        <div className="text-9xl font-black text-white animate-bounce">
                            {timeLeft}
                        </div>
                    </div>
                )}

                {/* Video Preview */}
                {recorderState !== "review" && recorderState !== "success" && (
                    <video
                        ref={videoRef}
                        className="w-full h-full object-cover mirror-mode" // Add CSS class for scaleX(-1) if needed
                        muted
                        playsInline
                    />
                )}

                {/* Recording Active UI */}
                {recorderState === "recording" && (
                    <div className="absolute top-4 right-4 z-20 flex flex-col items-end">
                        <div className="flex items-center space-x-2 mb-2">
                            <div className="w-4 h-4 bg-red-600 rounded-full animate-pulse" />
                            <span className="font-mono text-xl font-bold text-red-500">
                                {timeLeft.toFixed(1)} วินาที
                            </span>
                        </div>
                        {/* Progress Bar */}
                        <div className="w-48 h-2 bg-gray-700/50 rounded-full overflow-hidden">
                            <div
                                className="h-full bg-red-600 transition-all duration-100 ease-linear"
                                style={{ width: `${(timeLeft / 15) * 100}%` }}
                            />
                        </div>
                    </div>
                )}

                {/* Review Screen */}
                {recorderState === "review" && recordedUrl && (
                    <div className="absolute inset-0 z-20 bg-black flex flex-col">
                        <video src={recordedUrl} controls className="flex-1 w-full object-contain" />
                        <div className="p-6 bg-gray-900 flex justify-around items-center">
                            <button onClick={retake} className="flex flex-col items-center text-gray-400 hover:text-white">
                                <RefreshCcw className="w-8 h-8 mb-1" />
                                <span>บันทึกใหม่</span>
                            </button>
                            <button onClick={handleUpload} className="px-8 py-3 bg-blue-600 rounded-full font-bold flex items-center space-x-2 hover:bg-blue-500">
                                <Upload className="w-5 h-5" />
                                <span>ส่งวิดีโอ</span>
                            </button>
                        </div>
                    </div>
                )}

                {/* Success Screen */}
                {recorderState === "success" && (
                    <div className="absolute inset-0 z-30 bg-green-600 flex flex-col items-center justify-center p-8 text-center">
                        <CheckCircle className="w-24 h-24 text-white mb-6" />
                        <h2 className="text-3xl font-bold mb-2">ยอดเยี่ยม!</h2>
                        <p className="text-green-100 mb-8">ระบบได้รับวิดีโอของคุณแล้ว</p>
                        <button onClick={onCancel} className="px-8 py-3 bg-white text-green-700 rounded-full font-bold hover:bg-green-50">
                            ปิด
                        </button>
                    </div>
                )}

                {/* Uploading Overlay */}
                {recorderState === "uploading" && (
                    <div className="absolute inset-0 z-40 bg-black/80 flex flex-col items-center justify-center">
                        <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mb-4" />
                        <p className="text-xl font-bold">กำลังอัปโหลด...</p>
                    </div>
                )}

            </div>

            {/* MediaPipe Canvas Overlay (Hidden logic for now but structure is here) */}
            <canvas ref={canvasRef} className="absolute inset-0 pointer-events-none w-full h-full opacity-50" />

            <style jsx>{`
        .mirror-mode {
          transform: scaleX(-1);
        }
      `}</style>
        </div>
    );
}
