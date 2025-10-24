'use client';

import { useAuth } from '@/context/authcontext';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import bookingApi from '@/lib/bookingapi';
import { User, Star, Car, Calendar, CreditCard, Crown, Shield, Phone, Mail, Clock, Award, Settings, Heart, MessageCircle, TrendingUp, AlertCircle, CheckCircle } from 'lucide-react';
import Link from 'next/link';
import { formatDistanceToNow } from 'date-fns';
import { tr } from 'date-fns/locale';

export default function ProfilePage() {
  const { user, loading, setUser } = useAuth();
  const router = useRouter();
  const [hostLoading, setHostLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [bookings, setBookings] = useState<any[]>([]);
  const [profileStats, setProfileStats] = useState({
    totalBookings: 0,
    completedBookings: 0,
    totalSpent: 0,
    joinDate: '',
    avgRating: 4.8
  });

  useEffect(() => {
    if (!loading) {
      if (!user) {
        router.replace('/login');
      } else if (user.isRenter !== true) {
        router.replace('/');
      } else {
        console.log('👤 User object:', user); // Debug user properties
        fetchData();
      }
    }
  }, [loading, user, router]);

  const fetchData = async () => {
    try {
      // First fetch bookings, then calculate stats
      await fetchBookings();
    } catch (error) {
      console.error('Veri yükleme hatası:', error);
    }
  };

  const fetchBookings = async () => {
    try {
      const [activeRes, historyRes] = await Promise.all([
        bookingApi.get('/renter-bookings/active'),
        bookingApi.get('/renter-bookings/history')
      ]);
      
      const allBookings = [...activeRes.data, ...historyRes.data];
      setBookings(activeRes.data); // Keep only active for display
      
      // Calculate comprehensive profile stats
      const totalBookings = allBookings.length;
      const completedBookings = historyRes.data.filter((b: any) => b.isReturnedByHost).length;
      const totalSpent = allBookings.reduce((sum: number, b: any) => 
        sum + parseFloat(b.totalPrice || '0'), 0
      );
      
      // Calculate average rating from reviews
      const reviewedBookings = allBookings.filter((b: any) => b.hostRating);
      const avgRating = reviewedBookings.length > 0 
        ? reviewedBookings.reduce((sum: number, b: any) => sum + (b.hostRating || 0), 0) / reviewedBookings.length 
        : 0;
      
      setProfileStats({
        totalBookings,
        completedBookings,
        totalSpent,
        joinDate: new Date().toISOString(),
        avgRating: parseFloat(avgRating.toFixed(1))
      });
    } catch (error) {
      console.error('Booking verisi alınamadı:', error);
      // Set default stats if data fetching fails
      setProfileStats({
        totalBookings: 0,
        completedBookings: 0,
        totalSpent: 0,
        joinDate: new Date().toISOString(),
        avgRating: 0
      });
    }
  };

  const fetchProfileStats = async () => {
    // This function is now integrated into fetchBookings
    // Remove duplicate logic
  };

  const handleBecomeHost = async () => {
    setHostLoading(true);
    setMessage("");

    try {
      const res = await api.post("/user-profile/become-host");
      const updatedRole = res.data.data.role;

      if (user) {
        setUser({ ...user, role: updatedRole });
      }

      setMessage("🎉 Artık bir hostsunuz!");
    } catch (err: any) {
      console.error("Host yapma hatası:", err);
      setMessage(err.response?.data?.message || "Bir hata oluştu.");
    } finally {
      setHostLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-gradient-to-br from-indigo-500 to-blue-600 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white"></div>
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Profil Yükleniyor</h3>
          <p className="text-gray-600">Lütfen bekleyin...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-red-50 to-pink-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Shield className="w-8 h-8 text-red-600" />
          </div>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Erişim Engellendi</h2>
          <p className="text-red-600">Kullanıcı bilgisi alınamadı.</p>
        </div>
      </div>
    );
  }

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
      default:
        return (
          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-600 border border-gray-200">
            <AlertCircle className="w-3 h-3 mr-1" />
            {status}
          </span>
        );
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      <div className="max-w-7xl mx-auto p-8 space-y-8">
        {/* Enhanced Profile Header */}
        <div className="bg-white rounded-2xl shadow-xl border border-gray-200 overflow-hidden">
          <div className="bg-gradient-to-br from-slate-900 via-indigo-900 to-blue-900 p-8 text-white relative">
            <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-bl from-white opacity-5 rounded-full transform translate-x-32 -translate-y-32"></div>
            <div className="relative flex items-center gap-6">
              <div className="w-24 h-24 bg-gradient-to-br from-blue-400 to-indigo-500 rounded-2xl flex items-center justify-center shadow-xl overflow-hidden">
                {(user as any).profilePhotoUrl || (user as any).profilePhoto || (user as any).avatar || (user as any).photoUrl ? (
                  <img 
                    src={(user as any).profilePhotoUrl || (user as any).profilePhoto || (user as any).avatar || (user as any).photoUrl} 
                    alt="Profil Fotoğrafı" 
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <User className="w-12 h-12 text-white" />
                )}
              </div>
              <div className="flex-1">
                <h1 className="text-3xl font-bold mb-2">Hoş Geldiniz!</h1>
                <p className="text-blue-100 text-xl mb-3">{user.email}</p>
              </div>
            </div>
          </div>

          {/* Profile Stats Grid */}
          <div className="p-8">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <div className="bg-blue-50 rounded-xl p-6 border border-blue-100">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
                    <Calendar className="w-6 h-6 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-600 mb-1">Toplam Rezervasyon</p>
                    <p className="text-2xl font-bold text-gray-900">{profileStats.totalBookings}</p>
                  </div>
                </div>
              </div>

              <div className="bg-green-50 rounded-xl p-6 border border-green-100">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center">
                    <CheckCircle className="w-6 h-6 text-green-600" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-600 mb-1">Tamamlanan</p>
                    <p className="text-2xl font-bold text-gray-900">{profileStats.completedBookings}</p>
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
                    <p className="text-2xl font-bold text-gray-900">₺{profileStats.totalSpent.toLocaleString('tr-TR')}</p>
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
                    <p className="text-2xl font-bold text-gray-900">
                      {profileStats.avgRating > 0 ? profileStats.avgRating : 'Henüz yok'}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Profile Information Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Account Details */}
          <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6">
            <div className="flex items-center gap-3 mb-6">
              <User className="w-6 h-6 text-indigo-600" />
              <h3 className="text-xl font-semibold text-gray-900">Hesap Bilgileri</h3>
            </div>
            <div className="space-y-4">
              <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                <Mail className="w-5 h-5 text-gray-400" />
                <div>
                  <p className="text-sm text-gray-500">E-posta</p>
                  <p className="font-medium text-gray-900">{user.email}</p>
                </div>
              </div>
              <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                <User className="w-5 h-5 text-gray-400" />
                <div>
                  <p className="text-sm text-gray-500">Kullanıcı ID</p>
                  <p className="font-medium text-gray-900">#{user.id}</p>
                </div>
              </div>
              {user.phoneNumber && (
                <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                  <Phone className="w-5 h-5 text-gray-400" />
                  <div>
                    <p className="text-sm text-gray-500">Telefon</p>
                    <p className="font-medium text-gray-900">{user.phoneNumber}</p>
                  </div>
                </div>
              )}
              <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                <Calendar className="w-5 h-5 text-gray-400" />
                <div>
                  <p className="text-sm text-gray-500">Üyelik Tarihi</p>
                  <p className="font-medium text-gray-900">
                    {new Date().toLocaleDateString('tr-TR', { 
                      year: 'numeric', 
                      month: 'long', 
                      day: 'numeric' 
                    })}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Permissions & Status */}
          <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6">
            <div className="flex items-center gap-3 mb-6">
              <Shield className="w-6 h-6 text-indigo-600" />
              <h3 className="text-xl font-semibold text-gray-900">Yetki Durumu</h3>
            </div>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div className="flex items-center gap-3">
                  <Car className="w-5 h-5 text-blue-500" />
                  <span className="font-medium text-gray-900">Kiracı Statüsü</span>
                </div>
                <span className={`px-3 py-1 rounded-full text-xs font-medium ${user.isRenter ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'}`}>
                  {user.isRenter ? 'Aktif' : 'Pasif'}
                </span>
              </div>
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div className="flex items-center gap-3">
                  <Star className="w-5 h-5 text-yellow-500" />
                  <span className="font-medium text-gray-900">Host Statüsü</span>
                </div>
                <span className={`px-3 py-1 rounded-full text-xs font-medium ${user.isHost ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'}`}>
                  {user.isHost ? 'Aktif' : 'Pasif'}
                </span>
              </div>
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div className="flex items-center gap-3">
                  <Award className="w-5 h-5 text-purple-500" />
                  <span className="font-medium text-gray-900">Güvenilirlik</span>
                </div>
                <span className="px-3 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                  Doğrulanmış
                </span>
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6">
            <div className="flex items-center gap-3 mb-6">
              <Settings className="w-6 h-6 text-indigo-600" />
              <h3 className="text-xl font-semibold text-gray-900">Hızlı İşlemler</h3>
            </div>
            <div className="space-y-3">
              <Link 
                href="/settings"
                className="flex items-center gap-3 w-full p-3 text-gray-700 hover:bg-indigo-50 hover:text-indigo-700 rounded-lg transition-all group"
              >
                <Settings className="w-5 h-5 group-hover:text-indigo-600" />
                <span className="font-medium">Profil Ayarları</span>
              </Link>
              <Link 
                href="/favorites"
                className="flex items-center gap-3 w-full p-3 text-gray-700 hover:bg-red-50 hover:text-red-700 rounded-lg transition-all group"
              >
                <Heart className="w-5 h-5 group-hover:text-red-600" />
                <span className="font-medium">Favori Araçlar</span>
              </Link>
              <Link 
                href="/inbox"
                className="flex items-center gap-3 w-full p-3 text-gray-700 hover:bg-blue-50 hover:text-blue-700 rounded-lg transition-all group"
              >
                <MessageCircle className="w-5 h-5 group-hover:text-blue-600" />
                <span className="font-medium">Mesajlarım</span>
              </Link>
              <Link 
                href="/profile/active"
                className="flex items-center gap-3 w-full p-3 text-gray-700 hover:bg-green-50 hover:text-green-700 rounded-lg transition-all group"
              >
                <TrendingUp className="w-5 h-5 group-hover:text-green-600" />
                <span className="font-medium">Rezervasyonlar</span>
              </Link>
            </div>
          </div>
        </div>

        {/* Become Host Promotional Card */}
        {user.isRenter && !user.isHost && (
          <div className="bg-white rounded-2xl shadow-xl border border-gray-200 overflow-hidden">
            <div className="bg-gradient-to-r from-yellow-400 via-orange-500 to-red-500 p-8 text-white relative">
              <div className="absolute top-0 right-0 w-48 h-48 bg-white opacity-10 rounded-full transform translate-x-24 -translate-y-24"></div>
              <div className="relative flex items-center gap-6">
                <div className="w-16 h-16 bg-white bg-opacity-20 rounded-2xl flex items-center justify-center">
                  <Star className="w-8 h-8 text-white" />
                </div>
                <div className="flex-1">
                  <h3 className="text-2xl font-bold mb-2">Aracınızı Kiraya Verin!</h3>
                  <p className="text-yellow-100 text-lg mb-4">Host olarak aylık binlerce lira kazanmaya başlayın</p>
                  <div className="flex items-center gap-6 text-sm">
                    <div className="flex items-center gap-2">
                      <CheckCircle className="w-4 h-4" />
                      <span>Güvenli platform</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <CheckCircle className="w-4 h-4" />
                      <span>Esnek çalışma</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <CheckCircle className="w-4 h-4" />
                      <span>Yüksek kazanç</span>
                    </div>
                  </div>
                </div>
                <button
                  onClick={handleBecomeHost}
                  disabled={hostLoading}
                  className="px-8 py-4 bg-white bg-opacity-90 text-orange-600 rounded-xl hover:bg-opacity-100 transition-all font-bold disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-3 shadow-lg"
                >
                  {hostLoading ? (
                    <>
                      <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-orange-600"></div>
                      Yükleniyor...
                    </>
                  ) : (
                    <>
                      <Star className="w-5 h-5" />
                      Host Olmaya Başla
                    </>
                  )}
                </button>
              </div>
            </div>
            {message && (
              <div className={`p-4 ${message.includes('🎉') ? 'bg-green-50 text-green-700 border-t border-green-200' : 'bg-red-50 text-red-700 border-t border-red-200'}`}>
                <div className="flex items-center gap-2">
                  {message.includes('🎉') ? (
                    <CheckCircle className="w-5 h-5 text-green-600" />
                  ) : (
                    <AlertCircle className="w-5 h-5 text-red-600" />
                  )}
                  <span className="font-medium">{message}</span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Active Bookings Section */}
        <div className="bg-white rounded-2xl shadow-lg border border-gray-200">
          <div className="p-6 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Calendar className="w-6 h-6 text-indigo-600" />
                <div>
                  <h2 className="text-2xl font-semibold text-gray-900">Aktif Rezervasyonlar</h2>
                  <p className="text-gray-600">Şu anda devam eden kiralamalarınız</p>
                </div>
              </div>
              <Link 
                href="/profile/active"
                className="inline-flex items-center px-4 py-2 bg-indigo-50 text-indigo-700 rounded-lg hover:bg-indigo-100 transition-colors font-medium"
              >
                Tümünü Görüntüle
              </Link>
            </div>
          </div>

          <div className="p-6">
            {bookings.length === 0 ? (
              <div className="text-center py-12">
                <div className="w-20 h-20 bg-gray-100 rounded-2xl flex items-center justify-center mx-auto mb-6">
                  <Calendar className="w-10 h-10 text-gray-400" />
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-3">Henüz rezervasyon yok</h3>
                <p className="text-gray-600 mb-6 max-w-md mx-auto">İlk rezervasyonunuzu yapmak için geniş araç filomuzdan seçim yapın</p>
                <Link 
                  href="/cars"
                  className="inline-flex items-center px-6 py-3 bg-gradient-to-r from-indigo-600 to-blue-600 text-white rounded-xl hover:from-indigo-700 hover:to-blue-700 transition-all font-medium shadow-lg"
                >
                  <Car className="w-5 h-5 mr-2" />
                  Araç Kiralama
                </Link>
              </div>
            ) :
              <div className="space-y-4">
                {bookings.slice(0, 3).map((booking: any) => (
                  <div key={booking.id} className="border border-gray-200 rounded-xl p-6 hover:bg-gray-50 transition-colors">
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-4">
                        <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                        <div>
                          <span className="font-semibold text-gray-900 text-lg">Rezervasyon #{booking.bookingCode}</span>
                          <p className="text-gray-500 text-sm">{booking.vehicleTitle || 'Araç Bilgisi'}</p>
                        </div>
                      </div>
                      {getStatusBadge(booking.status)}
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      <div className="flex items-center gap-3 text-gray-600">
                        <Calendar className="w-5 h-5 text-green-500" />
                        <div>
                          <p className="text-sm text-gray-500">Tarih Aralığı</p>
                          <p className="font-medium text-gray-900">{booking.startDate} - {booking.endDate}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 text-gray-600">
                        <Clock className="w-5 h-5 text-blue-500" />
                        <div>
                          <p className="text-sm text-gray-500">Saat Aralığı</p>
                          <p className="font-medium text-gray-900">{booking.startTime} - {booking.endTime}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 text-gray-600">
                        <CreditCard className="w-5 h-5 text-purple-500" />
                        <div>
                          <p className="text-sm text-gray-500">Toplam Tutar</p>
                          <p className="font-bold text-green-600 text-lg">₺{booking.totalPrice}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
                
                {bookings.length > 3 && (
                  <div className="text-center pt-6 border-t border-gray-200">
                    <Link 
                      href="/profile/active"
                      className="text-indigo-600 hover:text-indigo-700 font-medium"
                    >
                      +{bookings.length - 3} rezervasyon daha görüntüle
                    </Link>
                  </div>
                )}
              </div>
            }
          </div>
        </div>
      </div>
    </div>
  );
}