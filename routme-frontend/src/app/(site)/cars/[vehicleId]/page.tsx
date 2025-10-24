// app/cars/[vehicleId]/page.tsx

'use client';

import { useEffect, useRef, useState } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import Image from 'next/image';
import toast from 'react-hot-toast';
import Calendar from '@/components/searchbar/calendar';
import TimePicker from '@/components/searchbar/timepicker';
import vehicleApi from '@/lib/vehicleapi';
import { Car } from 'lucide-react';

export default function VehicleDetailPage() {
  const { vehicleId } = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();

  const [vehicle, setVehicle] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const [pickupDate, setPickupDate] = useState<string>(searchParams.get('startDate') || '');
  const [dropoffDate, setDropoffDate] = useState<string>(searchParams.get('endDate') || '');
  const [pickupTime, setPickupTime] = useState<string>(searchParams.get('startTime') || '');
  const [dropoffTime, setDropoffTime] = useState<string>(searchParams.get('endTime') || '');

  const [pickupDateOpen, setPickupDateOpen] = useState(false);
  const [pickupTimeOpen, setPickupTimeOpen] = useState(false);
  const [dropoffDateOpen, setDropoffDateOpen] = useState(false);
  const [dropoffTimeOpen, setDropoffTimeOpen] = useState(false);
  const [imageIndex, setImageIndex] = useState(0);

  const calendarPickupRef = useRef<HTMLDivElement>(null);
  const calendarPickupButtonRef = useRef<HTMLInputElement>(null);
  const calendarDropoffRef = useRef<HTMLDivElement>(null);
  const calendarDropoffButtonRef = useRef<HTMLInputElement>(null);
  const timePickerRef = useRef<HTMLDivElement>(null);
  const timePickerInputRef = useRef<HTMLInputElement>(null);
  const timeDropoffRef = useRef<HTMLDivElement>(null);
  const timeDropoffInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
        const target = event.target as Node;

        // Pickup Calendar
        if (
            calendarPickupRef.current &&
            !calendarPickupRef.current.contains(target) &&
            calendarPickupButtonRef.current &&
            !calendarPickupButtonRef.current.contains(target)
        ) {
            setPickupDateOpen(false);
        }

        // Dropoff Calendar
        if (
            calendarDropoffRef.current &&
            !calendarDropoffRef.current.contains(target) &&
            calendarDropoffButtonRef.current &&
            !calendarDropoffButtonRef.current.contains(target)
        ) {
            setDropoffDateOpen(false);
        }
        
        if (
            timePickerRef.current &&
            !timePickerRef.current.contains(target) &&
            timePickerInputRef.current &&
            !timePickerInputRef.current.contains(target)
        ) {
            setPickupTimeOpen(false);
        }

        if (
            timeDropoffRef.current &&
            !timeDropoffRef.current.contains(target) &&
            timeDropoffInputRef.current &&
            !timeDropoffInputRef.current.contains(target)
        ) {
            setDropoffTimeOpen(false);
        }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
        document.removeEventListener('mousedown', handleClickOutside);
    };
}, []);

  useEffect(() => {
    const fetchVehicle = async () => {
      try {
        const { data } = await vehicleApi.get(`/vehicles/${vehicleId}`);
        setVehicle(data);
      } catch (err) {
        toast.error('Araç bilgisi alınamadı.');
      } finally {
        setLoading(false);
      }
    };
    fetchVehicle();
  }, [vehicleId]);

  useEffect(() => {
    if (vehicleId) {
      vehicleApi.patch(`/vehicles/${vehicleId}/increment-view`).catch(() => {});
    }
  }, [vehicleId]);

  const updateUrl = (key: string, value: string) => {
    const newParams = new URLSearchParams(window.location.search);
    newParams.set(key, value);
    router.replace(`/cars/${vehicleId}?${newParams.toString()}`);
  };

  const handleStartBooking = () => {
    if (!pickupDate || !pickupTime || !dropoffDate || !dropoffTime) {
      toast.error('Lütfen tarih ve saat bilgilerini doldurun.');
      return;
    }

    router.push(
      `/booking/start/${vehicleId}?startDate=${pickupDate}&startTime=${pickupTime}&endDate=${dropoffDate}&endTime=${dropoffTime}`
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white"></div>
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Araç Detayları Yükleniyor</h3>
          <p className="text-gray-600">Lütfen bekleyin...</p>
        </div>
      </div>
    );
  }
  
  if (!vehicle) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-red-50 to-pink-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Car className="w-8 h-8 text-red-600" />
          </div>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Araç Bulunamadı</h2>
          <p className="text-red-600">Aradığınız araç mevcut değil veya kaldırılmış olabilir.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-40 my-10 space-y-10">
      <h1 className="text-2xl font-bold">{vehicle.brand} {vehicle.model} ({vehicle.year})</h1>

      {/* Üst: Görsel + Bilgiler */}
      <div className="grid grid-cols-1 lg:grid-cols-[64%_36%] bg-gray-50 border border-gray-300 rounded-xl overflow-hidden shadow">
        {/* Görsel Galerisi */}
        <div className="flex-1 w-full rounded-xl overflow-hidden shadow relative aspect-[16/9]">
          <Image
            src={vehicle.imageUrls?.[imageIndex]?.startsWith('http') ? vehicle.imageUrls[imageIndex] : '/default-car.png'}
            alt="Araç görseli"
            fill
            className="object-cover"
            unoptimized
          />
          <button
            onClick={() => setImageIndex((prev) => (prev - 1 + vehicle.imageUrls.length) % vehicle.imageUrls.length)}
            className="absolute left-2 top-1/2 transform -translate-y-1/2 bg-white p-1 rounded-full shadow"
          >←</button>
          <button
            onClick={() => setImageIndex((prev) => (prev + 1) % vehicle.imageUrls.length)}
            className="absolute right-2 top-1/2 transform -translate-y-1/2 bg-white p-1 rounded-full shadow"
          >→</button>
        </div>

        {/* Araç Bilgileri */}
        <div className="p-6 text-m flex flex-col justify-between text-bold font-semibold gap-1.5 text-gray-800">
          <div className="grid grid-cols-2 grid-rows-2 gap-10">
            <div className="flex items-center gap-2">
              <span>🎨</span> <span>{vehicle.color}</span>
            </div>
            <div className="flex items-center gap-2">
              <span>⛽</span> <span>{vehicle.fuelType}</span>
            </div>
            <div className="flex items-center gap-2">
              <span>⚙️</span> <span>{vehicle.gearType}</span>
            </div>
            <div className="flex items-center gap-2">
              <span>🪑</span> <span>{vehicle.seatCount} koltuk</span>
            </div>
            <div className="flex items-center gap-2">
              <span>📏</span> <span>{vehicle.mileage} km</span>
            </div>
            <div className="flex items-center gap-2">
              <span>💰</span> <span>{vehicle.pricePerDay}₺ / gün</span>
            </div>
          </div>
          <div className="flex items-start gap-2">
              <span>📍</span>
              <span className="text-sm text-gray-700 break-words">{vehicle.locationNeighborhood}, {vehicle.locationDistrict}, {vehicle.locationCity}
              </span>
          </div>
        </div>
      </div>

      {/* Alt: Açıklama + Takvim/Saat */}
      <div className="flex-1 flex flex-wrap gap-6 items-start relative isolate">
        {/* Açıklama */}
        <div className="flex-1 p-6 bg-gray-50 border border-gray-300 rounded-xl overflow-hidden shadow">
          <h2 className="text-lg font-semibold mb-2">Açıklama</h2>
          <p className="text-gray-700 text-sm">{vehicle.description || 'Bu araç hakkında açıklama bulunmamaktadır.'}</p>
        </div>

        {/* Takvim ve Saat */}
        <div className="flex-1 flex flex-wrap gap-6 items-start relative isolate">
          <div className="flex p-4 border border-gray-300 bg-gray-50 rounded-xl shadow relative">
            <div className="space-y-2 w-[200px] relative">
              <label className="font-medium">Alış Tarihi</label>
              <div className="p-3 border border-gray-300 rounded bg-white cursor-pointer" onClick={() => setPickupDateOpen(!pickupDateOpen)} ref={calendarPickupButtonRef}>
                {pickupDate || 'Tarih seçin'}
              </div>
              {pickupDateOpen && (
                <div className="absolute left-0 top-full mt-2 bg-white shadow z-50 w-max min-w-[200px]" ref={calendarPickupRef}>
                  <Calendar value={pickupDate ? new Date(pickupDate) : undefined} onDateSelect={(date: Date) => {
                    const formatted = date.toLocaleDateString('fr-CA');
                    setPickupDate(formatted);
                    updateUrl('startDate', formatted);
                    setPickupDateOpen(false);
                  }} />
                </div>
              )}
            </div>

            <div className="space-y-2 w-[200px] relative">
              <label className="font-medium">Alış Saati</label>
              <div className="p-3 border border-gray-300 rounded bg-white cursor-pointer" onClick={() => setPickupTimeOpen(!pickupTimeOpen)} ref={timePickerInputRef}>
                {pickupTime || 'Saat seçin'}
              </div>
              {pickupTimeOpen && (
                <div className="absolute border border-gray-300 rounded-xl z-50 mt-2 bg-white" ref={timePickerRef}>
                  <TimePicker selectedDate={pickupDate ? new Date(pickupDate) : undefined} value={pickupTime} onTimeSelect={(time: string) => {
                    setPickupTime(time);
                    updateUrl('startTime', time);
                    setPickupTimeOpen(false);
                  }} />
                </div>
              )}
            </div>
          </div>

          <div className="flex p-4 border border-gray-300 bg-gray-50 rounded-xl shadow relative">
            <div className="space-y-2 w-[200px] relative">
              <label className="font-medium">Teslim Tarihi</label>
              <div className="p-3 border border-gray-300 rounded bg-white cursor-pointer" onClick={() => setDropoffDateOpen(!dropoffDateOpen)} ref={calendarDropoffButtonRef}>
                {dropoffDate || 'Tarih seçin'}
              </div>
              {dropoffDateOpen && (
                <div className="absolute left-0 top-full mt-2 bg-white shadow z-50 w-max min-w-[200px]" ref={calendarDropoffRef}>
                  <Calendar value={dropoffDate ? new Date(dropoffDate) : undefined} onDateSelect={(date: Date) => {
                    const formatted = date.toLocaleDateString('fr-CA');
                    setDropoffDate(formatted);
                    updateUrl('endDate', formatted);
                    setDropoffDateOpen(false);
                  }} />
                </div>
              )}
            </div>

            <div className="space-y-2 w-[200px] relative">
              <label className="font-medium">Teslim Saati</label>
              <div className="p-3 border border-gray-300 rounded bg-white cursor-pointer" onClick={() => setDropoffTimeOpen(!dropoffTimeOpen)} ref={timeDropoffInputRef}>
                {dropoffTime || 'Saat seçin'}
              </div>
              {dropoffTimeOpen && (
                <div className="absolute z-50 mt-2 bg-white" ref={timeDropoffRef}>
                  <TimePicker selectedDate={dropoffDate ? new Date(dropoffDate) : undefined} value={dropoffTime} onTimeSelect={(time: string) => {
                    setDropoffTime(time);
                    updateUrl('endTime', time);
                    setDropoffTimeOpen(false);
                  }} />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
      
      <div className="flex justify-center items-center">
        <button onClick={handleStartBooking} className="mt-10 w-[30ch] flex justify-center items-center py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition">
          Devam Et
        </button>
      </div>
    </div>

  );
}

