// components/PolicyModal.tsx
'use client';

import { useEffect, useState } from 'react';
import api from '@/lib/api';
import { toast } from 'react-hot-toast';

type Props = {
  onClose: () => void;
};

export default function PolicyModal({ onClose }: Props) {
  const [content, setContent] = useState<string>('');

  useEffect(() => {
    api
      .get('/policy/latest')
      .then((res) => setContent(res.data?.content || ''))
      .catch(() => toast.error('Politika içeriği alınamadı.'));
  }, []);

  return (
    <div className="fixed inset-0 bg-black/50 z-[999] flex items-center justify-center">
      <div className="bg-white w-full max-w-2xl max-h-[90vh] overflow-auto rounded-lg shadow-lg p-6 relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-500 text-xl"
        >
          ×
        </button>

        {content ? (
          <div
            className="prose max-w-none"
            dangerouslySetInnerHTML={{ __html: content }}
          />
        ) : (
          <p className="text-gray-500 text-sm">Yükleniyor...</p>
        )}

        <div className="text-right mt-6">
          <a
            href="/policy"
            target="_blank"
            className="text-sm text-indigo-600 underline"
          >
            Tümünü yeni sekmede aç
          </a>
        </div>
      </div>
    </div>
  );
}