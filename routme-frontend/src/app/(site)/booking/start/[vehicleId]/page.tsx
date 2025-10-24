'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import toast from 'react-hot-toast';
import vehicleApi from '@/lib/vehicleapi';

export default function BookingStartPage() {
  const { vehicleId } = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();

  const startDate = searchParams.get('startDate') || '';
  const endDate = searchParams.get('endDate') || '';
  const startTime = searchParams.get('startTime') || '';
  const endTime = searchParams.get('endTime') || '';

  const [insuranceOption, setInsuranceOption] = useState<'basic' | 'extended' | 'full' | null>('basic');
  const [pickupLocation, setPickupLocation] = useState('');
  const [pricePerDay, setPricePerDay] = useState(0);
  const [dayCount, setDayCount] = useState(1);
  const [loading, setLoading] = useState(true);

  const INSURANCE_PRICES = {
    basic: 120,
    extended: 180,
    full: 250,
  };

  const calculateDayDiff = (start: string, end: string): number => {
    const startDate = new Date(start);
    const endDate = new Date(end);
    const diff = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
    return Math.max(diff, 1);
  };

  useEffect(() => {
    const fetchVehicle = async () => {
      try {
        setLoading(true);
        const { data } = await vehicleApi.get(`/vehicles/${vehicleId}`);
        setPickupLocation(data.formattedAddress);
        setPricePerDay(data.pricePerDay);
      } catch (err) {
        toast.error('Araç bilgisi alınamadı.');
      } finally {
        setLoading(false);
      }
    };
    fetchVehicle();
  }, [vehicleId]);

  useEffect(() => {
    const days = calculateDayDiff(startDate, endDate);
    setDayCount(days);
  }, [startDate, endDate]);

  const subtotal = pricePerDay * dayCount;
  const tax = subtotal * 0.18;
  const insurance = insuranceOption ? INSURANCE_PRICES[insuranceOption] : 0;
  const total = subtotal + tax + insurance;

  const handleSubmit = () => {
    if (!insuranceOption) {
      toast.error('Lütfen sigorta seçin.');
      return;
    }

    const query = new URLSearchParams({
      startDate,
      endDate,
      startTime,
      endTime,
      insuranceOption,
      pickupLocation,
      dropoffLocation: pickupLocation,
    });

    router.push(`/booking/payment/${vehicleId}?${query.toString()}`);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white"></div>
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Rezervasyon Hazırlanıyor</h3>
          <p className="text-gray-600">Lütfen bekleyin...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto p-6">
      <h1 className="text-2xl font-bold mb-6">Kiralama Özeti</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* SOL: Bilgiler */}
        <div className="space-y-4 text-sm bg-gray-50 p-4 rounded-lg border border-gray-200 shadow-sm">
          <p><strong>📅 Alış:</strong> {startDate} - {startTime}</p>
          <p><strong>📅 Teslim:</strong> {endDate} - {endTime}</p>
          <p><strong>📍 Adres:</strong> {pickupLocation || 'Yükleniyor...'}</p>
          <p><strong>💰 Günlük Ücret:</strong> ₺{pricePerDay}</p>
          <p><strong>📆 Gün Sayısı:</strong> {dayCount}</p>
        </div>

        {/* SAĞ: Sigorta + Fiyat */}
        <div className="space-y-4">
          <div className="space-y-4 text-sm bg-gray-50 p-4 rounded-lg border border-gray-200 shadow-sm">
            <label className="font-medium block mb-2">Sigorta Seçimi</label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {[
                { label: 'Temel', value: 'basic' },
                { label: 'Genişletilmiş', value: 'extended' },
                { label: 'Tam Kapsamlı', value: 'full' },
              ].map((option) => (
                <button
                  key={option.value}
                  onClick={() => setInsuranceOption(option.value as any)}
                  className={`p-3 rounded border border-gray-200 text-sm font-medium text-center hover:bg-indigo-600 hover:text-white transition ${
                    insuranceOption === option.value
                      ? 'bg-indigo-500 text-white'
                      : 'bg-white text-gray-700'
                  }`}
                >
                  {option.label} <br /> (₺{INSURANCE_PRICES[option.value as keyof typeof INSURANCE_PRICES]})
                </button>
              ))}
            </div>
          </div>

          <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 space-y-2 text-sm shadow-sm">
            <p> • Alt Toplam: ₺{subtotal.toFixed(2)}</p>
            <p> • KDV (%18): ₺{tax.toFixed(2)}</p>
            <p> • Sigorta Ücreti: ₺{insurance.toFixed(2)}</p>
            <p className="font-semibold text-lg">💵 Toplam: ₺{total.toFixed(2)}</p>
          </div>

          <button
            onClick={handleSubmit}
            className="w-full py-3 bg-indigo-600 text-white rounded hover:bg-indigo-700 transition"
          >
            Ödeme Sayfasına Geç
          </button>
        </div>
      </div>
    </div>
  );
}