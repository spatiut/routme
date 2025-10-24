'use client';

import { useState } from 'react';
import ReviewModal from './modals/reviewmodal';

interface Props {
  bookingId: string;
  brand: string;
  model: string;
  startDate: string;
  endDate: string;
  totalPrice: number;
  status: string;
  isReviewed: boolean;
}

export default function PastBookingCard({
  bookingId,
  brand,
  model,
  startDate,
  endDate,
  totalPrice,
  status,
  isReviewed,
}: Props) {
  const [showModal, setShowModal] = useState(false);

  return (
    <div className="w-full max-w-5xl mx-auto bg-white rounded-xl shadow p-6 flex flex-col md:flex-row items-start md:items-center gap-6">
      {/* Araç Bilgileri */}
      <div className="flex-1 space-y-2">
        <h2 className="text-xl font-semibold">{brand} {model}</h2>

        <p className="text-sm text-gray-600">{startDate} → {endDate}</p>

        <div className="flex flex-wrap items-center gap-4 mt-2">
          <p className="text-indigo-600 font-medium text-base">
            {Number(totalPrice).toLocaleString('tr-TR', {
              style: 'currency',
              currency: 'TRY',
            })}
          </p>
          <p className="text-gray-700 text-sm">Durum: {status}</p>
        </div>

        {!isReviewed && (
          <button
            onClick={() => setShowModal(true)}
            className="mt-2 w-full md:w-auto bg-blue-600 text-white py-2 px-4 rounded hover:bg-blue-700 text-sm"
          >
            Araç Sahibini Değerlendir
          </button>
        )}
      </div>

      {showModal && (
        <ReviewModal
          bookingId={bookingId}
          onClose={() => setShowModal(false)}
          onSuccess={() => setShowModal(false)}
        />
      )}
    </div>
  );
}