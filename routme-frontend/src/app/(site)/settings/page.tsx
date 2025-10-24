'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import { useAuth } from '@/context/authcontext';

export default function SettingsPage() {
  const { user, loading, setUser } = useAuth();
  const router = useRouter();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [phone, setPhone] = useState(user?.phoneNumber || '');
  const [email, setEmail] = useState(user?.email || '');

  const [renterPhoto, setRenterPhoto] = useState<File | null>(null);
  const [hostPhoto, setHostPhoto] = useState<File | null>(null);
  const [renterPreview, setRenterPreview] = useState<string | null>(null);
  const [hostPreview, setHostPreview] = useState<string | null>(null);

  const [loadingState, setLoadingState] = useState({ password: false, phone: false, email: false, renterPhoto: false, hostPhoto: false });

  useEffect(() => {
    if (renterPhoto) {
      const url = URL.createObjectURL(renterPhoto);
      setRenterPreview(url);
      return () => URL.revokeObjectURL(url);
    }
  }, [renterPhoto]);

  useEffect(() => {
    if (hostPhoto) {
      const url = URL.createObjectURL(hostPhoto);
      setHostPreview(url);
      return () => URL.revokeObjectURL(url);
    }
  }, [hostPhoto]);

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoadingState((s) => ({ ...s, password: true }));
    try {
      await api.patch('/auth/change-password', {
        oldPassword: currentPassword,
        newPassword,
      });
      toast.success('Şifre değiştirildi. Lütfen tekrar giriş yapın.');
      router.replace('/login');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Şifre değiştirilemedi.');
    } finally {
      setLoadingState((s) => ({ ...s, password: false }));
    }
  };

  const handlePhoneChange = async () => {
    setLoadingState((s) => ({ ...s, phone: true }));
    try {
      await api.patch('/auth/update-phone', { phone });
      toast.success('Telefon numarası güncellendi.');
      if (user) setUser({ ...user, phoneNumber: phone });
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Güncelleme başarısız.');
    } finally {
      setLoadingState((s) => ({ ...s, phone: false }));
    }
  };

  const handleEmailChange = async () => {
    setLoadingState((s) => ({ ...s, email: true }));
    try {
      await api.patch('/auth/update-email', { email });
      toast.success('E-posta adresi güncellendi.');
      if (user) setUser({ ...user, email });
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'E-posta güncellenemedi.');
    } finally {
      setLoadingState((s) => ({ ...s, email: false }));
    }
  };

  const uploadRenterPhoto = async () => {
    if (!renterPhoto) return;
    setLoadingState((s) => ({ ...s, renterPhoto: true }));
    const formData = new FormData();
    formData.append('file', renterPhoto);
    try {
      await api.patch('/user-profile/update-renter-profile-photo', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success('Renter profil fotoğrafı güncellendi.');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Fotoğraf yüklenemedi.');
    } finally {
      setLoadingState((s) => ({ ...s, renterPhoto: false }));
    }
  };

  const uploadHostPhoto = async () => {
    if (!hostPhoto) return;
    setLoadingState((s) => ({ ...s, hostPhoto: true }));
    const formData = new FormData();
    formData.append('file', hostPhoto);
    try {
      await api.patch('/user-profile/update-host-profile-photo', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success('Host profil fotoğrafı güncellendi.');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Fotoğraf yüklenemedi.');
    } finally {
      setLoadingState((s) => ({ ...s, hostPhoto: false }));
    }
  };

  if (loading || !user) return <div className="p-8">Yükleniyor...</div>;

  return (
    <div className="max-w-xl mx-auto p-8 space-y-8">
      <h1 className="text-2xl font-bold">⚙️ Ayarlar</h1>

      <div className="space-y-2">
        <p><strong>Rol:</strong> {user.role}</p>
        <p><strong>isHost:</strong> {user.isHost ? 'Evet' : 'Hayır'}</p>
        <p><strong>isRenter:</strong> {user.isRenter ? 'Evet' : 'Hayır'}</p>
      </div>

      <div className="space-y-2">
        <label className="block font-medium">E-posta Adresi</label>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full border rounded px-4 py-2"
        />
        <button
          onClick={handleEmailChange}
          disabled={loadingState.email}
          className="mt-2 w-full bg-blue-600 text-white py-2 px-4 rounded hover:bg-blue-700"
        >
          {loadingState.email ? 'Güncelleniyor...' : 'E-postayı Güncelle'}
        </button>
      </div>

      <div className="space-y-2">
        <label className="block font-medium">Telefon Numarası</label>
        <input
          type="text"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          className="w-full border rounded px-4 py-2"
        />
        <button
          onClick={handlePhoneChange}
          disabled={loadingState.phone}
          className="mt-2 w-full bg-blue-600 text-white py-2 px-4 rounded hover:bg-blue-700"
        >
          {loadingState.phone ? 'Güncelleniyor...' : 'Telefonu Güncelle'}
        </button>
      </div>

      {user.isRenter && (
        <div className="space-y-2">
          <label className="block font-medium">🧍‍♂️ Renter Profil Fotoğrafı</label>
          {user.renterProfile?.profilePhotoUrl && (
            <img src={user.renterProfile.profilePhotoUrl} alt="Renter Fotoğraf" className="w-40 h-40 object-cover rounded border" />
          )}
          <input
            type="file"
            accept="image/*"
            onChange={(e) => setRenterPhoto(e.target.files?.[0] || null)}
            className="w-full"
          />
          {renterPreview && (
            <img src={renterPreview} alt="Önizleme" className="w-40 h-40 object-cover rounded mt-2" />
          )}
          <button
            onClick={uploadRenterPhoto}
            disabled={loadingState.renterPhoto}
            className="mt-2 w-full bg-indigo-600 text-white py-2 px-4 rounded hover:bg-indigo-700"
          >
            {loadingState.renterPhoto ? 'Yükleniyor...' : 'Renter Fotoğrafını Güncelle'}
          </button>
        </div>
      )}

      {user.isHost && (
        <div className="space-y-2">
          <label className="block font-medium">👨‍💼 Host Profil Fotoğrafı</label>
          {user.hostProfile?.profilePhotoUrl && (
            <img src={user.hostProfile.profilePhotoUrl} alt="Host Fotoğraf" className="w-40 h-40 object-cover rounded border" />
          )}
          <input
            type="file"
            accept="image/*"
            onChange={(e) => setHostPhoto(e.target.files?.[0] || null)}
            className="w-full"
          />
          {hostPreview && (
            <img src={hostPreview} alt="Önizleme" className="w-40 h-40 object-cover rounded mt-2" />
          )}
          <button
            onClick={uploadHostPhoto}
            disabled={loadingState.hostPhoto}
            className="mt-2 w-full bg-indigo-600 text-white py-2 px-4 rounded hover:bg-indigo-700"
          >
            {loadingState.hostPhoto ? 'Yükleniyor...' : 'Host Fotoğrafını Güncelle'}
          </button>
        </div>
      )}

      <form onSubmit={handlePasswordChange} className="space-y-4 pt-6 border-t">
        <h2 className="text-xl font-semibold">🔐 Şifre Değiştir</h2>
        <div>
          <label className="block mb-1 font-medium">Mevcut Şifre</label>
          <input
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            className="w-full border rounded px-4 py-2"
            required
          />
        </div>

        <div>
          <label className="block mb-1 font-medium">Yeni Şifre</label>
          <input
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="w-full border rounded px-4 py-2"
            required
          />
        </div>

        <button
          type="submit"
          disabled={loadingState.password}
          className="w-full bg-green-600 text-white py-2 px-4 rounded hover:bg-green-700"
        >
          {loadingState.password ? 'Güncelleniyor...' : 'Şifreyi Güncelle'}
        </button>
      </form>
    </div>
  );
}