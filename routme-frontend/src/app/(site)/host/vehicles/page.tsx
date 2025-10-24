'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/authcontext';
import vehicleApi from '@/lib/vehicleapi';
import { 
  Car, 
  Plus, 
  Edit3, 
  Trash2, 
  Eye, 
  DollarSign, 
  Calendar, 
  Activity, 
  AlertCircle, 
  CheckCircle,
  Settings,
  TrendingUp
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
  imageUrls: string[];
  status?: string;
  mileage?: number;
  seatCount?: number;
  gearType?: string;
  fuelType?: string;
  totalBookings?: number;
  isActive?: boolean;
};

export default function HostVehiclesPage() {
  const { user, loading } = useAuth();
  const router = useRouter();

  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [selectedVehicleId, setSelectedVehicleId] = useState<number | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [loadingData, setLoadingData] = useState(true);
  const [stats, setStats] = useState({
    totalVehicles: 0,
    activeVehicles: 0,
    avgPrice: 0,
    totalBookings: 0
  });

  useEffect(() => {
    if (!loading) {
      if (!user) {
        router.replace('/login');
      } else if (!user.isHost) {
        router.replace('/');
      } else {
        fetchVehicles();
      }
    }
  }, [loading, user, router]);

  const fetchVehicles = async () => {
    try {
      setLoadingData(true);
      const res = await vehicleApi.get('/vehicles/my-vehicles');
      const vehicleData = res.data || [];
      setVehicles(vehicleData);
      
      // Calculate stats
      const totalVehicles = vehicleData.length;
      const activeVehicles = vehicleData.filter((v: Vehicle) => v.status !== 'inactive').length;
      const avgPrice = vehicleData.length > 0 
        ? vehicleData.reduce((sum: number, v: Vehicle) => sum + v.pricePerDay, 0) / vehicleData.length 
        : 0;
      const totalBookings = vehicleData.reduce((sum: number, v: Vehicle) => sum + (v.totalBookings || 0), 0);
      
      setStats({
        totalVehicles,
        activeVehicles,
        avgPrice: Math.round(avgPrice),
        totalBookings
      });
    } catch (error) {
      console.error('Araçlar yüklenemedi:', error);
      toast.error('Araçlar yüklenirken hata oluştu');
    } finally {
      setLoadingData(false);
    }
  };

  const handleDeleteClick = (vehicleId: number) => {
    setSelectedVehicleId(vehicleId);
    setShowDeleteModal(true);
  };

  const confirmDelete = async () => {
    if (selectedVehicleId === null) return;
    try {
      await vehicleApi.delete(`/vehicles/${selectedVehicleId}`);
      setVehicles((prev) => prev.filter((v) => v.id !== selectedVehicleId));
      setStats(prev => ({
        ...prev,
        totalVehicles: prev.totalVehicles - 1
      }));
      toast.success('Araç başarıyla silindi');
    } catch (error) {
      console.error('Araç silinemedi:', error);
      toast.error('Araç silinirken hata oluştu');
    } finally {
      setShowDeleteModal(false);
      setSelectedVehicleId(null);
    }
  };

  const getVehicleStatusBadge = (vehicle: Vehicle) => {
    const status = vehicle.status || 'active';
    switch (status) {
      case 'active':
        return (
          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800 border border-green-200">
            <CheckCircle className="w-3 h-3 mr-1" />
            Aktif
          </span>
        );
      case 'inactive':
        return (
          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-600 border border-gray-200">
            <AlertCircle className="w-3 h-3 mr-1" />
            Pasif
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800 border border-blue-200">
            <Activity className="w-3 h-3 mr-1" />
            {status}
          </span>
        );
    }
  };

  if (loading || loadingData) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white"></div>
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Araçlar Yükleniyor</h3>
          <p className="text-gray-600">Lütfen bekleyin...</p>
        </div>
      </div>
    );
  }

  if (!user || !user.isHost) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-red-50 to-pink-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <AlertCircle className="w-8 h-8 text-red-600" />
          </div>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Yetkisiz Erişim</h2>
          <p className="text-red-600">Bu sayfa sadece host kullanıcılar için erişilebilir.</p>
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
                <Car className="w-10 h-10 text-white" />
              </div>
              <div className="flex-1">
                <h1 className="text-3xl font-bold mb-2">Araç Yönetimi</h1>
                <p className="text-purple-100 text-xl">Mevcut araçlarınızı yönetin ve yeni araç ekleyin</p>
              </div>
              <div className="hidden md:flex items-center gap-6">
                <div className="text-center">
                  <div className="text-2xl font-bold">{stats.totalVehicles}</div>
                  <div className="text-purple-100 text-sm">Toplam Araç</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold">₺{stats.avgPrice}</div>
                  <div className="text-purple-100 text-sm">Ort. Fiyat</div>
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
                    <p className="text-2xl font-bold text-gray-900">{stats.totalVehicles}</p>
                  </div>
                </div>
              </div>

              <div className="bg-green-50 rounded-xl p-6 border border-green-100">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center">
                    <CheckCircle className="w-6 h-6 text-green-600" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-600 mb-1">Aktif Araç</p>
                    <p className="text-2xl font-bold text-gray-900">{stats.activeVehicles}</p>
                  </div>
                </div>
              </div>

              <div className="bg-purple-50 rounded-xl p-6 border border-purple-100">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center">
                    <DollarSign className="w-6 h-6 text-purple-600" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-600 mb-1">Ortalama Fiyat</p>
                    <p className="text-2xl font-bold text-gray-900">₺{stats.avgPrice}</p>
                  </div>
                </div>
              </div>

              <div className="bg-orange-50 rounded-xl p-6 border border-orange-100">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-orange-100 rounded-xl flex items-center justify-center">
                    <TrendingUp className="w-6 h-6 text-orange-600" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-600 mb-1">Toplam Kiralama</p>
                    <p className="text-2xl font-bold text-gray-900">{stats.totalBookings}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Quick Action */}
        <div className="flex justify-between items-center">
          <div>
            <h2 className="text-2xl font-semibold text-gray-900">Araçlarım</h2>
            <p className="text-gray-600">Sisteme kayıtlı araçlarınızı görüntüleyin ve yönetin</p>
          </div>
          <Link
            href="/host/add-vehicle"
            className="inline-flex items-center px-6 py-3 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-xl hover:from-purple-700 hover:to-indigo-700 transition-all font-medium shadow-lg"
          >
            <Plus className="w-5 h-5 mr-2" />
            Yeni Araç Ekle
          </Link>
        </div>

        {/* Vehicles Grid */}
        <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6">
          {vehicles.length === 0 ? (
            <div className="text-center py-16">
              <div className="w-24 h-24 bg-gray-100 rounded-2xl flex items-center justify-center mx-auto mb-6">
                <Car className="w-12 h-12 text-gray-400" />
              </div>
              <h3 className="text-2xl font-semibold text-gray-900 mb-3">Henüz araç eklenmemiş</h3>
              <p className="text-gray-600 mb-8 max-w-md mx-auto">
                İlk aracınızı ekleyerek kazanmaya başlayın. Araç ekleme işlemi çok kolay ve hızlı.
              </p>
              <Link
                href="/host/add-vehicle"
                className="inline-flex items-center px-6 py-3 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-xl hover:from-purple-700 hover:to-indigo-700 transition-all font-medium shadow-lg"
              >
                <Plus className="w-5 h-5 mr-2" />
                İlk Aracımı Ekle
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {vehicles.map((vehicle) => (
                <div
                  key={vehicle.id}
                  className="border border-gray-200 rounded-2xl overflow-hidden hover:shadow-lg transition-all duration-300 group"
                >
                  {/* Vehicle Image */}
                  <div className="relative h-48 bg-gray-100">
                    {vehicle.imageUrls?.[0] ? (
                      <img
                        src={vehicle.imageUrls[0]}
                        alt={`${vehicle.brand} ${vehicle.model}`}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-gray-100">
                        <Car className="w-16 h-16 text-gray-400" />
                      </div>
                    )}
                    <div className="absolute top-4 right-4">
                      {getVehicleStatusBadge(vehicle)}
                    </div>
                  </div>

                  {/* Vehicle Info */}
                  <div className="p-6">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-xl font-semibold text-gray-900">
                        {vehicle.brand} {vehicle.model}
                      </h3>
                      <span className="text-2xl font-bold text-green-600">
                        ₺{vehicle.pricePerDay}
                      </span>
                    </div>

                    <div className="space-y-2 mb-4">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-500">Yıl:</span>
                        <span className="text-gray-900 font-medium">{vehicle.year}</span>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-500">Renk:</span>
                        <span className="text-gray-900 font-medium">{vehicle.color}</span>
                      </div>
                      {vehicle.mileage && (
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-gray-500">Kilometre:</span>
                          <span className="text-gray-900 font-medium">{vehicle.mileage.toLocaleString()} km</span>
                        </div>
                      )}
                      {vehicle.seatCount && (
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-gray-500">Koltuk:</span>
                          <span className="text-gray-900 font-medium">{vehicle.seatCount} kişi</span>
                        </div>
                      )}
                    </div>

                    {/* Action Buttons */}
                    <div className="flex gap-2">
                      <Link
                        href={`/host/edit-vehicle/${vehicle.id}`}
                        className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium"
                      >
                        <Edit3 className="w-4 h-4" />
                        Düzenle
                      </Link>
                      <Link
                        href={`/cars/${vehicle.id}`}
                        className="flex items-center justify-center gap-2 px-3 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors text-sm font-medium"
                      >
                        <Eye className="w-4 h-4" />
                      </Link>
                      <button
                        onClick={() => handleDeleteClick(vehicle.id)}
                        className="flex items-center justify-center gap-2 px-3 py-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition-colors text-sm font-medium"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-8 shadow-2xl w-full max-w-md">
            <div className="text-center mb-6">
              <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <AlertCircle className="w-8 h-8 text-red-600" />
              </div>
              <h2 className="text-xl font-semibold text-gray-900 mb-2">
                Aracı Silmek İstiyor Musunuz?
              </h2>
              <p className="text-gray-600">
                Bu işlem geri alınamaz. Araç kalıcı olarak silinecektir.
              </p>
            </div>
            
            <div className="flex gap-3">
              <button
                onClick={() => setShowDeleteModal(false)}
                className="flex-1 px-4 py-3 bg-gray-100 text-gray-700 rounded-xl hover:bg-gray-200 transition-colors font-medium"
              >
                İptal
              </button>
              <button
                onClick={confirmDelete}
                className="flex-1 px-4 py-3 bg-red-600 text-white rounded-xl hover:bg-red-700 transition-colors font-medium"
              >
                Evet, Sil
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}