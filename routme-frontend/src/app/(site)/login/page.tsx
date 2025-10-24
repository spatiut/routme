'use client';

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import api from "@/lib/api";
import { useAuth } from "@/context/authcontext";
import toast from "react-hot-toast";
export default function LoginPage() {
  const router = useRouter();
  const { setUser } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [emailError, setEmailError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showResend, setShowResend] = useState(false);
  const [resendStatus, setResendStatus] = useState<"idle" | "success" | "error">("idle");
  const [resendMessage, setResendMessage] = useState("");
  const [cooldown, setCooldown] = useState(0);

  const validateEmail = (email: string) => {
    if (!email.trim()) return "E-posta boş bırakılamaz.";
    if (/\s/.test(email)) return "E-posta boşluk içeremez.";
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) return "Geçerli bir e-posta adresi giriniz.";
    return null;
  };
  
  const validatePassword = (password: string) => {
    if (!password.trim()) return "Şifre boş bırakılamaz.";
    if (/\s/.test(password)) return "Şifre boşluk içeremez.";
    if (password.length < 6) return "Şifre en az 6 karakter olmalıdır.";
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setEmailError("");
    setShowResend(false);
    setResendMessage("");
    
    const emailError = validateEmail(email);
    const passwordError = validatePassword(password);

    if (emailError) {
      toast.error(emailError);
      return;
    }

    if (passwordError) {
      toast.error(passwordError);
      return;
    }
  
    try {
      setLoading(true);
      const response = await api.post("/auth/login", { email, password });
      const { user } = response.data.data;
      localStorage.setItem('isLoggedIn', 'true');
      setUser(user);
  
      if (user.role === 'admin' || user.role === 'superadmin') {
        router.push('/admin/dashboard');
      } else if (user.isHost) {
        router.push('/host/dashboard');
      } else if (user.isRenter) {
        router.push('/profile');
      } else {
        router.push('/');
      }
    } catch (err: any) {
      const message = err.response?.data?.message || "Giriş sırasında bir hata oluştu.";
  
      if (message === "E-postanızı doğrulamalısınız.") {
        setShowResend(true);
      } else {
        toast.error(message);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (cooldown > 0) return;
  
    setResendStatus("idle");
    setResendMessage("");
  
    try {
      const res = await api.post("/auth/resend-verification", { email });
      setResendStatus("success");
      setResendMessage(res.data.data.message);
  
      setCooldown(60);
      const interval = setInterval(() => {
        setCooldown((prev) => {
          if (prev <= 1) {
            clearInterval(interval);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } catch (err: any) {
      setResendStatus("error");
      setResendMessage(err.response?.data?.message || "Link gönderilemedi.");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="bg-white rounded-xl shadow-lg w-full max-w-md p-6 relative">
        <h2 className="text-2xl font-bold mb-4">Giriş Yap</h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Email</label>
            <input
              type="email"
              placeholder="example@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className={`w-full border rounded px-3 py-2 focus:outline-none focus:ring-2 ${
                emailError ? "border-red-500 focus:ring-red-500" : "focus:ring-indigo-500"
              }`}
            />
            {emailError && <p className="text-sm text-red-600 mt-1">{emailError}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Şifre</label>
            <input
              type="password"
              placeholder="********"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full border rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="mb-4">
            <button
              onClick={() => router.push("/forgot-password")}
              type="button"
              className="text-indigo-600 hover:underline font-medium text-sm cursor-pointer"
            >
              Şifremi unuttum
            </button>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2 rounded"
          >
            {loading ? "Giriş yapılıyor..." : "Devam Et"}
          </button>
        </form>

        {showResend && (
          <div className="mt-6 text-center text-sm text-red-600">
            <p className="mb-2">E-postanızı doğrulamanız gerekiyor.</p>
            <button
              onClick={handleResend}
              disabled={cooldown > 0}
              className={`${cooldown > 0 ? 'opacity-50 cursor-not-allowed' : 'text-indigo-600 border rounded-md px-2 py-1 hover:underline font-medium hover:bg-indigo-50'}`}
            >
              {cooldown > 0 ? `🔁 ${cooldown} saniye sonra tekrar gönder` : '🔁 Doğrulama linkini tekrar gönder'}
            </button>
            {resendMessage && (
              <p className={`mt-2 ${resendStatus === "success" ? "text-green-600" : "text-red-600"}`}>
                {resendMessage}
              </p>
            )}
          </div>
        )}

        <div className="my-4 text-center text-sm text-gray-500">veya</div>

        <div className="space-y-2">
          <button className="w-full border rounded py-2 flex items-center justify-center gap-2 hover:bg-gray-100">
            ✉️ E-posta ile devam et
          </button>
          <button className="w-full border rounded py-2 flex items-center justify-center gap-2 hover:bg-gray-100">
             Apple ile devam et
          </button>
          <button className="w-full border rounded py-2 flex items-center justify-center gap-2 hover:bg-gray-100">
            🔵 Google ile devam et
          </button>
        </div>

        <Link
          href="/register"
          className="flex text-indigo-600 hover:underline font-medium text-sm items-center justify-center mt-2.5 cursor-pointer"
        >
          Hesabın yok mu? Kaydol
        </Link>
      </div>
    </div>
  );
}
