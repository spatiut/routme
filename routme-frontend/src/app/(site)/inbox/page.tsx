'use client';

import { useEffect, useState } from 'react';
import chatApi from '@/lib/chatapi';
import Link from 'next/link';
import { useAuth } from '@/context/authcontext';
import { formatDistanceToNow } from 'date-fns';
import { tr } from 'date-fns/locale';
import { MessageCircle, Calendar, MapPin, Clock, User, Car, ArrowRight, Star, Shield, Plus } from 'lucide-react';

const DEFAULT_AVATAR = "data:image/svg+xml,%3csvg width='40' height='40' xmlns='http://www.w3.org/2000/svg'%3e%3crect width='40' height='40' fill='%23e5e7eb'/%3e%3cpath d='M20 8a6 6 0 1 0 0 12 6 6 0 0 0 0-12zM9 30a11 11 0 1 1 22 0v2H9v-2z' fill='%23a1a1aa'/%3e%3c/svg%3e";

type Booking = {
  id: string;
  vehicleTitle?: string;
  startDate: string;
  endDate: string;
  hasConversation: boolean;
  totalPrice?: string;
  status?: string;
  vehiclePlate?: string;
  hostFullName?: string;
  renterFullName?: string;
  hostProfilePhotoUrl?: string;
  renterProfilePhotoUrl?: string;
  hostId?: number;
  renterId?: number;
  vehicleId?: number;
  onlineUsers?: string[];
  userCount?: number;
};

export default function InboxHomePage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  useEffect(() => {
    const fetchInboxContext = async () => {
      try {
        const res = await chatApi.get('/chat/inbox/context');
        setBookings(res.data);
      } catch (err) {
        // Handle error silently
      } finally {
        setLoading(false);
      }
    };

    fetchInboxContext();
  }, []);

  const isUserOnline = (onlineUsers?: string[], userId?: string | number) => {
    if (!onlineUsers || !userId) return false;
    return onlineUsers.includes(String(userId));
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
        <div className="text-center">
          <div className="w-16 h-16 bg-gradient-to-br from-indigo-500 to-blue-600 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white"></div>
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Rezervasyonlar Yükleniyor</h3>
          <p className="text-gray-600">Lütfen bekleyin...</p>
        </div>
      </div>
    );
  }

  const availableBookings = bookings.filter((b) => !b.hasConversation);
  const currentUserId = user?.id ? String(user.id) : null;

  const uniqueBookings = availableBookings.filter(
    (booking, index, self) =>
      index === self.findIndex((b) => b.id === booking.id)
  );

  const getStatusBadge = (status?: string) => {
    switch (status) {
      case 'approved':
        return (
          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800 border border-green-200">
            <div className="w-1.5 h-1.5 bg-green-500 rounded-full mr-2"></div>
            Onaylandı
          </span>
        );
      case 'pending':
        return (
          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800 border border-yellow-200">
            <div className="w-1.5 h-1.5 bg-yellow-500 rounded-full mr-2"></div>
            Beklemede
          </span>
        );
      case 'active':
        return (
          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800 border border-blue-200">
            <div className="w-1.5 h-1.5 bg-blue-500 rounded-full mr-2"></div>
            Aktif
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-600 border border-gray-200">
            <div className="w-1.5 h-1.5 bg-gray-400 rounded-full mr-2"></div>
            {status || 'Bilinmeyen'}
          </span>
        );
    }
  };

  return (
    <div className="min-h-full bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      <div className="max-w-6xl mx-auto p-8 space-y-8">
        {/* Enhanced Header */}
        <div className="text-center mb-12">
          <div className="w-20 h-20 bg-gradient-to-br from-indigo-500 to-blue-600 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg">
            <MessageCircle className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-3">Mesajlaşma Merkezi</h1>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            Rezervasyonlarınız için konuşma başlatın ve ev sahipleri veya kiracılarla iletişime geçin
          </p>
        </div>

        {!currentUserId ? (
          <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center shadow-lg">
            <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-6">
              <Shield className="w-8 h-8 text-red-600" />
            </div>
            <h3 className="text-2xl font-semibold text-gray-900 mb-3">Oturum Gerekli</h3>
            <p className="text-gray-600 mb-6 text-lg">Mesajlaşmaya başlamak için lütfen giriş yapın.</p>
            <Link
              href="/login"
              className="inline-flex items-center px-6 py-3 bg-gradient-to-r from-indigo-600 to-blue-600 text-white rounded-xl hover:from-indigo-700 hover:to-blue-700 transition-all font-medium shadow-lg"
            >
              Giriş Yap
              <ArrowRight className="w-4 h-4 ml-2" />
            </Link>
          </div>
        ) : uniqueBookings.length === 0 ? (
          <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center shadow-lg">
            <div className="w-20 h-20 bg-gray-50 rounded-2xl flex items-center justify-center mx-auto mb-6">
              <MessageCircle className="w-10 h-10 text-gray-400" />
            </div>
            <h3 className="text-2xl font-semibold text-gray-900 mb-3">Henüz Konuşma Yok</h3>
            <p className="text-gray-600 mb-8 text-lg max-w-lg mx-auto">
              Araç kiralama rezervasyonlarınız burada görünecek. İlk rezervasyonunuzu yaparak mesajlaşmaya başlayın.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link
                href="/cars"
                className="inline-flex items-center px-6 py-3 bg-gradient-to-r from-indigo-600 to-blue-600 text-white rounded-xl hover:from-indigo-700 hover:to-blue-700 transition-all font-medium shadow-lg"
              >
                <Car className="w-4 h-4 mr-2" />
                Araç Kirala
              </Link>
              <Link
                href="/become-host"
                className="inline-flex items-center px-6 py-3 bg-gradient-to-r from-green-600 to-emerald-600 text-white rounded-xl hover:from-green-700 hover:to-emerald-700 transition-all font-medium shadow-lg"
              >
                <Plus className="w-4 h-4 mr-2" />
                Ev Sahibi Ol
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Calendar className="w-6 h-6 text-indigo-600" />
                <h2 className="text-2xl font-bold text-gray-900">Mevcut Rezervasyonlar</h2>
              </div>
              <span className="bg-indigo-50 text-indigo-700 px-4 py-2 rounded-full text-sm font-medium border border-indigo-200">
                {uniqueBookings.length} rezervasyon
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {uniqueBookings.map((booking) => {
                const isHost = String(booking.hostId) === String(currentUserId);
                const otherUserName = isHost ? booking.renterFullName : booking.hostFullName;
                const otherUserPhoto = (isHost ? booking.renterProfilePhotoUrl : booking.hostProfilePhotoUrl) || DEFAULT_AVATAR;
                const otherUserId = isHost ? booking.renterId : booking.hostId;
                const otherUserOnline = isUserOnline(booking.onlineUsers, otherUserId);

                return (
                  <Link
                    key={booking.id}
                    href={`/inbox/${booking.id}`}
                    className="block group"
                  >
                    <div className="bg-white rounded-2xl border border-gray-200 p-6 hover:shadow-xl hover:border-indigo-200 transition-all duration-300 group-hover:scale-[1.02] relative overflow-hidden">
                      {/* Background Pattern */}
                      <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-indigo-50 to-blue-50 rounded-full transform translate-x-16 -translate-y-16 opacity-50"></div>
                      
                      <div className="relative">
                        {/* Header */}
                        <div className="flex items-center justify-between mb-4">
                          <div className="flex items-center gap-4">
                            <div className="relative">
                              <img
                                src={otherUserPhoto || DEFAULT_AVATAR}
                                alt={otherUserName || 'User'}
                                className="w-16 h-16 rounded-full object-cover border-3 border-white shadow-lg group-hover:border-indigo-200 transition-colors"
                                onError={(e) => {
                                  (e.target as HTMLImageElement).src = DEFAULT_AVATAR;
                                }}
                              />
                              {otherUserOnline && (
                                <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-green-500 rounded-full border-2 border-white shadow-sm">
                                  <div className="w-full h-full bg-green-400 rounded-full animate-pulse"></div>
                                </div>
                              )}
                            </div>
                            <div>
                              <h3 className="text-lg font-bold text-gray-900 group-hover:text-indigo-700 transition-colors">
                                {otherUserName || 'Kullanıcı'}
                              </h3>
                              <p className="text-sm text-gray-500">
                                {isHost ? 'Kiracı' : 'Ev Sahibi'}
                              </p>
                            </div>
                          </div>
                          {getStatusBadge(booking.status)}
                        </div>

                        {/* Booking Details */}
                        <div className="space-y-4 mb-6">
                          <div className="flex items-center gap-3 text-gray-600">
                            <Car className="w-5 h-5 text-indigo-500" />
                            <div>
                              <span className="font-medium text-gray-900">
                                {booking.vehicleTitle || 'Araç Bilgisi'}
                              </span>
                              {booking.vehiclePlate && (
                                <span className="text-sm text-gray-500 ml-2">
                                  ({booking.vehiclePlate})
                                </span>
                              )}
                            </div>
                          </div>
                          
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="flex items-center gap-3 text-gray-600">
                              <Calendar className="w-5 h-5 text-green-500" />
                              <div className="text-sm">
                                <div className="font-medium text-gray-900">{booking.startDate}</div>
                                <div className="text-gray-500">Başlangıç</div>
                              </div>
                            </div>
                            
                            <div className="flex items-center gap-3 text-gray-600">
                              <Clock className="w-5 h-5 text-red-500" />
                              <div className="text-sm">
                                <div className="font-medium text-gray-900">{booking.endDate}</div>
                                <div className="text-gray-500">Bitiş</div>
                              </div>
                            </div>
                          </div>

                          {booking.totalPrice && (
                            <div className="flex items-center justify-between bg-gray-50 rounded-xl p-4">
                              <span className="text-gray-600 font-medium">Toplam Tutar</span>
                              <span className="text-xl font-bold text-green-600">
                                ₺{parseFloat(booking.totalPrice).toLocaleString('tr-TR')}
                              </span>
                            </div>
                          )}
                        </div>

                        {/* Action Area */}
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <MessageCircle className="w-5 h-5 text-indigo-500" />
                            <span className="text-indigo-600 font-medium">Mesajlaşmaya Başla</span>
                          </div>
                          <div className="w-10 h-10 bg-indigo-50 group-hover:bg-indigo-100 rounded-full flex items-center justify-center transition-colors">
                            <ArrowRight className="w-5 h-5 text-indigo-600 group-hover:translate-x-1 transition-transform" />
                          </div>
                        </div>

                        {/* Online Status */}
                        {otherUserOnline && (
                          <div className="mt-4 pt-4 border-t border-gray-100">
                            <div className="flex items-center gap-2 text-sm text-green-600">
                              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                              <span className="font-medium">{otherUserName} şu anda çevrimiçi</span>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}