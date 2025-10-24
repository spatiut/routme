'use client';

import { useRouter, useSearchParams, useParams } from 'next/navigation';
import { useState } from 'react';
import toast from 'react-hot-toast';
import bookingApi from '@/lib/bookingapi';

export default function BookingPaymentPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { vehicleId } = useParams();

  const startDate = searchParams.get('startDate') || '';
  const endDate = searchParams.get('endDate') || '';
  const startTime = searchParams.get('startTime') || '';
  const endTime = searchParams.get('endTime') || '';
  const insuranceOption = searchParams.get('insuranceOption') || '';
  const pickupLocation = searchParams.get('pickupLocation') || '';
  const dropoffLocation = searchParams.get('dropoffLocation') || '';

  const [loading, setLoading] = useState(false);

  const handlePayment = async () => {
    setLoading(true);
    try {
      const response = await bookingApi.post('/', {
        vehicleId: Number(vehicleId),
        startDate,
        endDate,
        startTime,
        endTime,
        insuranceOption,
        pickupLocation,
        dropoffLocation,
        notes: '', // opsiyonel açıklama
      }, {
        withCredentials: true,
      });
  
      const booking = response.data;
      toast.success('Ödeme başarılı! Rezervasyon oluşturuldu.');
  
      // ✅ BookingCode ile /booking/success sayfasına yönlendirme
      router.push(`/booking/success?bookingCode=${booking.bookingCode}`);
    } catch (err) {
      toast.error('Rezervasyon oluşturulamadı.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto p-6 space-y-6">
      <h1 className="text-2xl font-bold">💳 Ödeme</h1>

      <div className="border p-4 rounded bg-gray-50 space-y-2 text-sm">
        <p><strong>Alış:</strong> {startDate} {startTime}</p>
        <p><strong>Teslim:</strong> {endDate} {endTime}</p>
        <p><strong>Alış Adresi:</strong> {pickupLocation}</p>
        <p><strong>Teslim Adresi:</strong> {dropoffLocation}</p>
        <p><strong>Sigorta:</strong> {insuranceOption}</p>
      </div>

      <button
        onClick={handlePayment}
        disabled={loading}
        className="w-full py-3 bg-green-600 text-white rounded hover:bg-green-700 transition"
      >
        {loading ? 'Ödeme yapılıyor...' : 'Ödeme Yap ve Rezervasyonu Tamamla'}
      </button>
    </div>
  );
}
