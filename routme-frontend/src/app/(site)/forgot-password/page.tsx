"use client";

import { useState, useEffect } from "react";
import api from "@/lib/api";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (cooldown <= 0) return;
    const interval = setInterval(() => setCooldown((c) => c - 1), 1000);
    return () => clearInterval(interval);
  }, [cooldown]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);

    try {
      setLoading(true);

      await api.post("/auth/forgot-password", { email });

      setMessage("Eğer e-posta adresiniz sistemde kayıtlıysa, size şifre sıfırlama bağlantısı gönderilecektir.");
      setCooldown(120); // ⏳ 2 dakika
    } catch (err) {
      setMessage("Bir hata oluştu. Lütfen daha sonra tekrar deneyin.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="bg-white rounded-xl shadow-lg w-full max-w-md p-6 text-center">
        <h1 className="text-2xl font-bold mb-4 text-indigo-600">Şifremi Unuttum</h1>
        <p className="text-sm text-gray-600 mb-6">
          Kayıtlı e-posta adresinizi girin, size şifre sıfırlama bağlantısı gönderelim.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="email"
            placeholder="E-posta adresiniz"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
            disabled={loading || cooldown > 0}
          />

          <button
            type="submit"
            disabled={loading || cooldown > 0}
            className={`w-full py-2 rounded-md font-medium text-white transition ${
              cooldown > 0
                ? "bg-gray-400 cursor-not-allowed"
                : "bg-indigo-600 hover:bg-indigo-700"
            }`}
          >
            {cooldown > 0 ? `Tekrar göndermek için ${cooldown}s` : "Şifre Sıfırlama Linki Gönder"}
          </button>
        </form>

        {message && (
          <p className="mt-4 text-sm text-gray-700">{message}</p>
        )}
      </div>
    </div>
  );
}