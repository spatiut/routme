"use client";

import { useEffect, useRef, useState } from "react";
import api from "@/lib/api";
import { useRouter } from "next/navigation";
import { toast } from "react-hot-toast";
import PolicyModal from "@/components/modals/policymodal";

type Props = {
  onClose: () => void;
};

export default function RegisterWithEmailModal({ onClose }: Props) {
  const modalRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const [firstName, setFirstName] = useState("");
  const [middleName, setMiddleName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string; server?: string; firstName?: string; lastName?: string; isPolicyAccepted?: string }>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isPolicyAccepted, setIsPolicyAccepted] = useState(false);
  const [showPolicyModal, setShowPolicyModal] = useState(false);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (showPolicyModal) return;
      if (modalRef.current && !modalRef.current.contains(event.target as Node)) {
        onClose();
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [onClose, showPolicyModal]);

  const validateForm = () => {
    const newErrors: { email?: string; password?: string; firstName?: string; lastName?: string; isPolicyAccepted?: string } = {};
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!firstName.trim()) newErrors.firstName = "Adınızı giriniz.";
    if (!lastName.trim()) newErrors.lastName = "Soyadınızı giriniz.";
    if (!emailRegex.test(email)) newErrors.email = "Geçerli bir e-posta adresi giriniz.";
    if (password.length < 6) newErrors.password = "Şifre en az 6 karakter olmalıdır.";
    if (!isPolicyAccepted) newErrors.isPolicyAccepted = "KVKK ve Gizlilik Politikası onayı gereklidir.";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;
    if (!isPolicyAccepted) {
      toast.error("KVKK ve Gizlilik Politikası onayı gereklidir.");
      return;
    }
    setIsSubmitting(true);
    setErrors({});
    try {
      await api.post("/auth/register", {
        email,
        password,
        firstName,
        middleName,
        lastName,
        isPolicyAccepted,
      });
      sessionStorage.setItem("cameFromRegister", "1");
      sessionStorage.setItem("registerEmail", email);
      onClose();
      router.push("/register/success");
    } catch (err: any) {
      const message = err.response?.data?.message || "Kayıt sırasında bir hata oluştu.";
      setErrors({ server: message });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      {showPolicyModal && (
        <PolicyModal onClose={() => setShowPolicyModal(false)} />
      )}
      <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center">
        <div ref={modalRef} className="bg-white w-full max-w-md rounded-xl p-6 relative shadow-xl">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 text-gray-500 hover:text-gray-700 text-2xl font-semibold"
          >
            ×
          </button>
          <h2 className="text-2xl font-bold mb-1">E-posta ile kayıt</h2>
          <p className="text-sm text-gray-600 mb-6">Lütfen bilgilerinizi giriniz</p>
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Inputlar */}
            <input type="text" placeholder="Adınız" value={firstName} onChange={(e) => setFirstName(e.target.value)} className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm" disabled={isSubmitting} />
            <input type="text" placeholder="İkinci Adınız (Opsiyonel)" value={middleName} onChange={(e) => setMiddleName(e.target.value)} className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm" disabled={isSubmitting} />
            <input type="text" placeholder="Soyadınız" value={lastName} onChange={(e) => setLastName(e.target.value)} className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm" disabled={isSubmitting} />
            <input type="email" placeholder="E-posta" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm" disabled={isSubmitting} />
            <div className="relative">
              <input type={showPassword ? "text" : "password"} placeholder="Şifre (min. 6 karakter)" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm pr-10" disabled={isSubmitting} />
              <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-2.5 text-xs text-gray-600 hover:text-black">
                {showPassword ? "Gizle" : "Göster"}
              </button>
            </div>
            {/* KVKK kutusu */}
            <div className="text-sm text-gray-700">
              <label className="flex items-start gap-2">
                <input type="checkbox" checked={isPolicyAccepted} onChange={(e) => setIsPolicyAccepted(e.target.checked)} className="mt-1" />
                <span>
                  KVKK ve{' '}
                  <button type="button" onClick={() => setShowPolicyModal(true)} className="underline text-indigo-600">
                    Gizlilik Politikası’nı
                  </button>{' '}okudum ve kabul ediyorum.
                </span>
              </label>
              {errors.isPolicyAccepted && <p className="text-red-500 text-sm mt-1">{errors.isPolicyAccepted}</p>}
            </div>
            {errors.server && <p className="text-red-600 text-sm">{errors.server}</p>}
            <button type="submit" disabled={isSubmitting} className={`w-full py-2 rounded-md font-medium text-white transition ${isSubmitting ? "bg-indigo-300 cursor-not-allowed" : "bg-indigo-600 hover:bg-indigo-700"}`}>
              {isSubmitting ? "Kaydediliyor..." : "Kaydol"}
            </button>
          </form>
        </div>
      </div>
    </>
  );
}
