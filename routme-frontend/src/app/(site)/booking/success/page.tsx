'use client';

import { useSearchParams, useRouter } from 'next/navigation';
import { useEffect } from 'react';

export default function BookingSuccessPage() {
  const searchParams = useSearchParams();
  const bookingCode = searchParams.get('bookingCode');
  const router = useRouter();

  useEffect(() => {
    if (!bookingCode) {
      router.replace('/');
    }
  }, [bookingCode, router]);

  return (
    <div className="max-w-xl mx-auto p-8 text-center space-y-4">
      <h1 className="text-3xl font-bold text-green-600">✅ Rezervasyon Başarılı!</h1>
      <p className="text-gray-700">
        Rezervasyon kodunuz: <strong>{bookingCode}</strong>
      </p>
      <p className="text-sm text-gray-500">Tüm detayları profilinizdeki rezervasyonlar bölümünden görebilirsiniz.</p>

      <button
        onClick={() => router.push('/')}
        className="mt-6 px-6 py-3 bg-indigo-600 text-white rounded hover:bg-indigo-700 transition"
      >
        Ana Sayfaya Dön
      </button>
    </div>
  );
}