'use client';

import { useState } from 'react';
import api from '@/lib/api';
import toast from 'react-hot-toast';

type Props = {
  locked: boolean;
  onSuccess: () => void;
};

export default function AddressForm({ locked, onSuccess }: Props) {
  const [form, setForm] = useState({
    country: '',
    city: '',
    district: '',
    fullAddress: '',
    postalCode: '',
  });

  const [loading, setLoading] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (locked) return;

    setLoading(true);
    try {
      await api.patch('/user-profile/update-address', form);
      toast.success('Adres bilgileri kaydedildi');
      onSuccess();
    } catch (err) {
      toast.error('Adres kaydedilemedi');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="flex flex-row gap-4">
        <div className="flex flex-col border border-gray-200 rounded-md">
          <label className="block font-medium px-2 py-1 bg-gray-100">Ülke</label>
          <input name="country" value={form.country} onChange={handleChange} placeholder="Türkiye" disabled={locked} required className="input px-2 py-1" />
        </div>
        <div className="flex flex-col border border-gray-200 rounded-md">
          <label className="block font-medium px-2 py-1 bg-gray-100">Şehir</label>
          <input name="city" value={form.city} onChange={handleChange} placeholder="İstanbul" disabled={locked} required className="input px-2 py-1" />
        </div>
        <div className="flex flex-col border border-gray-200 rounded-md">
          <label className="block font-medium px-2 py-1 bg-gray-100">İlçe</label>
          <input name="district" value={form.district} onChange={handleChange} placeholder="Beşiktaş" disabled={locked} required className="input px-2 py-1" />
        </div>
      </div>
      <div className="flex flex-row gap-4">
        {/* Tam Adres Alanı */}
        <div className="flex-1 flex flex-col border border-gray-200 rounded-md">
          <label className="block font-medium px-3 py-2 bg-gray-100">Tam Adres</label>
          <input
            name="fullAddress"
            value={form.fullAddress}
            onChange={handleChange}
            placeholder="Kadıköy, Beşiktaş, Türkiye"
            disabled={locked}
            required
            className="px-3 py-2 border-none rounded-b-md"
          />
        </div>

        {/* Posta Kodu */}
        <div className="w-28 flex flex-col border border-gray-200 rounded-md">
          <label className="block font-medium px-3 py-2 bg-gray-100">Posta Kodu</label>
          <input
            name="postalCode"
            value={form.postalCode}
            onChange={handleChange}
            placeholder="34567"
            disabled={locked}
            required
            className="px-3 py-2 border-none rounded-b-md"
            maxLength={10}
          />
        </div>
      </div>
      <button
        type="submit"
        disabled={locked || loading}
        className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition"
      >
        {loading ? 'Kaydediliyor...' : locked ? 'Tamamlandı' : 'Kaydet ve Devam Et'}
      </button>
    </form>
  );
}