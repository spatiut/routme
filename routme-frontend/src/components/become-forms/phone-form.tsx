'use client';

import { useState } from 'react';
import countryCodes from '@/lib/countrycodes.json';
import toast from 'react-hot-toast';
import axios from 'axios';

type Props = {
  locked: boolean;
  onSuccess: () => void;
};

// 🔤 ISO country code → emoji bayrak
function getFlagEmoji(code: string) {
  return code
    .toUpperCase()
    .replace(/./g, (char) =>
      String.fromCodePoint(char.charCodeAt(0) + 127397)
    );
}

export default function PhoneForm({ locked, onSuccess }: Props) {
  const [dialCode, setDialCode] = useState('+90');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const fullNumber = dialCode + phone;

    if (!/^\+\d{10,15}$/.test(fullNumber)) {
      toast.error('Geçerli bir telefon numarası girin.');
      return;
    }

    setLoading(true);
    try {
      await axios.patch(
        `${process.env.NEXT_PUBLIC_API_URL}/user-profile/update-phone`,
        { phoneNumber: fullNumber },
        { withCredentials: true }
      );
      toast.success('Telefon numarası kaydedildi.');
      onSuccess();
    } catch (err: any) {
      toast.error('Gönderim başarısız.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 w-fit">
      <label className="block font-medium">Telefon Numarası</label>
      <div className="border border-gray-100 rounded-md w-fit relative">
        <select
          value={dialCode}
          onChange={(e) => setDialCode(e.target.value)}
          disabled={locked || loading}
          className="px-2.5 py-2.5 rounded bg-gray-100 w-16 h-10.5 text-center text-sm"
        >
          {[...countryCodes]
            .sort((a, b) => a.name.localeCompare(b.name))
            .map((c) => (
              <option key={c.code} value={c.dial_code}>
                {c.dial_code}
              </option>
            ))}
        </select>


        <input
          type="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="5xx xxx xx xx"
          disabled={locked || loading}
          required
          className="flex-1 px-4 py-2 rounded"
        />
      </div>

      <button
        type="submit"
        disabled={locked || loading}
        className="bg-indigo-600 text-white px-4 py-2 rounded hover:bg-indigo-700"
      >
        {loading ? 'Kaydediliyor...' : locked ? 'Tamamlandı' : 'Kaydet ve Devam Et'}
      </button>
    </form>
  );
}