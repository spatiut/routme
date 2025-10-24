"use client";

import { useEffect, useRef } from "react";

type Props = {
    onClose: () => void;
    onSwitchToLogin?: () => void;
    onContinueWithEmail?: () => void;
};

export default function RegisterModal({ onClose, onSwitchToLogin , onContinueWithEmail}: Props) {
    const modalRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
        if (modalRef.current && !modalRef.current.contains(event.target as Node)) {
            onClose();
        }
        };

        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, [onClose]);

    return (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center">
            <div
                ref={modalRef}
                className="bg-white w-full max-w-md rounded-xl p-6 relative shadow-xl"
            >
                {/* Kapatma butonu */}
                <button
                onClick={onClose}
                className="absolute top-4 right-4 text-gray-500 hover:text-gray-700 text-2xl font-semibold"
                >
                ×
                </button>

                <h2 className="text-2xl font-bold mb-1">Semty'ye Hoş Geldiniz</h2>
                <p className="text-sm text-gray-600 mb-6">Hesabınızı oluşturunuz</p>

                <div className="space-y-3 mb-6">
                    <button className="w-full border border-[rgb(200,200,200)] rounded-lg py-2 flex items-center justify-center gap-2 hover:bg-gray-200">
                         Apple ile devam et
                    </button>
                    <button className="w-full border border-[rgb(200,200,200)] rounded-lg py-2 flex items-center justify-center gap-2 hover:bg-gray-200">
                        <span className="text-lg">🔵</span> Google ile devam et
                    </button>
                    <button 
                        onClick={() => {
                            onContinueWithEmail?.();
                            onClose();
                        }}
                        className="w-full border border-[rgb(200,200,200)] rounded-lg py-2 flex items-center justify-center gap-2 hover:bg-gray-200">
                        ✉️ E-posta ile devam et
                    </button>
                </div>

                {/* Girişe geçiş */}
                <div className="text-center mt-4">
                    <button
                        onClick={onSwitchToLogin}
                        className="text-indigo-600 hover:underline font-medium text-sm cursor-pointer"
                    >
                        Hesabın var mı?{" "}Giriş Yap
                    </button>
                </div>

                <p className="text-xs text-center text-gray-500 mt-6">
                    Hesabınızı oluşturduğunuzda, Semty'nin{" "}
                    <a href="#" className="underline text-indigo-600">hizmet şartları</a> ve{" "}
                    <a href="#" className="underline text-indigo-600">gizlilik politikası</a> kabul etmiş olursunuz.
                </p>
            </div>
        </div>
    );
}
