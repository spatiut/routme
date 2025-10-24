'use client';

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/authcontext";
import api from "@/lib/api";

export default function RegisterWithEmailPage() {
  const router = useRouter();
  const { setUser } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [middleName, setMiddleName] = useState('');
  const [lastName, setLastName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string; server?: string }>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validateForm = () => {
    const newErrors: { email?: string; password?: string; firstName?: string; lastName?: string } = {};
  
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!firstName.trim()) {
      newErrors.firstName = "Adınızı giriniz.";
    }
    if (!lastName.trim()) {
      newErrors.lastName = "Soyadınızı giriniz.";
    }
    if (!emailRegex.test(email)) {
      newErrors.email = "Geçerli bir e-posta adresi giriniz.";
    }
    if (password.length < 6) {
      newErrors.password = "Şifre en az 6 karakter olmalıdır.";
    }
  
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;
  
    setIsSubmitting(true);
    setErrors({});
  
    try {
      await api.post('/auth/register', {
        email,
        password,
        firstName,
        middleName,
        lastName,
      });
    
      console.log("✅ sessionStorage kayıt ediliyor");
      sessionStorage.setItem('cameFromRegister', '1');
      sessionStorage.setItem('registerEmail', email);
    
      console.log("➡️ Yönlendirme yapılıyor");
      router.push('/register/success');
    } catch (err: any) {
      const message = err.response?.data?.message || 'Kayıt sırasında bir hata oluştu.';
    
      if (message.includes('Zaten doğrulama bekliyorsunuz')) {
        setErrors({ email: message });
      } else if (message.includes('Bu e-posta adresi zaten kullanılıyor')) {
        setErrors({ email: message });
      } else {
        setErrors({ server: message });
      }
    } finally {
      setIsSubmitting(false);
    }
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

        <h2 className="text-2xl font-bold mb-1">E-posta ile kayıt</h2>
        <p className="text-gray-600 mb-6">Lütfen bilgilerinizi giriniz</p>

        <form onSubmit={handleSubmit} className="space-y-4">

          {/* Ad */}
          <div>
            <input
              type="text"
              placeholder="Adınız"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
              disabled={isSubmitting}
              required
            />
          </div>

          <div>
            <input
              type="text"
              placeholder="İkinci Adınız (Opsiyonel)"
              value={middleName}
              onChange={(e) => setMiddleName(e.target.value)}
              className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
              disabled={isSubmitting}
            />
          </div>

          {/* Soyad */}
          <div>
            <input
              type="text"
              placeholder="Soyadınız"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
              disabled={isSubmitting}
              required
            />
          </div>

          {/* E-Posta */}
          <div>
            <input
              type="email"
              placeholder="E-posta"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
              disabled={isSubmitting}
              required
            />
            {errors.email && (
              <p className="text-red-500 text-sm mt-1">{errors.email}</p>
            )}
          </div>

          {/* Şifre */}
          <div className="relative">
            <input
              type={showPassword ? "text" : "password"}
              placeholder="Şifre (min. 6 karakter)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm pr-10"
              disabled={isSubmitting}
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-2.5 text-xs text-gray-600 hover:text-black"
            >
              {showPassword ? "Gizle" : "Göster"}
            </button>
            {errors.password && (
              <p className="text-red-500 text-sm mt-1">{errors.password}</p>
            )}
          </div>

          {/* Hata mesajı */}
          {errors.server && (
            <p className="text-red-600 text-sm mt-2">{errors.server}</p>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={isSubmitting}
            className={`w-full py-2 rounded-md font-medium text-white transition ${
              isSubmitting
                ? "bg-indigo-300 cursor-not-allowed"
                : "bg-indigo-600 hover:bg-indigo-700"
            }`}
          >
            {isSubmitting ? "Kaydediliyor..." : "Kaydol"}
          </button>
        </form>
      </div>
    </div>
  );
}