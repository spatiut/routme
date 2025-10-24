'use client';

import { useEffect, useState } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import api from '@/lib/api';
type Props = {
  locked: boolean;
  pending: boolean;
  onSuccess: () => void;
};

export default function LicenseForm({ locked, pending, onSuccess }: Props) {
  const [frontFile, setFrontFile] = useState<File | null>(null);
  const [backFile, setBackFile] = useState<File | null>(null);
  const [frontPreview, setFrontPreview] = useState<string | null>(null);
  const [backPreview, setBackPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // 🔄 Preview URL'leri temizle
  useEffect(() => {
    return () => {
      if (frontPreview) URL.revokeObjectURL(frontPreview);
      if (backPreview) URL.revokeObjectURL(backPreview);
    };
  }, [frontPreview, backPreview]);

  const handleFrontChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    if (file) {
      if (frontPreview) URL.revokeObjectURL(frontPreview);
      setFrontPreview(URL.createObjectURL(file));
      setFrontFile(file);
    }
  };

  const handleBackChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    if (file) {
      if (backPreview) URL.revokeObjectURL(backPreview);
      setBackPreview(URL.createObjectURL(file));
      setBackFile(file);
    }
  };

  const disabled = locked || pending || loading;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!frontFile || !backFile) {
      toast.error('Her iki yüzü de yüklemelisiniz.');
      return;
    }

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('files', frontFile);
      formData.append('files', backFile);

      await api.patch(
        '/user-profile/submit-driver-license',
        formData,
        {
          headers: { 'Content-Type': 'multipart/form-data' },
          withCredentials: true,
        }
      );

      toast.success('Ehliyet belgeleri gönderildi.');
      onSuccess();
    } catch (err: any) {
      toast.error('Gönderim başarısız.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">

      {/* Ön Yüz */}
      <div className="flex flex-row gap-2 items-center">
        {/* Sol: Dosya inputu */}
        <div className="flex flex-col min-w-[240px] h-fit border border-gray-200 rounded-md">
          <label className="block font-medium px-3 py-2 bg-gray-100">Ehliyet Ön Yüz</label>
          <label className="flex items-center justify-center px-3 py-3 h-full text-sm cursor-pointer text-indigo-700 hover:underline">
            {frontFile?.name || 'Dosya seç (JPEG veya PNG)'}
            <input
              type="file"
              accept="image/*"
              disabled={disabled}
              onChange={handleFrontChange}
              required
              className="hidden"
            />
          </label>
        </div>

        {/* Sağ: Preview kutusu ortalanmış */}
        <div className="w-40 h-28 border-2 border-dashed border-gray-300 rounded bg-gray-50 flex items-center justify-center mx-auto">
          {frontPreview ? (
            <img
              src={frontPreview}
              alt="Ön Yüz"
              className="max-h-full max-w-full object-contain block"
            />
          ) : (
            <span className="text-xs text-gray-400">Önizleme</span>
          )}
        </div>
      </div>

      {/* Arka Yüz */}
      <div className="flex flex-row gap-2 items-center">
        {/* Sol: Dosya inputu */}
        <div className="flex flex-col min-w-[240px] h-fit border border-gray-200 rounded-md">
          <label className="block font-medium px-3 py-2 bg-gray-100">Ehliyet Arka Yüz</label>
          <label className="flex items-center justify-center px-3 py-3 h-full text-sm cursor-pointer text-indigo-700 hover:underline">
            {backFile?.name || 'Dosya seç (JPEG veya PNG)'}
            <input
              type="file"
              accept="image/*"
              disabled={disabled}
              onChange={handleBackChange}
              required
              className="hidden"
            />
          </label>
        </div>

        {/* Sağ: Preview kutusu ortalanmış */}
        <div className="w-40 h-28 border-2 border-dashed border-gray-300 rounded bg-gray-50 flex items-center justify-center mx-auto">
          {backPreview ? (
            <img
              src={backPreview}
              alt="Arka Yüz"
              className="max-h-full max-w-full object-contain block"
            />
          ) : (
            <span className="text-xs text-gray-400">Önizleme</span>
          )}
        </div>
      </div>

      {pending && (
        <div className="text-sm text-blue-600 font-medium">
          Ehliyet doğrulamanız inceleniyor. Lütfen onay süreci tamamlanana kadar bekleyin.
        </div>
      )}

      <button
        type="submit"
        disabled={disabled}
        className="bg-indigo-600 text-white px-4 py-2 rounded hover:bg-indigo-700 transition"
      >
        {loading ? 'Yükleniyor...' : locked ? 'Tamamlandı' : 'Gönder'}
      </button>
    </form>
  );
}