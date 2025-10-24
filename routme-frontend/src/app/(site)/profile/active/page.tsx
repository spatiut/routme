'use client';

import { useEffect, useState } from 'react';
import bookingApi from '@/lib/bookingapi';
import ActiveBookingCard from '@/components/activebookingcar';
import { useRenterProfile } from '../renterclientlayout';
import { useAuth } from '@/context/authcontext';
import toast from 'react-hot-toast';
import { isWithinActionWindow } from '@/utils/booking-time';
import { Car, Calendar, Clock, AlertCircle, CheckCircle, MapPin, User, CreditCard, Activity } from 'lucide-react';

export default function RenterActivePage() {
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalActive: 0,
    upcomingPickups: 0,
    pendingReturns: 0,
    totalValue: 0
  });
  const renter = useRenterProfile();
  const { user } = useAuth();

  useEffect(() => {
    const fetchBookings = async () => {
      try {
        const res = await bookingApi.get('/renter-bookings/active');
        const sorted = res.data.sort((a: any, b: any) => {
          const aTime = new Date(`${a.startDate}T${a.startTime}`).getTime();
          const bTime = new Date(`${b.startDate}T${b.startTime}`).getTime();
          return aTime - bTime;
        });
        setBookings(sorted);
        
        // Calculate stats
        const upcomingPickups = sorted.filter((b: any) => 
          isWithinActionWindow(b.startDate, b.startTime) && !b.isPickedUpByRenter
        ).length;
        
        const pendingReturns = sorted.filter((b: any) => 
          isWithinActionWindow(b.endDate, b.endTime) && !b.isReturnedByRenter
        ).length;
        
        const totalValue = sorted.reduce((sum: number, b: any) => 
          sum + parseFloat(b.totalPrice || '0'), 0
        );
        
        setStats({
          totalActive: sorted.length,
          upcomingPickups,
          pendingReturns,
          totalValue
        });
      } catch (err) {
        console.error('Aktif kiralamalar yüklenemedi:', err);
        toast.error('Aktif kiralamalar yüklenirken hata oluştu');
      } finally {
        setLoading(false);
      }
    };

    fetchBookings();
  }, []);

  const getStatusBadge = (booking: any) => {
    if (isWithinActionWindow(booking.startDate, booking.startTime) && !booking.isPickedUpByRenter) {
      return (
        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-orange-100 text-orange-800 border border-orange-200">
          <Clock className="w-3 h-3 mr-1" />
          Teslim Alınacak
        </span>
      );
    }
    
    if (isWithinActionWindow(booking.endDate, booking.endTime) && !booking.isReturnedByRenter) {
      return (
        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800 border border-blue-200">
          <MapPin className="w-3 h-3 mr-1" />
          Teslim Edilecek
        </span>
      );
    }
    
    switch (booking.status) {
      case 'approved':
        return (
          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800 border border-green-200">
            <CheckCircle className="w-3 h-3 mr-1" />
            Onaylandı
          </span>
        );
      case 'pending':
        return (
          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800 border border-yellow-200">
            <Clock className="w-3 h-3 mr-1" />
            Beklemede
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-600 border border-gray-200">
            <AlertCircle className="w-3 h-3 mr-1" />
            {booking.status}
          </span>
        );
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-gradient-to-br from-indigo-500 to-blue-600 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white"></div>
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Aktif Kiralamalar Yükleniyor</h3>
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
          <div className="bg-gradient-to-br from-slate-900 via-indigo-900 to-blue-900 p-8 text-white relative">
            <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-bl from-white opacity-5 rounded-full transform translate-x-32 -translate-y-32"></div>
            <div className="relative flex items-center gap-6">
              <div className="w-20 h-20 bg-gradient-to-br from-blue-400 to-indigo-500 rounded-2xl flex items-center justify-center shadow-xl">
                <Car className="w-10 h-10 text-white" />
              </div>
              <div className="flex-1">
                <h1 className="text-3xl font-bold mb-2">Aktif Kiralamalar</h1>
                <p className="text-blue-100 text-xl">Şu anda devam eden ve yaklaşan kiralamalarınız</p>
              </div>
              <div className="hidden md:flex items-center gap-6">
                <div className="text-center">
                  <div className="text-2xl font-bold">{stats.totalActive}</div>
                  <div className="text-blue-100 text-sm">Toplam Aktif</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold">₺{stats.totalValue.toLocaleString('tr-TR')}</div>
                  <div className="text-blue-100 text-sm">Toplam Değer</div>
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
                    <Activity className="w-6 h-6 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-600 mb-1">Aktif Kiralama</p>
                    <p className="text-2xl font-bold text-gray-900">{stats.totalActive}</p>
                  </div>
                </div>
              </div>

              <div className="bg-orange-50 rounded-xl p-6 border border-orange-100">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-orange-100 rounded-xl flex items-center justify-center">
                    <Clock className="w-6 h-6 text-orange-600" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-600 mb-1">Teslim Alınacak</p>
                    <p className="text-2xl font-bold text-gray-900">{stats.upcomingPickups}</p>
                  </div>
                </div>
              </div>

              <div className="bg-green-50 rounded-xl p-6 border border-green-100">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center">
                    <MapPin className="w-6 h-6 text-green-600" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-600 mb-1">Teslim Edilecek</p>
                    <p className="text-2xl font-bold text-gray-900">{stats.pendingReturns}</p>
                  </div>
                </div>
              </div>

              <div className="bg-purple-50 rounded-xl p-6 border border-purple-100">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center">
                    <CreditCard className="w-6 h-6 text-purple-600" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-600 mb-1">Toplam Değer</p>
                    <p className="text-2xl font-bold text-gray-900">₺{stats.totalValue.toLocaleString('tr-TR')}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bookings Section */}
        <div className="bg-white rounded-2xl shadow-lg border border-gray-200">
          <div className="p-6 border-b border-gray-200">
            <div className="flex items-center gap-3">
              <Calendar className="w-6 h-6 text-indigo-600" />
              <div>
                <h2 className="text-2xl font-semibold text-gray-900">Kiralama Detayları</h2>
                <p className="text-gray-600">Aktif kiralamalarınızın detaylı bilgileri</p>
              </div>
            </div>
          </div>

          <div className="p-6">
            {bookings.length === 0 ? (
              <div className="text-center py-16">
                <div className="w-24 h-24 bg-gray-100 rounded-2xl flex items-center justify-center mx-auto mb-6">
                  <Car className="w-12 h-12 text-gray-400" />
                </div>
                <h3 className="text-2xl font-semibold text-gray-900 mb-3">Henüz aktif kiralama yok</h3>
                <p className="text-gray-600 mb-8 max-w-md mx-auto">
                  Şu anda devam eden herhangi bir kiralama bulunmuyor. Yeni bir araç kiralamak için keşfet bölümünü ziyaret edin.
                </p>
                <button className="inline-flex items-center px-6 py-3 bg-gradient-to-r from-indigo-600 to-blue-600 text-white rounded-xl hover:from-indigo-700 hover:to-blue-700 transition-all font-medium shadow-lg">
                  <Car className="w-5 h-5 mr-2" />
                  Araç Kirala
                </button>
              </div>
            ) : (
              <div className="space-y-6">
                {bookings.map((booking) => {
                  const showPickupButton = isWithinActionWindow(booking.startDate, booking.startTime) && !booking.isPickedUpByRenter;
                  const showReturnButton = isWithinActionWindow(booking.endDate, booking.endTime) && !booking.isReturnedByRenter;

                  return (
                    <div key={booking.id} className="border border-gray-200 rounded-2xl p-8 hover:bg-gray-50 transition-all shadow-sm">
                      {/* Booking Header */}
                      <div className="flex items-center justify-between mb-6">
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 bg-gradient-to-br from-indigo-500 to-blue-600 rounded-xl flex items-center justify-center text-white font-bold">
                            {booking.vehicleBrand?.charAt(0) || 'A'}
                          </div>
                          <div>
                            <h3 className="text-xl font-semibold text-gray-900">
                              {booking.vehicleBrand} {booking.vehicleModel}
                            </h3>
                            <p className="text-gray-500">Plaka: {booking.vehiclePlate}</p>
                          </div>
                        </div>
                        {getStatusBadge(booking)}
                      </div>

                      {/* Host Info */}
                      <div className="flex items-center gap-3 mb-6 p-4 bg-gray-50 rounded-xl">
                        <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center">
                          {booking.hostProfilePhotoUrl ? (
                            <img 
                              src={booking.hostProfilePhotoUrl} 
                              alt="Host" 
                              className="w-10 h-10 rounded-full object-cover"
                            />
                          ) : (
                            <User className="w-5 h-5 text-gray-400" />
                          )}
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">{booking.hostFullName || booking.hostName}</p>
                          <p className="text-sm text-gray-500">Araç Sahibi</p>
                        </div>
                      </div>

                      {/* Booking Details Grid */}
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
                        <div className="flex items-center gap-3">
                          <Calendar className="w-5 h-5 text-green-500" />
                          <div>
                            <p className="text-sm text-gray-500">Başlangıç</p>
                            <p className="font-medium text-gray-900">{booking.startDate}</p>
                            <p className="text-sm text-gray-600">{booking.startTime}</p>
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-3">
                          <Calendar className="w-5 h-5 text-red-500" />
                          <div>
                            <p className="text-sm text-gray-500">Bitiş</p>
                            <p className="font-medium text-gray-900">{booking.endDate}</p>
                            <p className="text-sm text-gray-600">{booking.endTime}</p>
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-3">
                          <MapPin className="w-5 h-5 text-blue-500" />
                          <div>
                            <p className="text-sm text-gray-500">Konum</p>
                            <p className="font-medium text-gray-900 text-sm">{booking.dropoffLocation}</p>
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-3">
                          <CreditCard className="w-5 h-5 text-purple-500" />
                          <div>
                            <p className="text-sm text-gray-500">Toplam Tutar</p>
                            <p className="text-xl font-bold text-green-600">₺{booking.totalPrice}</p>
                          </div>
                        </div>
                      </div>

                      {/* Action Buttons */}
                      {(showPickupButton || showReturnButton) && (
                        <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t border-gray-200">
                          {showPickupButton && (
                            <button
                              onClick={async () => {
                                try {
                                  await bookingApi.patch(`/${booking.id}/pickup/renter`);
                                  toast.success('Araç başarıyla teslim alındı!');
                                  setBookings((prev) =>
                                    prev.map((item) => item.id === booking.id ? { ...item, isPickedUpByRenter: true } : item)
                                  );
                                } catch (err) {
                                  toast.error('İşlem başarısız oldu, tekrar deneyin.');
                                }
                              }}
                              className="flex-1 sm:flex-initial px-6 py-3 bg-gradient-to-r from-green-600 to-emerald-600 text-white rounded-xl hover:from-green-700 hover:to-emerald-700 transition-all font-medium shadow-lg flex items-center justify-center gap-2"
                            >
                              <CheckCircle className="w-5 h-5" />
                              Aracı Teslim Aldım
                            </button>
                          )}

                          {showReturnButton && (
                            <button
                              onClick={async () => {
                                try {
                                  await bookingApi.patch(`/${booking.id}/return/renter`);
                                  toast.success('Araç başarıyla teslim edildi!');
                                  setBookings((prev) =>
                                    prev.map((item) => item.id === booking.id ? { ...item, isReturnedByRenter: true } : item)
                                  );
                                } catch (err) {
                                  toast.error('İşlem başarısız oldu, tekrar deneyin.');
                                }
                              }}
                              className="flex-1 sm:flex-initial px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl hover:from-blue-700 hover:to-indigo-700 transition-all font-medium shadow-lg flex items-center justify-center gap-2"
                            >
                              <MapPin className="w-5 h-5" />
                              Aracı Teslim Ettim
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );  
}