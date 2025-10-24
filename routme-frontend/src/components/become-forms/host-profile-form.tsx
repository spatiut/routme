'use client';

import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api from '@/lib/api';

type Props = {
  locked: boolean;
  onSuccess: () => void;
};

export default function HostProfileForm({ locked, onSuccess }: Props) {
  const [hostName, setHostName] = useState('');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const disabled = locked || loading;

  useEffect(() => {
    return () => {
      if (photoPreview) URL.revokeObjectURL(photoPreview);
    };
  }, [photoPreview]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setPhotoFile(file);
    if (file) {
      if (photoPreview) URL.revokeObjectURL(photoPreview);
      setPhotoPreview(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hostName || !photoFile) {
      toast.error('Lütfen tüm alanları doldurun.');
      return;
    }

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('hostName', hostName);
      formData.append('profilePhoto', photoFile);

      await api.patch(
        `/user-profile/update-host-profile-basic-info`,
        formData,
        {
          headers: { 'Content-Type': 'multipart/form-data' },
          withCredentials: true,
        }
      );

      toast.success('Profil bilgileri güncellendi.');
      onSuccess();
    } catch (err: any) {
      toast.error('Gönderim başarısız.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Profil adı */}
      <div className="flex flex-col border border-gray-200 rounded-md">
        <label className="block font-medium px-3 py-2 bg-gray-100">Profil Adı</label>
        <input
          type="text"
          value={hostName}
          onChange={(e) => setHostName(e.target.value)}
          disabled={disabled}
          required
          className="px-3 py-2"
        />
      </div>

      {/* Profil fotoğrafı + önizleme */}
      <div className="flex gap-2 items-center">
        {/* Sol: input kutusu */}
        <div className="flex flex-col min-w-[240px] border border-gray-200 rounded-md">
          <label className="block font-medium px-3 py-2 bg-gray-100">Profil Fotoğrafı</label>
          <label className="flex items-center justify-center px-3 py-3 h-full text-sm cursor-pointer text-indigo-700 hover:underline">
            {photoFile?.name || 'Dosya seç (JPEG veya PNG)'}
            <input
              type="file"
              accept="image/*"
              disabled={disabled}
              onChange={handleFileChange}
              className="hidden"
              required
            />
          </label>
        </div>

        {/* Sağ: preview kutusu */}
        <div className="flex-1 flex justify-center items-center">
          <div className="w-40 h-28 border-2 border-dashed border-gray-300 rounded bg-gray-50 flex items-center justify-center">
            {photoPreview ? (
              <img
                src={photoPreview}
                alt="Önizleme"
                className="max-h-full max-w-full object-contain rounded"
              />
            ) : (
              <span className="text-xs text-gray-400">Önizleme</span>
            )}
          </div>
        </div>
      </div>

      {/* Buton */}
      <button
        type="submit"
        disabled={disabled}
        className="bg-indigo-600 text-white px-4 py-2 rounded hover:bg-indigo-700 transition"
      >
        {loading ? 'Gönderiliyor...' : locked ? 'Tamamlandı' : 'Gönder'}
      </button>
    </form>
  );
}