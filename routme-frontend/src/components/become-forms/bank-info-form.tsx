'use client';

import { useState } from 'react';
import toast from 'react-hot-toast';
import api from '@/lib/api';

type Props = {
  locked: boolean;
  onSuccess: () => void;
};

export default function BankInfoForm({ locked, onSuccess }: Props) {
  const [form, setForm] = useState({
    bankAccountName: '',
    bankAccountIban: '',
  });
  const [loading, setLoading] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.bankAccountName || !form.bankAccountIban) {
      toast.error('Lütfen tüm alanları doldurun.');
      return;
    }

    setLoading(true);
    try {
      await api.patch(
        `/user-profile/update-bank-info`,
        form,
        { withCredentials: true }
      );
      toast.success('Banka bilgileri güncellendi.');
      onSuccess();
    } catch (err: any) {
      toast.error('Gönderim başarısız.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <label className="block font-medium">Hesap Sahibi Adı</label>
      <input
        type="text"
        name="bankAccountName"
        value={form.bankAccountName}
        onChange={handleChange}
        disabled={locked || loading}
        required
        className="w-full border px-4 py-2 rounded"
      />

      <label className="block font-medium">IBAN</label>
      <input
        type="text"
        name="bankAccountIban"
        value={form.bankAccountIban}
        onChange={handleChange}
        disabled={locked || loading}
        required
        className="w-full border px-4 py-2 rounded"
      />

      <button
        type="submit"
        disabled={locked || loading}
        className="bg-indigo-600 text-white px-4 py-2 rounded hover:bg-indigo-700"
      >
        {loading ? 'Gönderiliyor...' : locked ? 'Tamamlandı' : 'Gönder'}
      </button>
    </form>
  );
}