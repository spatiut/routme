"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/authcontext";
import api from "@/lib/api";
import toast from "react-hot-toast";
type Props = {
  onClose: () => void;
  onSwitchToRegister?: () => void;
};

export default function LoginModal({ onClose, onSwitchToRegister }: Props) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const modalRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const { setUser } = useAuth(); 
  const [showVerification, setShowVerification] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [resendMessage, setResendMessage] = useState("");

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

  useEffect(() => {
    if (resendCooldown <= 0) return;
  
    const interval = setInterval(() => {
      setResendCooldown((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        modalRef.current &&
        !modalRef.current.contains(event.target as Node)
      ) {
        onClose();
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [onClose]);

  const handleLogin = async () => {
    setLoading(true);
    setError("");
    setResendMessage("");
  
    const emailError = validateEmail(email);
    const passwordError = validatePassword(password);
  
    if (emailError) {
      toast.error(emailError);
      setLoading(false);
      return;
    }
  
    if (passwordError) {
      toast.error(passwordError);
      setLoading(false);
      return;
    }
  
    try {
      const res = await api.post("/auth/login", { email, password });
      console.log('Login API Response:', res.data);
  
      const { user } = res.data.data;
  
      localStorage.setItem('isLoggedIn', 'true');
      setUser(user);
      onClose(); // modalı kapat
  
      // ✅ Policy kontrolü: eğer onaylamamışsa yönlendir
      if (!user.isPolicyAccepted) {
        //router.push('/policy/accept');
        return;
      }
  
      // ✅ Rol bazlı yönlendirme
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
      const msg = err?.response?.data?.message || "E-posta veya şifre hatalı!";
  
      if (msg === "E-postanızı doğrulamalısınız.") {
        setShowVerification(true);
        setResendCooldown(0);
        sessionStorage.setItem("registerEmail", email);
        return;
      }
  
      setError(msg);
      console.error("Login error:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    const emailToSend = sessionStorage.getItem("registerEmail");
    if (!emailToSend) return;
  
    try {
      await api.post("/auth/resend-verification", { email: emailToSend });
      setResendMessage("Doğrulama linki gönderildi!");
      setResendCooldown(60);
    } catch {
      setResendMessage("Link gönderilemedi. Lütfen tekrar deneyin.");
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center">
      <div
        ref={modalRef}
        className="bg-white rounded-xl w-full max-w-md p-6 relative shadow-lg"
      >
        <button
          onClick={onClose}
          className="absolute right-4 top-4 text-gray-400 hover:text-gray-600 text-2xl font-semibold"
        >
          ×
        </button>

        <h2 className="text-xl font-bold mb-6">Giriş Yap</h2>

        <div className="mb-4">
          <label className="block text-sm font-medium mb-1">Email</label>
          <input
            type="email"
            placeholder="example@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full border border-[rgb(200,200,200)] rounded-[5px] px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            required
          />
        </div>

        <div className="mb-4">
          <label className="block text-sm font-medium mb-1">Şifre</label>
          <input
            type="password"
            placeholder="********"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full border border-[rgb(200,200,200)] rounded-[5px] px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            required
          />
        </div>

        {error && <p className="text-red-600 text-sm mb-4">{error}</p>}

        <div className="mb-4">
          <button
            onClick={() => {
              onClose();
              router.push('/forgot-password');
            }}
            className="text-indigo-600 hover:underline font-medium text-sm cursor-pointer"
            type="button"
          >
            Şifremi unuttum
          </button>
        </div>

        <button
          onClick={handleLogin}
          disabled={loading}
          className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2 rounded-[5px]"
        >
          {loading ? "Giriş yapılıyor..." : "Devam Et"}
        </button>

        {showVerification && (
          <div className="mt-4 space-y-2">
            <p className="text-sm mb-2">
              📩 Bu e-posta adresine henüz doğrulama yapılmamış. Lütfen e-postanı kontrol edin veya tekrar gönderin.
            </p>
            
            <button
              onClick={handleResend}
              disabled={resendCooldown > 0}
              className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-md disabled:opacity-50 disabled:cursor-not-allowed"
            >
              🔁 Doğrulama linkini tekrar gönder {resendCooldown > 0 && `(${resendCooldown})`}
            </button>
            {resendMessage && (
              <p className="text-sm text-center mt-2 text-gray-700">{resendMessage}</p>
            )}
          </div>
        )}

        <div className="my-4 text-center text-sm text-gray-500">veya</div>

        <div className="space-y-2">
          <button className="w-full border border-[rgb(200,200,200)] rounded-[5px] py-2 hover:bg-gray-200">
            📧 E-posta ile devam et
          </button>
          <button className="w-full border border-[rgb(200,200,200)] rounded-[5px] py-2 hover:bg-gray-200">
             Apple ile devam et
          </button>
          <button className="w-full border border-[rgb(200,200,200)] rounded-[5px] py-2 hover:bg-gray-200">
            🔵 Google ile devam et
          </button>
        </div>

        <div className="text-center mt-4">
          <button
            onClick={onSwitchToRegister}
            className="text-indigo-600 hover:underline font-medium text-sm cursor-pointer"
          >
            Hesabın yok mu? Kaydol
          </button>
        </div>
      </div>
    </div>
  );
}