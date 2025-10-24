'use client';

import { useEffect, useState } from 'react';
import bookingApi from '@/lib/bookingapi';
import toast from 'react-hot-toast';
import { isWithinActionWindow } from '@/utils/booking-time';
import { Calendar, Clock, CheckCircle, XCircle, User, Car, DollarSign, MapPin, AlertCircle } from 'lucide-react';
import { BookingApprovalCard } from '@/components/booking/BookingApprovalCard';

export default function HostBookingsPage() {
  const [activeBookings, setActiveBookings] = useState<any[]>([]);
  const [pendingBookings, setPendingBookings] = useState<any[]>([]);
  const [completedBookings, setCompletedBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalPending: 0,
    totalActive: 0,
    totalCompleted: 0,
    totalEarnings: 0
  });

  useEffect(() => {
    const fetchBookings = async () => {
      try {
        const [activeRes, historyRes] = await Promise.all([
          bookingApi.get('/host-bookings/active'),
          bookingApi.get('/host-bookings/history'),
        ]);

        const allActiveBookings = activeRes.data || [];
        
        // Separate pending and approved bookings
        const pending = allActiveBookings.filter((b: any) => b.status === 'pending');
        const approved = allActiveBookings.filter((b: any) => b.status === 'approved');
        const completed = historyRes.data || [];
        
        setPendingBookings(pending);
        setActiveBookings(approved);
        setCompletedBookings(completed);

        // Calculate stats
        const totalEarnings = [...approved, ...completed].reduce((sum: number, booking: any) => 
          sum + (parseFloat(booking.totalPrice) || 0), 0
        );

        setStats({
          totalPending: pending.length,
          totalActive: approved.length,
          totalCompleted: completed.length,
          totalEarnings
        });
      } catch (err) {
        console.error('Booking verileri alınamadı:', err);
        toast.error('Rezervasyon verileri yüklenirken hata oluştu');
      } finally {
        setLoading(false);
      }
    };

    fetchBookings();
  }, []);

  const handleBookingStatusChange = (bookingId: string, newStatus: 'approved' | 'rejected') => {
    setPendingBookings(prev => prev.filter(b => b.id !== bookingId));
    
    if (newStatus === 'approved') {
      const approvedBooking = pendingBookings.find(b => b.id === bookingId);
      if (approvedBooking) {
        setActiveBookings(prev => [...prev, { ...approvedBooking, status: 'approved' }]);
        setStats(prev => ({
          ...prev,
          totalPending: prev.totalPending - 1,
          totalActive: prev.totalActive + 1
        }));
      }
    } else {
      setStats(prev => ({
        ...prev,
        totalPending: prev.totalPending - 1
      }));
    }
  };

  const handlePickupByHost = async (bookingId: string) => {
    try {
      await bookingApi.patch(`/${bookingId}/pickup/host`);
      toast.success('Araç teslim edildi.');
      setActiveBookings((prev) =>
        prev.map((b) => b.id === bookingId ? { ...b, isPickedUpByHost: true } : b)
      );
    } catch (err) {
      toast.error('İşlem başarısız.');
    }
  };

  const handleReturnByHost = async (bookingId: string) => {
    try {
      await bookingApi.patch(`/${bookingId}/return`);
      toast.success('Araç teslim alındı.');
      setActiveBookings((prev) =>
        prev.map((b) => b.id === bookingId ? { ...b, isReturnedByHost: true } : b)
      );
    } catch (err) {
      toast.error('İşlem başarısız.');
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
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
      case 'rejected':
        return (
          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800 border border-red-200">
            <XCircle className="w-3 h-3 mr-1" />
            Reddedildi
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-600 border border-gray-200">
            <AlertCircle className="w-3 h-3 mr-1" />
            {status}
          </span>
        );
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white"></div>
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Rezervasyonlar Yükleniyor</h3>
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
              <div className="w-20 h-20 bg-gradient-to-br from-purple-400 to-indigo-500 rounded-2xl flex items-center justify-center shadow-xl">
                <Calendar className="w-10 h-10 text-white" />
              </div>
              <div className="flex-1">
                <h1 className="text-3xl font-bold mb-2">Rezervasyon Yönetimi</h1>
                <p className="text-purple-100 text-xl">Tüm rezervasyon isteklerinizi buradan yönetin</p>
              </div>
              <div className="hidden md:flex items-center gap-6">
                <div className="text-center">
                  <div className="text-2xl font-bold">{stats.totalPending}</div>
                  <div className="text-purple-100 text-sm">Bekleyen</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold">{stats.totalActive}</div>
                  <div className="text-purple-100 text-sm">Aktif</div>
                </div>
              </div>
            </div>
          </div>

          {/* Stats Grid */}
          <div className="p-8">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <div className="bg-yellow-50 rounded-xl p-6 border border-yellow-100">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-yellow-100 rounded-xl flex items-center justify-center">
                    <Clock className="w-6 h-6 text-yellow-600" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-600 mb-1">Bekleyen İstekler</p>
                    <p className="text-2xl font-bold text-gray-900">{stats.totalPending}</p>
                  </div>
                </div>
              </div>

              <div className="bg-green-50 rounded-xl p-6 border border-green-100">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center">
                    <CheckCircle className="w-6 h-6 text-green-600" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-600 mb-1">Aktif Rezervasyon</p>
                    <p className="text-2xl font-bold text-gray-900">{stats.totalActive}</p>
                  </div>
                </div>
              </div>

              <div className="bg-blue-50 rounded-xl p-6 border border-blue-100">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
                    <Calendar className="w-6 h-6 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-600 mb-1">Tamamlanan</p>
                    <p className="text-2xl font-bold text-gray-900">{stats.totalCompleted}</p>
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
                    <p className="text-2xl font-bold text-gray-900">₺{stats.totalEarnings.toLocaleString('tr-TR')}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Pending Approvals */}
        {pendingBookings.length > 0 && (
          <div className="bg-white rounded-2xl shadow-lg border border-gray-200">
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-center gap-3">
                <Clock className="w-6 h-6 text-yellow-600" />
                <div>
                  <h2 className="text-2xl font-semibold text-gray-900">Onay Bekleyen Rezervasyonlar</h2>
                  <p className="text-gray-600">Bu rezervasyonlar sizin onayınızı bekliyor</p>
                </div>
              </div>
            </div>
            
            <div className="p-6 space-y-6">
              {pendingBookings.map((booking) => (
                <BookingApprovalCard
                  key={booking.id}
                  booking={booking}
                  onStatusChange={handleBookingStatusChange}
                />
              ))}
            </div>
          </div>
        )}

        {/* Active Bookings */}
        <div className="bg-white rounded-2xl shadow-lg border border-gray-200">
          <div className="p-6 border-b border-gray-200">
            <div className="flex items-center gap-3">
              <CheckCircle className="w-6 h-6 text-green-600" />
              <div>
                <h2 className="text-2xl font-semibold text-gray-900">Aktif Rezervasyonlar</h2>
                <p className="text-gray-600">Onaylanmış ve devam eden rezervasyonlar</p>
              </div>
            </div>
          </div>

          <div className="p-6">
            {activeBookings.length === 0 ? (
              <div className="text-center py-16">
                <div className="w-20 h-20 bg-gray-100 rounded-2xl flex items-center justify-center mx-auto mb-6">
                  <Calendar className="w-10 h-10 text-gray-400" />
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-3">Şu anda aktif rezervasyon yok</h3>
                <p className="text-gray-600">Yeni rezervasyonlar buraya görünecek</p>
              </div>
            ) : (
              <div className="space-y-6">
                {activeBookings.map((booking) => {
                  const showPickupButton =
                    isWithinActionWindow(booking.startDate, booking.startTime) &&
                    !booking.isPickedUpByHost;
                  const showReturnButton =
                    isWithinActionWindow(booking.endDate, booking.endTime) &&
                    !booking.isReturnedByHost;

                  return (
                    <div key={booking.id} className="border border-gray-200 rounded-2xl p-8 hover:bg-gray-50 transition-all shadow-sm">
                      {/* Booking Header */}
                      <div className="flex items-center justify-between mb-6">
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 bg-gradient-to-br from-green-400 to-emerald-500 rounded-xl flex items-center justify-center text-white">
                            <CheckCircle className="w-6 h-6" />
                          </div>
                          <div>
                            <h3 className="text-xl font-semibold text-gray-900">{booking.renterFullName}</h3>
                            <p className="text-gray-500">Onaylanmış Rezervasyon</p>
                          </div>
                        </div>
                        {getStatusBadge(booking.status)}
                      </div>

                      {/* Vehicle & Date Info */}
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
                        <div className="space-y-4">
                          <div className="flex items-center gap-3">
                            <Car className="w-5 h-5 text-blue-500" />
                            <div>
                              <p className="text-sm text-gray-500">Araç</p>
                              <p className="font-medium text-gray-900">
                                {booking.vehicleBrand} {booking.vehicleModel} ({booking.vehiclePlate})
                              </p>
                            </div>
                          </div>
                          
                          <div className="flex items-center gap-3">
                            <Calendar className="w-5 h-5 text-green-500" />
                            <div>
                              <p className="text-sm text-gray-500">Tarih</p>
                              <p className="font-medium text-gray-900">
                                {booking.startDate} - {booking.endDate}
                              </p>
                            </div>
                          </div>
                          
                          <div className="flex items-center gap-3">
                            <Clock className="w-5 h-5 text-purple-500" />
                            <div>
                              <p className="text-sm text-gray-500">Saat</p>
                              <p className="font-medium text-gray-900">
                                {booking.startTime} - {booking.endTime}
                              </p>
                            </div>
                          </div>
                        </div>

                        {/* Price & Status */}
                        <div className="space-y-4">
                          <div className="flex items-center gap-3">
                            <DollarSign className="w-5 h-5 text-green-500" />
                            <div>
                              <p className="text-sm text-gray-500">Toplam Tutar</p>
                              <p className="text-2xl font-bold text-green-600">₺{booking.totalPrice}</p>
                            </div>
                          </div>
                          
                          <div className="flex flex-wrap gap-2">
                            {booking.isPickedUpByHost && (
                              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                                <CheckCircle className="w-3 h-3 mr-1" />
                                Teslim Edildi
                              </span>
                            )}
                            {booking.isReturnedByHost && (
                              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-purple-100 text-purple-800">
                                <CheckCircle className="w-3 h-3 mr-1" />
                                Teslim Alındı
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Action Buttons */}
                      {(showPickupButton || showReturnButton) && (
                        <div className="flex gap-3 pt-6 border-t border-gray-200">
                          {showPickupButton && (
                            <button
                              onClick={() => handlePickupByHost(booking.id)}
                              className="flex-1 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-medium py-3 px-6 rounded-xl transition-all shadow-lg flex items-center justify-center gap-2"
                            >
                              <CheckCircle className="w-5 h-5" />
                              Aracı Teslim Ettim
                            </button>
                          )}

                          {showReturnButton && (
                            <button
                              onClick={() => handleReturnByHost(booking.id)}
                              className="flex-1 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-medium py-3 px-6 rounded-xl transition-all shadow-lg flex items-center justify-center gap-2"
                            >
                              <CheckCircle className="w-5 h-5" />
                              Aracı Teslim Aldım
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

        {/* Completed Bookings */}
        <div className="bg-white rounded-2xl shadow-lg border border-gray-200">
          <div className="p-6 border-b border-gray-200">
            <div className="flex items-center gap-3">
              <Calendar className="w-6 h-6 text-blue-600" />
              <div>
                <h2 className="text-2xl font-semibold text-gray-900">Tamamlanmış Rezervasyonlar</h2>
                <p className="text-gray-600">Geçmişte tamamlanan rezervasyonlar</p>
              </div>
            </div>
          </div>

          <div className="p-6">
            {completedBookings.length === 0 ? (
              <div className="text-center py-16">
                <div className="w-20 h-20 bg-gray-100 rounded-2xl flex items-center justify-center mx-auto mb-6">
                  <CheckCircle className="w-10 h-10 text-gray-400" />
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-3">Henüz tamamlanmış rezervasyon yok</h3>
                <p className="text-gray-600">Tamamlanan rezervasyonlar burada görünecek</p>
              </div>
            ) : (
              <div className="space-y-4">
                {completedBookings.slice(0, 10).map((booking) => (
                  <div key={booking.id} className="border border-gray-200 rounded-xl p-6 hover:bg-gray-50 transition-all">
                    <div className="flex items-center justify-between">
                      <div className="space-y-2">
                        <p className="font-semibold text-gray-900">{booking.renterFullName}</p>
                        <p className="text-sm text-gray-600">
                          {booking.vehicleBrand} {booking.vehicleModel} • {booking.startDate} - {booking.endDate}
                        </p>
                      </div>
                      <div className="text-right space-y-2">
                        <p className="text-xl font-bold text-green-600">₺{booking.totalPrice}</p>
                        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-600">
                          <CheckCircle className="w-3 h-3 mr-1" />
                          Tamamlandı
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
                
                {completedBookings.length > 10 && (
                  <div className="text-center pt-4 border-t border-gray-200">
                    <p className="text-gray-500">
                      +{completedBookings.length - 10} rezervasyon daha
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}