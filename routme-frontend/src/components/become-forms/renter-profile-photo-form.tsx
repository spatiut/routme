'use client';

import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api from '@/lib/api';

type Props = {
  locked: boolean;
  onSuccess: () => void;
};

export default function RenterProfilePhotoForm({ locked, onSuccess }: Props) {
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!photoFile) {
      toast.error('Lütfen bir profil fotoğrafı yükleyin.');
      return;
    }

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('file', photoFile);

      await api.patch(
        '/user-profile/update-renter-profile-photo',
        formData,
        {
          headers: { 'Content-Type': 'multipart/form-data' },
          withCredentials: true,
        }
      );

      toast.success('Profil fotoğrafı yüklendi.');
      onSuccess();
    } catch (err: any) {
      toast.error('Gönderim başarısız.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Profil fotoğrafı input + preview kutusu */}
      <div className="flex flex-row gap-2 items-center">
        {/* Sol: Dosya inputu kutusu */}
        <div className="flex flex-col min-w-[240px] border border-gray-200 rounded-md">
          <label className="block font-medium px-3 py-2 bg-gray-100">Profil Fotoğrafı</label>
          <label className="flex items-center justify-center px-3 py-3 h-full text-sm cursor-pointer text-indigo-700 hover:underline">
            {photoFile?.name || 'Dosya seç (JPEG veya PNG)'}
            <input
              type="file"
              accept="image/*"
              disabled={locked || loading}
              onChange={(e) => {
                const file = e.target.files?.[0] || null;
                setPhotoFile(file);
                if (file) {
                  if (preview) URL.revokeObjectURL(preview);
                  setPreview(URL.createObjectURL(file));
                }
              }}
              required
              className="hidden"
            />
          </label>
        </div>

        {/* Sağ: Önizleme kutusu */}
        <div className="w-40 h-28 border-2 border-dashed border-gray-300 rounded bg-gray-50 flex items-center justify-center mx-auto">
          {preview ? (
            <img
              src={preview}
              alt="Profil Önizleme"
              className="max-h-full max-w-full object-contain rounded"
            />
          ) : (
            <span className="text-xs text-gray-400">Önizleme</span>
          )}
        </div>
      </div>

      {/* Submit butonu */}
      <button
        type="submit"
        disabled={locked || loading}
        className="bg-indigo-600 text-white px-4 py-2 rounded hover:bg-indigo-700 transition"
      >
        {loading ? 'Yükleniyor...' : locked ? 'Tamamlandı' : 'Gönder'}
      </button>
    </form>
  );
}