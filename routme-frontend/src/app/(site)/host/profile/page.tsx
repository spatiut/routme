'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/authcontext';
import vehicleApi from '@/lib/vehicleapi';
import bookingApi from '@/lib/bookingapi';
import { 
  User, 
  Car, 
  Calendar, 
  TrendingUp, 
  Star, 
  Shield, 
  Plus, 
  Edit3, 
  Trash2, 
  DollarSign, 
  Clock, 
  MapPin,
  Award,
  Eye,
  BarChart3,
  Mail,
  Phone
} from 'lucide-react';
import Link from 'next/link';
import toast from 'react-hot-toast';

type Vehicle = {
  id: number;
  brand: string;
  model: string;
  year: number;
  color: string;
  pricePerDay: number;
  status?: string;
  totalBookings?: number;
  images?: string[];
};

type HostStats = {
  totalVehicles: number;
  totalBookings: number;
  totalEarnings: number;
  averageRating: number;
  responseRate: number;
  activeBookings: number;
};

export default function HostProfilePage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [hostBookings, setHostBookings] = useState<any[]>([]);
  const [selectedVehicleId, setSelectedVehicleId] = useState<number | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [stats, setStats] = useState<HostStats>({
    totalVehicles: 0,
    totalBookings: 0,
    totalEarnings: 0,
    averageRating: 4.8,
    responseRate: 95,
    activeBookings: 0
  });
  const [loadingData, setLoadingData] = useState(true);

  useEffect(() => {
    if (!loading) {
      if (!user) {
        router.replace('/login');
      } else if (!user.isHost) {
        router.replace('/');
      } else {
        fetchData();
      }
    }
  }, [loading, user, router]);

  const fetchData = async () => {
    try {
      setLoadingData(true);
      await Promise.all([
        fetchVehicles(),
        fetchHostBookings()
      ]);
    } catch (error) {
      console.error('Data loading error:', error);
    } finally {
      setLoadingData(false);
    }
  };

  const fetchVehicles = async () => {
    try {
      const res = await vehicleApi.get('/vehicles/my-vehicles');
      setVehicles(res.data || []);
      setStats(prev => ({ ...prev, totalVehicles: res.data?.length || 0 }));
    } catch (error) {
      console.error('Araçlar yüklenemedi:', error);
    }
  };

  const fetchHostBookings = async () => {
    try {
      const [activeRes, historyRes] = await Promise.all([
        bookingApi.get('/host-bookings/active'),
        bookingApi.get('/host-bookings/history')
      ]);
      
      const activeBookings = activeRes.data || [];
      const historyBookings = historyRes.data || [];
      const allBookings = [...activeBookings, ...historyBookings];
      
      setHostBookings(allBookings);
      
      // Calculate stats
      const totalEarnings = allBookings.reduce((sum: number, booking: any) => 
        sum + (parseFloat(booking.totalPrice) || 0), 0
      );
      const activeBookingsCount = activeBookings.filter((b: any) => 
        b.status === 'approved' || b.status === 'active'
      ).length;

      setStats(prev => ({
        ...prev,
        totalBookings: allBookings.length,
        totalEarnings,
        activeBookings: activeBookingsCount
      }));
    } catch (err) {
      console.error('Host booking verisi alınamadı:', err);
    }
  };

  const handleDeleteVehicle = async () => {
    if (!selectedVehicleId) return;
    
    try {
      await vehicleApi.delete(`/vehicles/${selectedVehicleId}`);
      setVehicles(prev => prev.filter(v => v.id !== selectedVehicleId));
      setStats(prev => ({ ...prev, totalVehicles: prev.totalVehicles - 1 }));
      toast.success('Araç başarıyla silindi');
      setShowDeleteModal(false);
      setSelectedVehicleId(null);
    } catch (error) {
      console.error('Araç silinemedi:', error);
      toast.error('Araç silinirken hata oluştu');
    }
  };

  if (loading || !user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto mb-4"></div>
          <p className="text-gray-600 font-medium">Profil yükleniyor...</p>
        </div>
      </div>
    );
  }

  if (!user.isHost) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-red-50 to-pink-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Shield className="w-8 h-8 text-red-600" />
          </div>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Yetkisiz Erişim</h2>
          <p className="text-red-600">Bu sayfa sadece host kullanıcılar için erişilebilir.</p>
        </div>
      </div>
    );
  }

  const getVehicleStatusBadge = (vehicle: Vehicle) => {
    const status = vehicle.status || 'active';
    switch (status) {
      case 'active':
        return (
          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
            <div className="w-1.5 h-1.5 bg-green-500 rounded-full mr-1"></div>
            Aktif
          </span>
        );
      case 'inactive':
        return (
          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-600">
            <div className="w-1.5 h-1.5 bg-gray-400 rounded-full mr-1"></div>
            Pasif
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50">
      <div className="max-w-7xl mx-auto p-6 space-y-6">
        {/* Host Profile Header */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="bg-gradient-to-r from-indigo-600 to-blue-600 p-6 text-white">
            <div className="flex items-center gap-4">
              <div className="w-20 h-20 bg-white bg-opacity-20 rounded-full flex items-center justify-center overflow-hidden">
                {user?.hostProfile?.profilePhotoUrl ? (
                  <img 
                    src={user.hostProfile.profilePhotoUrl} 
                    alt="Host Profil Fotoğrafı" 
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <Award className="w-10 h-10" />
                )}
              </div>
              <div className="flex-1">
                <h1 className="text-2xl font-bold mb-1">
                  {(user as any)?.hostName || `${user?.firstName || ''} ${user?.lastName || ''}`.trim() || 'Host Dashboard'}
                </h1>
                <p className="text-indigo-100 text-lg">{user?.email}</p>
                <div className="flex items-center gap-2 mt-2">
                  {user?.hostProfile?.identityStatus?.toLowerCase() === 'approved' && (
                    <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 bg-opacity-20 text-green-600">
                      ✓ Host Onaylı
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Stats Grid */}
          <div className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <div className="bg-blue-50 rounded-lg p-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                    <Car className="w-5 h-5 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Toplam Araç</p>
                    <p className="text-2xl font-bold text-gray-900">{stats.totalVehicles}</p>
                  </div>
                </div>
              </div>

              <div className="bg-green-50 rounded-lg p-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                    <Calendar className="w-5 h-5 text-green-600" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Toplam Rezervasyon</p>
                    <p className="text-2xl font-bold text-gray-900">{stats.totalBookings}</p>
                  </div>
                </div>
              </div>

              <div className="bg-yellow-50 rounded-lg p-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-yellow-100 rounded-full flex items-center justify-center">
                    <DollarSign className="w-5 h-5 text-yellow-600" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Toplam Kazanç</p>
                    <p className="text-2xl font-bold text-gray-900">₺{stats.totalEarnings.toLocaleString('tr-TR')}</p>
                  </div>
                </div>
              </div>

              <div className="bg-purple-50 rounded-lg p-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center">
                    <Clock className="w-5 h-5 text-purple-600" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Aktif Rezervasyon</p>
                    <p className="text-2xl font-bold text-gray-900">{stats.activeBookings}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* User Profile Details Section */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200">
          <div className="p-6 border-b border-gray-200">
            <div className="flex items-center gap-3">
              <User className="w-6 h-6 text-indigo-600" />
              <div>
                <h2 className="text-xl font-semibold text-gray-900">Host Profil Bilgileri</h2>
                <p className="text-sm text-gray-600">Hesap ve profil detaylarınız</p>
              </div>
            </div>
          </div>

          <div className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Personal Information */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Kişisel Bilgiler</h3>
                
                <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                  <User className="w-5 h-5 text-gray-400" />
                  <div>
                    <p className="text-sm text-gray-500">Ad Soyad</p>
                    <p className="font-medium text-gray-900">
                      {user?.firstName && user?.lastName 
                        ? `${user.firstName} ${user.lastName}` 
                        : 'Belirtilmemiş'
                      }
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                  <Award className="w-5 h-5 text-gray-400" />
                  <div>
                    <p className="text-sm text-gray-500">Host Adı</p>
                    <p className="font-medium text-gray-900">
                      {(user as any)?.hostName || 'Belirtilmemiş'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                  <Mail className="w-5 h-5 text-gray-400" />
                  <div>
                    <p className="text-sm text-gray-500">E-posta</p>
                    <p className="font-medium text-gray-900">{user?.email}</p>
                  </div>
                </div>

                {(user as any)?.phoneNumber && (
                  <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                    <Phone className="w-5 h-5 text-gray-400" />
                    <div>
                      <p className="text-sm text-gray-500">Telefon</p>
                      <p className="font-medium text-gray-900">{(user as any).phoneNumber}</p>
                    </div>
                  </div>
                )}
              </div>

              {/* Verification Status */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Doğrulama Durumu</h3>

                <div className="space-y-3">
                  <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center gap-3">
                      <Shield className="w-5 h-5 text-blue-500" />
                      <span className="font-medium text-gray-900">E-posta Doğrulama</span>
                    </div>
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      user?.isVerified 
                        ? 'bg-green-100 text-green-800' 
                        : 'bg-red-100 text-red-800'
                    }`}>
                      {user?.isVerified ? '✓ Doğrulandı' : '✗ Doğrulanmadı'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center gap-3">
                      <Award className="w-5 h-5 text-purple-500" />
                      <span className="font-medium text-gray-900">Host Kimlik Onayı</span>
                    </div>
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      user?.hostProfile?.identityStatus?.toLowerCase() === 'approved'
                        ? 'bg-green-100 text-green-800' 
                        : user?.hostProfile?.identityStatus?.toLowerCase() === 'pending'
                        ? 'bg-yellow-100 text-yellow-800'
                        : 'bg-red-100 text-red-800'
                    }`}>
                      {user?.hostProfile?.identityStatus?.toLowerCase() === 'approved' ? '✓ Onaylandı' : 
                       user?.hostProfile?.identityStatus?.toLowerCase() === 'pending' ? '⏳ Beklemede' : 
                       '✗ Reddedildi'}
                    </span>
                  </div>

                  {(user as any)?.country && (
                    <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                      <MapPin className="w-5 h-5 text-gray-400" />
                      <div>
                        <p className="text-sm text-gray-500">Ülke</p>
                        <p className="font-medium text-gray-900">{(user as any).country}</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <Link 
            href="/host/vehicles"
            className="bg-white rounded-xl border border-gray-200 p-6 hover:shadow-lg hover:border-indigo-200 transition-all group"
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-blue-100 group-hover:bg-blue-200 rounded-full flex items-center justify-center transition-colors">
                <Car className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900">Araçlarım</h3>
                <p className="text-sm text-gray-600">Araç yönetimi</p>
              </div>
            </div>
          </Link>

          <Link 
            href="/host/bookings"
            className="bg-white rounded-xl border border-gray-200 p-6 hover:shadow-lg hover:border-indigo-200 transition-all group"
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-green-100 group-hover:bg-green-200 rounded-full flex items-center justify-center transition-colors">
                <Calendar className="w-6 h-6 text-green-600" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900">Rezervasyonlar</h3>
                <p className="text-sm text-gray-600">Booking yönetimi</p>
              </div>
            </div>
          </Link>

          <Link 
            href="/host/statistics"
            className="bg-white rounded-xl border border-gray-200 p-6 hover:shadow-lg hover:border-indigo-200 transition-all group"
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-purple-100 group-hover:bg-purple-200 rounded-full flex items-center justify-center transition-colors">
                <BarChart3 className="w-6 h-6 text-purple-600" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900">İstatistikler</h3>
                <p className="text-sm text-gray-600">Gelir analizi</p>
              </div>
            </div>
          </Link>

          <Link 
            href="/inbox"
            className="bg-white rounded-xl border border-gray-200 p-6 hover:shadow-lg hover:border-indigo-200 transition-all group"
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-orange-100 group-hover:bg-orange-200 rounded-full flex items-center justify-center transition-colors">
                <User className="w-6 h-6 text-orange-600" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900">Mesajlar</h3>
                <p className="text-sm text-gray-600">Müşteri iletişimi</p>
              </div>
            </div>
          </Link>
        </div>

        {/* Vehicles Section */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200">
          <div className="p-6 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Car className="w-6 h-6 text-indigo-600" />
                <div>
                  <h2 className="text-xl font-semibold text-gray-900">Araçlarım</h2>
                  <p className="text-sm text-gray-600">Sistemde kayıtlı araçlarınız</p>
                </div>
              </div>
              <Link 
                href="/host/vehicles"
                className="text-indigo-600 hover:text-indigo-700 text-sm font-medium"
              >
                Tümünü Görüntüle
              </Link>
            </div>
          </div>

          <div className="p-6">
            {loadingData ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mx-auto mb-4"></div>
                <p className="text-gray-500">Araçlar yükleniyor...</p>
              </div>
            ) : vehicles.length === 0 ? (
              <div className="text-center py-8">
                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Car className="w-8 h-8 text-gray-400" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Henüz araç eklenmemiş</h3>
                <p className="text-gray-600 mb-4">İlk aracınızı ekleyerek kazanmaya başlayın</p>
                <Link 
                  href="/host/add-vehicle"
                  className="inline-flex items-center px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors font-medium"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  İlk Aracı Ekle
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {vehicles.slice(0, 6).map((vehicle) => (
                  <div key={vehicle.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-all group">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="font-semibold text-gray-900">{vehicle.brand} {vehicle.model}</h3>
                      {getVehicleStatusBadge(vehicle)}
                    </div>
                    
                    <div className="space-y-2 text-sm text-gray-600 mb-4">
                      <div className="flex items-center justify-between">
                        <span>Yıl:</span>
                        <span>{vehicle.year}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span>Renk:</span>
                        <span>{vehicle.color}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span>Günlük Fiyat:</span>
                        <span className="font-semibold text-green-600">₺{vehicle.pricePerDay}</span>
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <Link
                        href={`/host/edit-vehicle/${vehicle.id}`}
                        className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm"
                      >
                        <Edit3 className="w-4 h-4" />
                        Düzenle
                      </Link>
                      <button
                        onClick={() => {
                          setSelectedVehicleId(vehicle.id);
                          setShowDeleteModal(true);
                        }}
                        className="flex items-center justify-center gap-2 px-3 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors text-sm"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Recent Bookings */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200">
          <div className="p-6 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Calendar className="w-6 h-6 text-indigo-600" />
                <div>
                  <h2 className="text-xl font-semibold text-gray-900">Son Rezervasyonlar</h2>
                  <p className="text-sm text-gray-600">En güncel booking istekleri</p>
                </div>
              </div>
              <Link 
                href="/host/bookings"
                className="text-indigo-600 hover:text-indigo-700 text-sm font-medium"
              >
                Tümünü Görüntüle
              </Link>
            </div>
          </div>

          <div className="p-6">
            {hostBookings.length === 0 ? (
              <div className="text-center py-8">
                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Calendar className="w-8 h-8 text-gray-400" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Henüz rezervasyon yok</h3>
                <p className="text-gray-600">Rezervasyonlar buraya görünecek</p>
              </div>
            ) : (
              <div className="space-y-4">
                {hostBookings.slice(0, 5).map((booking) => (
                  <div key={booking.id} className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 transition-colors">
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="font-medium text-gray-900">{booking.renterFullName}</h4>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        booking.status === 'approved' ? 'bg-green-100 text-green-800' :
                        booking.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                        'bg-gray-100 text-gray-600'
                      }`}>
                        {booking.status === 'approved' ? 'Onaylandı' : 
                         booking.status === 'pending' ? 'Beklemede' : booking.status}
                      </span>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-gray-600">
                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4" />
                        <span>{booking.startDate} - {booking.endDate}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4" />
                        <span>{booking.startTime} - {booking.endTime}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <DollarSign className="w-4 h-4" />
                        <span className="font-semibold text-green-600">₺{booking.totalPrice}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl p-6 max-w-md w-full mx-4">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center">
                <Trash2 className="w-6 h-6 text-red-600" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-900">Aracı Sil</h3>
                <p className="text-sm text-gray-500">Bu işlem geri alınamaz</p>
              </div>
            </div>
            <p className="text-gray-600 mb-6">
              Bu aracı silmek istediğinizden emin misiniz? Tüm ilgili veriler kalıcı olarak silinecektir.
            </p>
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setShowDeleteModal(false)}
                className="px-4 py-2 text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors font-medium"
              >
                İptal
              </button>
              <button
                onClick={handleDeleteVehicle}
                className="px-4 py-2 bg-red-600 text-white hover:bg-red-700 rounded-lg transition-colors font-medium"
              >
                Sil
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}