"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function RegisterPage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);

  const handleContinueWithEmail = () => {
    setIsLoading(true);
    setTimeout(() => {
      router.push("/register/email");
    }, 1000);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="bg-white rounded-xl shadow-lg w-full max-w-md p-6 relative">
        <button
          onClick={() => router.push("/")}
          className="absolute top-4 right-4 text-gray-500 hover:text-gray-800 text-2xl"
        >
          ×
        </button>

        {/* Başlık */}
        <h2 className="text-2xl font-bold mb-1">Semty'e hoşgeldiniz</h2>
        <p className="text-gray-600 mb-6">Hesabınızı oluşturunuz</p>

        {/* Apple */}
        <button className="w-full border border-[rgb(215,215,215)] rounded-[5px] py-2 mb-2 flex items-center justify-center gap-2 hover:bg-gray-100 font-medium">
           Apple ile devam et
        </button>

        {/* Google */}
        <button className="w-full border border-[rgb(215,215,215)] rounded-[5px] py-2 mb-2 flex items-center justify-center gap-2 hover:bg-gray-100 font-medium">
          🔵 Google ile devam et
        </button>

        {/* Email */}
        <button
          onClick={handleContinueWithEmail}
          disabled={isLoading}
          className="w-full border border-[rgb(215,215,215)] rounded-[5px] py-2 flex items-center justify-center gap-2 hover:bg-gray-100 font-medium"
        >
          ✉️ E-posta ile devam et
        </button>

        <Link 
            href="/login" 
            className="flex items-center mt-2.5 justify-center text-indigo-600 hover:underline font-medium"
        >
            Hesabınız var mı? Giriş Yap
        </Link>

        <p className="text-xs text-center text-gray-500 mt-6">
            Hesabınızı oluşturduğunuzda, Semty'nin{" "}
            <a href="#" className="underline text-indigo-600">
                hizmet şartları
            </a>{" "}
            and{" "}
            <a href="#" className="underline text-indigo-600">
                gizlilik politikası
            </a>
            {" "}kabul etmiş olursunuz.
        </p>
      </div>
    </div>
  );
}
