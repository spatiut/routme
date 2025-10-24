"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import api from "@/lib/api";

export default function RegisterSuccessPage() {
  const router = useRouter();
  const [authorized, setAuthorized] = useState<null | boolean>(null);
  const [email, setEmail] = useState("");
  const [resendStatus, setResendStatus] = useState<"idle" | "success" | "error">("idle");
  const [resendMessage, setResendMessage] = useState("");

    useEffect(() => {
        if (typeof window === "undefined") return;
    
        const cameFromRegister = sessionStorage.getItem("cameFromRegister");
        const savedEmail = sessionStorage.getItem("registerEmail");
    
        console.log("📦 cameFromRegister:", cameFromRegister);
        console.log("📨 registerEmail:", savedEmail);
    
        if (cameFromRegister) {
            setAuthorized(true);
            sessionStorage.removeItem("cameFromRegister");
        }
    
        sessionStorage.removeItem("cameFromRegister");
        setAuthorized(true);
    
        if (savedEmail) {
        setEmail(savedEmail);
        }
    
        const timeout = setTimeout(() => {
        router.push("/");
        sessionStorage.removeItem("registerEmail");
        }, 180000);
    
        return () => clearTimeout(timeout);
    }, [router]);

    // ✅ Router yönlendirmesini render dışında yap
    useEffect(() => {
        if (authorized === false) {
        router.replace("/");
        }
    }, [authorized, router]);

    const handleResend = async () => {
        setResendStatus("idle");
        setResendMessage("");

        try {
        const res = await api.post("/auth/resend-verification", { email });
        setResendStatus("success");
        setResendMessage(res.data.data.message);
        } catch (err: any) {
        setResendStatus("error");
        setResendMessage(
            err.response?.data?.message || "Tekrar gönderme sırasında bir hata oluştu."
        );
        }
    };

    if (authorized === null) return null;

    return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
          <div className="bg-white rounded-xl shadow-lg w-full max-w-md p-6 text-center">
            <h1 className="text-2xl font-bold text-indigo-600 mb-3">Kayıt Başarılı!</h1>
            <p className="text-gray-700 mb-6">
              📩 E-posta adresinize bir doğrulama linki gönderildi. Lütfen kontrol ediniz.
            </p>
      
            {/* 🔁 Tekrar Gönder */}
            <div className="mt-4 space-y-3">
              <input
                type="email"
                placeholder="E-posta adresiniz"
                readOnly
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm bg-gray-100 cursor-not-allowed"
              />
              <button
                onClick={handleResend}
                disabled={resendStatus === "success"}
                className={`w-full py-2 rounded-md text-sm font-medium transition ${
                  resendStatus === "success"
                    ? "bg-green-100 text-green-700 cursor-not-allowed"
                    : "bg-indigo-600 text-white hover:bg-indigo-700"
                }`}
              >
                🔁 Linki tekrar gönder
              </button>
      
              {resendMessage && (
                <p
                  className={`text-sm ${
                    resendStatus === "success" ? "text-green-600" : "text-red-600"
                  }`}
                >
                  {resendMessage}
                </p>
              )}
      
              {/* 📩 Farklı e-posta ile tekrar dene */}
              {resendStatus !== "success" && (
                <button
                  onClick={() => {
                    sessionStorage.removeItem("registerEmail");
                    router.push("/register/email");
                  }}
                  className="text-sm text-gray-500 hover:underline"
                >
                  📩 Farklı bir e-posta ile tekrar dene
                </button>
              )}
            </div>
      
            <button
              onClick={() => router.push("/")}
              className="mt-6 text-sm text-indigo-600 hover:underline"
            >
              Ana sayfaya dön
            </button>
          </div>
        </div>
    );
}