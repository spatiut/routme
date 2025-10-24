'use client';

import { useEffect, useState } from 'react';
import bookingApi from '@/lib/bookingapi';
import PastBookingCard from '@/components/pastbookingcar';
import { useRenterProfile } from '../renterclientlayout';
import { Archive, Calendar, Clock, CheckCircle, Star, CreditCard, TrendingUp, MapPin, User, Award, MessageCircle } from 'lucide-react';
import Link from 'next/link';
import { formatDistanceToNow } from 'date-fns';
import { tr } from 'date-fns/locale';

export default function RenterHistoryPage() {
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalCompleted: 0,
    totalSpent: 0,
    averageRating: 4.5,
    lastBooking: null as any
  });
  const renter = useRenterProfile();

  useEffect(() => {
    const fetchBookings = async () => {
      try {
        const res = await bookingApi.get('/renter-bookings/history');
        const filtered = res.data.filter((b: any) => b.isReturnedByHost);
        const sorted = filtered.sort((a: any, b: any) => {
          const aDate = new Date(`${a.endDate}T${a.endTime}`).getTime();
          const bDate = new Date(`${b.endDate}T${b.endTime}`).getTime();
          return bDate - aDate; // Most recent first
        });
        
        setBookings(sorted);
        
        // Calculate stats
        const totalSpent = sorted.reduce((sum: number, b: any) => 
          sum + parseFloat(b.totalPrice || '0'), 0
        );
        
        const ratingsCount = sorted.filter((b: any) => b.rating).length;
        const averageRating = ratingsCount > 0 
          ? sorted.reduce((sum: number, b: any) => sum + (b.rating || 0), 0) / ratingsCount 
          : 4.5;
        
        setStats({
          totalCompleted: sorted.length,
          totalSpent,
          averageRating: parseFloat(averageRating.toFixed(1)),
          lastBooking: sorted[0] || null
        });
      } catch (err) {
        console.error('Geçmiş kiralamalar yüklenemedi:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchBookings();
  }, []);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'completed':
        return (
          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800 border border-green-200">
            <CheckCircle className="w-3 h-3 mr-1" />
            Tamamlandı
          </span>
        );
      case 'returned':
        return (
          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800 border border-blue-200">
            <Archive className="w-3 h-3 mr-1" />
            İade Edildi
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-600 border border-gray-200">
            <Clock className="w-3 h-3 mr-1" />
            {status}
          </span>
        );
    }
  };

  const renderStars = (rating: number) => {
    return (
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`w-4 h-4 ${
              star <= rating ? 'text-yellow-400 fill-current' : 'text-gray-300'
            }`}
          />
        ))}
        <span className="text-sm text-gray-600 ml-1">({rating})</span>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-gradient-to-br from-indigo-500 to-blue-600 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white"></div>
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Geçmiş Kiralamalar Yükleniyor</h3>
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
                <Archive className="w-10 h-10 text-white" />
              </div>
              <div className="flex-1">
                <h1 className="text-3xl font-bold mb-2">Geçmiş Kiralamalar</h1>
                <p className="text-purple-100 text-xl">Tamamlanmış kiralama geçmişiniz ve değerlendirmeler</p>
              </div>
              <div className="hidden md:flex items-center gap-6">
                <div className="text-center">
                  <div className="text-2xl font-bold">{stats.totalCompleted}</div>
                  <div className="text-purple-100 text-sm">Tamamlanan</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold">₺{stats.totalSpent.toLocaleString('tr-TR')}</div>
                  <div className="text-purple-100 text-sm">Toplam Harcama</div>
                </div>
              </div>
            </div>
          </div>

          {/* Stats Grid */}
          <div className="p-8">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <div className="bg-green-50 rounded-xl p-6 border border-green-100">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center">
                    <CheckCircle className="w-6 h-6 text-green-600" />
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
                    <CreditCard className="w-6 h-6 text-purple-600" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-600 mb-1">Toplam Harcama</p>
                    <p className="text-2xl font-bold text-gray-900">₺{stats.totalSpent.toLocaleString('tr-TR')}</p>
                  </div>
                </div>
              </div>

              <div className="bg-yellow-50 rounded-xl p-6 border border-yellow-100">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-yellow-100 rounded-xl flex items-center justify-center">
                    <Star className="w-6 h-6 text-yellow-600" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-600 mb-1">Ortalama Puan</p>
                    <p className="text-2xl font-bold text-gray-900">{stats.averageRating}</p>
                  </div>
                </div>
              </div>

              <div className="bg-blue-50 rounded-xl p-6 border border-blue-100">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
                    <TrendingUp className="w-6 h-6 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-600 mb-1">Son Kiralama</p>
                    <p className="text-sm font-bold text-gray-900">
                      {stats.lastBooking ? 
                        formatDistanceToNow(new Date(stats.lastBooking.endDate), { addSuffix: true, locale: tr }) : 
                        'Henüz yok'
                      }
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bookings Section */}
        <div className="bg-white rounded-2xl shadow-lg border border-gray-200">
          <div className="p-6 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Calendar className="w-6 h-6 text-indigo-600" />
                <div>
                  <h2 className="text-2xl font-semibold text-gray-900">Kiralama Geçmişi</h2>
                  <p className="text-gray-600">Tamamlanmış kiralamalarınızın detaylı bilgileri</p>
                </div>
              </div>
              {bookings.length > 0 && (
                <div className="text-sm text-gray-500">
                  {bookings.length} kiralama bulundu
                </div>
              )}
            </div>
          </div>

          <div className="p-6">
            {bookings.length === 0 ? (
              <div className="text-center py-16">
                <div className="w-24 h-24 bg-gray-100 rounded-2xl flex items-center justify-center mx-auto mb-6">
                  <Archive className="w-12 h-12 text-gray-400" />
                </div>
                <h3 className="text-2xl font-semibold text-gray-900 mb-3">Henüz geçmiş kiralama yok</h3>
                <p className="text-gray-600 mb-8 max-w-md mx-auto">
                  Henüz tamamlanmış bir kiralama bulunmuyor. İlk kiralamanızı yaparak deneyim kazanmaya başlayın.
                </p>
                <Link 
                  href="/cars"
                  className="inline-flex items-center px-6 py-3 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-xl hover:from-purple-700 hover:to-indigo-700 transition-all font-medium shadow-lg"
                >
                  <Archive className="w-5 h-5 mr-2" />
                  Araç Kiralama
                </Link>
              </div>
            ) : (
              <div className="space-y-6">
                {bookings.map((booking) => (
                  <div key={booking.id} className="border border-gray-200 rounded-2xl p-8 hover:bg-gray-50 transition-all shadow-sm">
                    {/* Booking Header */}
                    <div className="flex items-center justify-between mb-6">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-xl flex items-center justify-center text-white font-bold">
                          {booking.vehicleBrand?.charAt(0) || 'A'}
                        </div>
                        <div>
                          <h3 className="text-xl font-semibold text-gray-900">
                            {booking.vehicleBrand} {booking.vehicleModel}
                          </h3>
                          <p className="text-gray-500">
                            {formatDistanceToNow(new Date(booking.endDate), { addSuffix: true, locale: tr })}
                          </p>
                        </div>
                      </div>
                      {getStatusBadge(booking.status)}
                    </div>

                    {/* Booking Details Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
                      <div className="flex items-center gap-3">
                        <Calendar className="w-5 h-5 text-green-500" />
                        <div>
                          <p className="text-sm text-gray-500">Kiralama Tarihi</p>
                          <p className="font-medium text-gray-900">{booking.startDate}</p>
                          <p className="text-sm text-gray-600">{booking.endDate}</p>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-3">
                        <Clock className="w-5 h-5 text-blue-500" />
                        <div>
                          <p className="text-sm text-gray-500">Süre</p>
                          <p className="font-medium text-gray-900">{booking.startTime} - {booking.endTime}</p>
                          <p className="text-sm text-gray-600">Saatlik</p>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-3">
                        <CreditCard className="w-5 h-5 text-purple-500" />
                        <div>
                          <p className="text-sm text-gray-500">Ödenen Tutar</p>
                          <p className="text-xl font-bold text-green-600">₺{booking.totalPrice}</p>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-3">
                        <Star className="w-5 h-5 text-yellow-500" />
                        <div>
                          <p className="text-sm text-gray-500">Değerlendirme</p>
                          {booking.rating ? (
                            renderStars(booking.rating)
                          ) : (
                            <p className="text-sm text-gray-400">Değerlendirilmedi</p>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Additional Info */}
                    {booking.dropoffLocation && (
                      <div className="bg-gray-50 rounded-xl p-4 mb-4">
                        <div className="flex items-center gap-3">
                          <MapPin className="w-5 h-5 text-gray-400" />
                          <div>
                            <p className="text-sm text-gray-500">Teslim Konumu</p>
                            <p className="font-medium text-gray-900">{booking.dropoffLocation}</p>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Action Buttons */}
                    <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t border-gray-200">
                      {!booking.isReviewed && (
                        <Link
                          href={`/review/${booking.id}`}
                          className="flex-1 sm:flex-initial px-6 py-3 bg-gradient-to-r from-yellow-500 to-orange-500 text-white rounded-xl hover:from-yellow-600 hover:to-orange-600 transition-all font-medium shadow-lg flex items-center justify-center gap-2"
                        >
                          <Star className="w-5 h-5" />
                          Değerlendir
                        </Link>
                      )}
                      
                      <Link
                        href={`/profile/booking/${booking.id}`}
                        className="flex-1 sm:flex-initial px-6 py-3 bg-gradient-to-r from-gray-600 to-gray-700 text-white rounded-xl hover:from-gray-700 hover:to-gray-800 transition-all font-medium shadow-lg flex items-center justify-center gap-2"
                      >
                        <MessageCircle className="w-5 h-5" />
                        Detayları Görüntüle
                      </Link>
                      
                      <button
                        onClick={() => {
                          // Restart booking functionality could be implemented here
                          console.log('Restart booking for', booking.id);
                        }}
                        className="flex-1 sm:flex-initial px-6 py-3 bg-gradient-to-r from-green-600 to-emerald-600 text-white rounded-xl hover:from-green-700 hover:to-emerald-700 transition-all font-medium shadow-lg flex items-center justify-center gap-2"
                      >
                        <TrendingUp className="w-5 h-5" />
                        Tekrar Kirala
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
