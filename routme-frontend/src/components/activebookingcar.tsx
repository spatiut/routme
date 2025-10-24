'use client';

import { MapPin, User2, CalendarClock } from 'lucide-react';
import { format } from 'date-fns';
import { tr } from 'date-fns/locale';

interface Props {
  brand: string;
  model: string;
  plate: string;
  formattedAddress: string;
  hostName: string;
  hostFullName: string;
  startDate: string;
  startTime: string;
  endDate: string;
  endTime: string;
  totalPrice: number;
  status: string;
  hostProfilePhotoUrl: string;
}

export default function ActiveBookingCard({
  brand,
  model,
  plate,
  formattedAddress,
  hostName,
  hostFullName,
  startDate,
  startTime,
  endDate,
  endTime,
  totalPrice,
  status,
  hostProfilePhotoUrl,
}: Props) {
  const formattedStart = format(new Date(`${startDate}T${startTime}`), 'd MMMM yyyy, HH:mm', { locale: tr });
  const formattedEnd = format(new Date(`${endDate}T${endTime}`), 'd MMMM yyyy, HH:mm', { locale: tr });

  const statusText = {
    approved: 'Onaylandı',
    pending: 'Onay Bekliyor',
    rejected: 'Reddedildi',
  }[status] || status;

  return (
    <div className="w-full max-w-5xl mx-auto bg-white rounded-xl shadow p-6 flex flex-col md:flex-row items-start md:items-center gap-6">
      {/* Host Fotoğrafı */}
      {hostProfilePhotoUrl && (
        <img
          src={hostProfilePhotoUrl}
          alt="Host Fotoğrafı"
          className="w-20 h-20 rounded-full object-cover border"
        />
      )}

      {/* İçerik */}
      <div className="flex-1 space-y-2">
        <h2 className="text-xl font-semibold">{brand} {model} ({plate})</h2>

        <div className="text-sm text-gray-700 flex items-center gap-2">
          <MapPin size={16} />
          <span>{formattedAddress}</span>
        </div>

        <div className="text-sm text-gray-700 flex items-center gap-2">
          <User2 size={16} />
          <span>{hostName} ({hostFullName})</span>
        </div>

        <div className="text-sm text-gray-700 flex items-center gap-2">
          <CalendarClock size={16} />
          <span>{formattedStart} → {formattedEnd}</span>
        </div>

        <div className="flex flex-wrap items-center gap-4 mt-2">
          <p className="text-indigo-600 font-medium text-base">
            {Number(totalPrice).toLocaleString('tr-TR', {
              style: 'currency',
              currency: 'TRY',
            })}
          </p>
          <p className="text-green-600 text-sm">Durum: {statusText}</p>
        </div>
      </div>
    </div>
  );
}
