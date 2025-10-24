'use client';

import { useEffect, useState, useRef } from 'react';
import bookingApi from '@/lib/bookingapi';
import vehicleApi from '@/lib/vehicleapi';
import { useHostProfile } from '../hostclientlayout';
import { Car, Calendar, DollarSign, TrendingUp, Award, Clock, MapPin, User, BarChart3 } from 'lucide-react';
import Link from 'next/link';

export default function HostDashboardPage() {
  const [totalVehicles, setTotalVehicles] = useState<number>(0);
  const [totalBookings, setTotalBookings] = useState<number>(0);
  const [totalEarnings, setTotalEarnings] = useState<number>(0);
  const [activeBookings, setActiveBookings] = useState<number>(0);
  const [latestBooking, setLatestBooking] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const alreadyFetched = useRef(false);

  const host = useHostProfile();

  useEffect(() => {
    if (alreadyFetched.current) return;
    alreadyFetched.current = true;

    const fetchStats = async () => {
      try {
        setLoading(true);
        
        const [vehicleRes, activeBookingsRes, historyBookingsRes] = await Promise.all([
          vehicleApi.get('/vehicles/my-vehicles'),
          bookingApi.get('/host-bookings/active'),
          bookingApi.get('/host-bookings/history')
        ]);

        setTotalVehicles(vehicleRes.data.length);
        
        const activeBookings = activeBookingsRes.data || [];
        const historyBookings = historyBookingsRes.data || [];
        const allBookings = [...activeBookings, ...historyBookings];
        
        setTotalBookings(allBookings.length);
        setActiveBookings(activeBookings.length);

        const earnings = allBookings.reduce((sum: number, booking: any) => 
          sum + (parseFloat(booking.totalPrice) || 0), 0
        );
        setTotalEarnings(earnings);

        if (allBookings.length > 0) {
          const sorted = [...allBookings].sort(
            (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          );
          setLatestBooking(sorted[0]);
        }
      } catch (err) {
        console.error('Veriler alınamadı:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white"></div>
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Dashboard Yükleniyor</h3>
          <p className="text-gray-600">Lütfen bekleyin...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 p-8">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header Section */}
        <div className="bg-white rounded-2xl shadow-xl border border-gray-200 overflow-hidden">
          <div className="bg-gradient-to-br from-slate-900 via-purple-900 to-indigo-900 p-8 text-white relative">
            <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-bl from-white opacity-5 rounded-full transform translate-x-32 -translate-y-32"></div>
            <div className="relative flex items-center gap-6">
              <div className="w-20 h-20 bg-gradient-to-br from-purple-400 to-indigo-500 rounded-2xl flex items-center justify-center shadow-xl overflow-hidden">
                {host?.profilePhotoUrl ? (
                  <img 
                    src={host.profilePhotoUrl} 
                    alt="Host Profil Fotoğrafı" 
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <BarChart3 className="w-10 h-10 text-white" />
                )}
              </div>
              <div className="flex-1">
                <h1 className="text-3xl font-bold mb-2">
                  {host?.hostName || 'Host Dashboard'}
                </h1>
                <p className="text-purple-100 text-xl">Araç kiralamanızın detaylı analizi ve istatistikleri</p>
                {host?.hostName && (
                  <p className="text-purple-200 text-sm mt-1">Hoş geldiniz, {host.hostName}!</p>
                )}
              </div>
              <div className="hidden md:flex items-center gap-6">
                <div className="text-center">
                  <div className="text-2xl font-bold">{totalVehicles}</div>
                  <div className="text-purple-100 text-sm">Toplam Araç</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold">₺{totalEarnings.toLocaleString('tr-TR')}</div>
                  <div className="text-purple-100 text-sm">Toplam Kazanç</div>
                </div>
              </div>
            </div>
          </div>

          {/* Stats Grid */}
          <div className="p-8">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <div className="bg-blue-50 rounded-xl p-6 border border-blue-100">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
                    <Car className="w-6 h-6 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-600 mb-1">Toplam Araç</p>
                    <p className="text-2xl font-bold text-gray-900">{totalVehicles}</p>
                  </div>
                </div>
              </div>

              <div className="bg-green-50 rounded-xl p-6 border border-green-100">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center">
                    <Calendar className="w-6 h-6 text-green-600" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-600 mb-1">Toplam Rezervasyon</p>
                    <p className="text-2xl font-bold text-gray-900">{totalBookings}</p>
                  </div>
                </div>
              </div>

              <div className="bg-purple-50 rounded-xl p-6 border border-purple-100">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center">
                    <DollarSign className="w-6 h-6 text-purple-600" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-600 mb-1">Toplam Kazanç</p>
                    <p className="text-2xl font-bold text-gray-900">₺{totalEarnings.toLocaleString('tr-TR')}</p>
                  </div>
                </div>
              </div>

              <div className="bg-orange-50 rounded-xl p-6 border border-orange-100">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-orange-100 rounded-xl flex items-center justify-center">
                    <TrendingUp className="w-6 h-6 text-orange-600" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-600 mb-1">Aktif Rezervasyon</p>
                    <p className="text-2xl font-bold text-gray-900">{activeBookings}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Link 
            href="/host/vehicles"
            className="bg-white rounded-2xl border border-gray-200 p-6 hover:shadow-lg hover:border-purple-200 transition-all group"
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-blue-100 group-hover:bg-blue-200 rounded-xl flex items-center justify-center transition-colors">
                <Car className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900">Araç Yönetimi</h3>
                <p className="text-sm text-gray-600">Araçlarınızı görüntüle ve düzenle</p>
              </div>
            </div>
          </Link>

          <Link 
            href="/host/bookings"
            className="bg-white rounded-2xl border border-gray-200 p-6 hover:shadow-lg hover:border-purple-200 transition-all group"
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-green-100 group-hover:bg-green-200 rounded-xl flex items-center justify-center transition-colors">
                <Calendar className="w-6 h-6 text-green-600" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900">Rezervasyonlar</h3>
                <p className="text-sm text-gray-600">Booking isteklerini yönet</p>
              </div>
            </div>
          </Link>

          <Link 
            href="/host/statistics"
            className="bg-white rounded-2xl border border-gray-200 p-6 hover:shadow-lg hover:border-purple-200 transition-all group"
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-purple-100 group-hover:bg-purple-200 rounded-xl flex items-center justify-center transition-colors">
                <BarChart3 className="w-6 h-6 text-purple-600" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900">Detaylı İstatistikler</h3>
                <p className="text-sm text-gray-600">Gelir analizi ve raporlar</p>
              </div>
            </div>
          </Link>
        </div>

        {/* Latest Booking Section */}
        <div className="bg-white rounded-2xl shadow-lg border border-gray-200">
          <div className="p-6 border-b border-gray-200">
            <div className="flex items-center gap-3">
              <Clock className="w-6 h-6 text-purple-600" />
              <div>
                <h2 className="text-2xl font-semibold text-gray-900">Son Rezervasyon</h2>
                <p className="text-gray-600">En güncel booking bilgileri</p>
              </div>
            </div>
          </div>

          <div className="p-6">
            {latestBooking ? (
              <div className="border border-gray-200 rounded-xl p-6 bg-gray-50">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="flex items-center gap-3">
                    <Car className="w-5 h-5 text-blue-500" />
                    <div>
                      <p className="text-sm text-gray-500">Araç</p>
                      <p className="font-semibold text-gray-900">
                        {latestBooking.vehicle?.brand} {latestBooking.vehicle?.model}
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-3">
                    <Calendar className="w-5 h-5 text-green-500" />
                    <div>
                      <p className="text-sm text-gray-500">Pickup Tarihi</p>
                      <p className="font-semibold text-gray-900">
                        {latestBooking.pickupDate} {latestBooking.pickupTime}
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-3">
                    <User className="w-5 h-5 text-purple-500" />
                    <div>
                      <p className="text-sm text-gray-500">Kiralayan</p>
                      <p className="font-semibold text-gray-900">{latestBooking.renterFullName}</p>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-12">
                <div className="w-16 h-16 bg-gray-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <Calendar className="w-8 h-8 text-gray-400" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Henüz rezervasyon yok</h3>
                <p className="text-gray-600">İlk rezervasyonunuz geldiğinde burada görünecek</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}