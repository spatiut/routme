'use client';

import { useEffect, useRef, useState } from 'react';
import vehicleApi from '@/lib/vehicleapi';
import bookingApi from '@/lib/bookingapi';
import { toast } from 'react-hot-toast';
import { 
  BarChart3, 
  Car, 
  TrendingUp, 
  DollarSign, 
  Calendar, 
  Eye, 
  Users, 
  Target,
  Award,
  Activity,
  Zap,
  Star
} from 'lucide-react';

export default function HostStatisticsPage() {
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState('30'); // 30, 90, 365 days
  const alreadyFetched = useRef(false);

  const [stats, setStats] = useState({
    totalEarnings: 0,
    totalBookings: 0,
    totalViews: 0,
    averageRating: 4.8,
    conversionRate: 0,
    topPerformer: null as any
  });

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
        
        const vehicleData = vehicleRes.data || [];
        const activeBookings = activeBookingsRes.data || [];
        const historyBookings = historyBookingsRes.data || [];
        const allBookingData = [...activeBookings, ...historyBookings];
        
        setVehicles(vehicleData);
        setBookings(allBookingData);
        
        // Calculate comprehensive stats
        const totalEarnings = vehicleData.reduce((sum: number, v: any) => sum + (v.totalVehicleEarnings || 0), 0);
        const totalBookings = vehicleData.reduce((sum: number, v: any) => sum + (v.totalBookings || 0), 0);
        const totalViews = vehicleData.reduce((sum: number, v: any) => sum + (v.totalViews || 0), 0);
        const conversionRate = totalViews > 0 ? (totalBookings / totalViews) * 100 : 0;
        
        // Find top performer
        const topPerformer = vehicleData.reduce((top: any, current: any) => {
          return (current.totalVehicleEarnings || 0) > (top?.totalVehicleEarnings || 0) ? current : top;
        }, null);
        
        setStats({
          totalEarnings,
          totalBookings,
          totalViews,
          averageRating: 4.8, // This would come from actual reviews
          conversionRate: Math.round(conversionRate * 100) / 100,
          topPerformer
        });
      } catch (err) {
        console.error('İstatistikler alınamadı:', err);
        toast.error('İstatistikler alınamadı.');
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
          <h3 className="text-lg font-semibold text-gray-900 mb-2">İstatistikler Yükleniyor</h3>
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
            <div className="relative flex items-center justify-between">
              <div className="flex items-center gap-6">
                <div className="w-20 h-20 bg-gradient-to-br from-purple-400 to-indigo-500 rounded-2xl flex items-center justify-center shadow-xl">
                  <BarChart3 className="w-10 h-10 text-white" />
                </div>
                <div className="flex-1">
                  <h1 className="text-3xl font-bold mb-2">Detaylı İstatistikler</h1>
                  <p className="text-purple-100 text-xl">Host performansınızın kapsamlı analizi</p>
                </div>
              </div>
              
              {/* Time Range Selector */}
              <div className="flex bg-white bg-opacity-20 rounded-xl p-1">
                {['30', '90', '365'].map((days) => (
                  <button
                    key={days}
                    onClick={() => setTimeRange(days)}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                      timeRange === days 
                        ? 'bg-white text-purple-900 shadow-lg' 
                        : 'text-white hover:bg-white hover:bg-opacity-10'
                    }`}
                  >
                    {days === '30' ? '30 Gün' : days === '90' ? '3 Ay' : '1 Yıl'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Main Stats Grid */}
          <div className="p-8">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="bg-green-50 rounded-xl p-6 border border-green-100">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center">
                    <DollarSign className="w-6 h-6 text-green-600" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-600 mb-1">Toplam Kazanç</p>
                    <p className="text-2xl font-bold text-gray-900">₺{stats.totalEarnings.toLocaleString('tr-TR')}</p>
                  </div>
                </div>
              </div>

              <div className="bg-blue-50 rounded-xl p-6 border border-blue-100">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
                    <Calendar className="w-6 h-6 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-600 mb-1">Toplam Rezervasyon</p>
                    <p className="text-2xl font-bold text-gray-900">{stats.totalBookings}</p>
                  </div>
                </div>
              </div>

              <div className="bg-purple-50 rounded-xl p-6 border border-purple-100">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center">
                    <Eye className="w-6 h-6 text-purple-600" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-600 mb-1">Toplam Görüntülenme</p>
                    <p className="text-2xl font-bold text-gray-900">{stats.totalViews}</p>
                  </div>
                </div>
              </div>

              <div className="bg-yellow-50 rounded-xl p-6 border border-yellow-100">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-yellow-100 rounded-xl flex items-center justify-center">
                    <Target className="w-6 h-6 text-yellow-600" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-600 mb-1">Dönüşüm Oranı</p>
                    <p className="text-2xl font-bold text-gray-900">%{stats.conversionRate}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Performance Metrics */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Top Performer */}
          <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6">
            <div className="flex items-center gap-3 mb-6">
              <Award className="w-6 h-6 text-yellow-600" />
              <h3 className="text-xl font-semibold text-gray-900">En İyi Performans</h3>
            </div>
            
            {stats.topPerformer ? (
              <div className="space-y-4">
                {stats.topPerformer.imageUrls?.[0] && (
                  <img
                    src={stats.topPerformer.imageUrls[0]}
                    alt={`${stats.topPerformer.brand} ${stats.topPerformer.model}`}
                    className="w-full h-32 object-cover rounded-xl"
                  />
                )}
                <div>
                  <h4 className="font-semibold text-gray-900">
                    {stats.topPerformer.brand} {stats.topPerformer.model}
                  </h4>
                  <p className="text-sm text-gray-600 mb-2">Plaka: {stats.topPerformer.vehiclePlate}</p>
                  <div className="space-y-1">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">Kazanç:</span>
                      <span className="font-semibold text-green-600">
                        ₺{(stats.topPerformer.totalVehicleEarnings || 0).toLocaleString('tr-TR')}
                      </span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">Rezervasyon:</span>
                      <span className="font-semibold">{stats.topPerformer.totalBookings || 0}</span>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-8">
                <Car className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                <p className="text-gray-500">Henüz veri yok</p>
              </div>
            )}
          </div>

          {/* Performance Summary */}
          <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6">
            <div className="flex items-center gap-3 mb-6">
              <TrendingUp className="w-6 h-6 text-green-600" />
              <h3 className="text-xl font-semibold text-gray-900">Performans Özeti</h3>
            </div>
            
            <div className="space-y-4">
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div className="flex items-center gap-3">
                  <Star className="w-5 h-5 text-yellow-500" />
                  <span className="font-medium">Ortalama Puan</span>
                </div>
                <span className="text-lg font-bold text-yellow-600">{stats.averageRating}</span>
              </div>
              
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div className="flex items-center gap-3">
                  <Car className="w-5 h-5 text-blue-500" />
                  <span className="font-medium">Toplam Araç</span>
                </div>
                <span className="text-lg font-bold text-blue-600">{vehicles.length}</span>
              </div>
              
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div className="flex items-center gap-3">
                  <Activity className="w-5 h-5 text-green-500" />
                  <span className="font-medium">Aktif Araç</span>
                </div>
                <span className="text-lg font-bold text-green-600">
                  {vehicles.filter(v => v.status !== 'inactive').length}
                </span>
              </div>
              
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div className="flex items-center gap-3">
                  <Zap className="w-5 h-5 text-purple-500" />
                  <span className="font-medium">Dönüşüm</span>
                </div>
                <span className="text-lg font-bold text-purple-600">%{stats.conversionRate}</span>
              </div>
            </div>
          </div>

          {/* Quick Stats */}
          <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6">
            <div className="flex items-center gap-3 mb-6">
              <Users className="w-6 h-6 text-indigo-600" />
              <h3 className="text-xl font-semibold text-gray-900">Hızlı Bilgiler</h3>
            </div>
            
            <div className="space-y-4">
              <div className="text-center p-4 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl">
                <p className="text-2xl font-bold text-indigo-600 mb-1">
                  ₺{Math.round(stats.totalEarnings / (vehicles.length || 1)).toLocaleString('tr-TR')}
                </p>
                <p className="text-sm text-gray-600">Araç Başına Ortalama Kazanç</p>
              </div>
              
              <div className="text-center p-4 bg-gradient-to-r from-green-50 to-emerald-50 rounded-xl">
                <p className="text-2xl font-bold text-green-600 mb-1">
                  {Math.round(stats.totalBookings / (vehicles.length || 1))}
                </p>
                <p className="text-sm text-gray-600">Araç Başına Ortalama Rezervasyon</p>
              </div>
              
              <div className="text-center p-4 bg-gradient-to-r from-purple-50 to-pink-50 rounded-xl">
                <p className="text-2xl font-bold text-purple-600 mb-1">
                  {Math.round(stats.totalViews / (vehicles.length || 1))}
                </p>
                <p className="text-sm text-gray-600">Araç Başına Ortalama Görüntülenme</p>
              </div>
            </div>
          </div>
        </div>

        {/* Vehicle Performance Details */}
        <div className="bg-white rounded-2xl shadow-lg border border-gray-200">
          <div className="p-6 border-b border-gray-200">
            <div className="flex items-center gap-3">
              <Car className="w-6 h-6 text-purple-600" />
              <div>
                <h2 className="text-2xl font-semibold text-gray-900">Araç Bazlı Performans</h2>
                <p className="text-gray-600">Her aracın detaylı performans analizi</p>
              </div>
            </div>
          </div>

          <div className="p-6">
            {vehicles.length === 0 ? (
              <div className="text-center py-16">
                <Car className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Henüz araç yok</h3>
                <p className="text-gray-600">Araç ekleyerek istatistikleri görmeye başlayın</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {vehicles.map((vehicle) => (
                  <div
                    key={vehicle.id}
                    className="border border-gray-200 rounded-2xl overflow-hidden hover:shadow-lg transition-all duration-300"
                  >
                    {vehicle.imageUrls?.[0] && (
                      <img
                        src={vehicle.imageUrls[0]}
                        alt={`${vehicle.brand} ${vehicle.model}`}
                        className="w-full h-40 object-cover"
                      />
                    )}

                    <div className="p-6 space-y-4">
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900 mb-1">
                          {vehicle.brand} {vehicle.model}
                        </h3>
                        <p className="text-sm text-gray-500">Plaka: {vehicle.vehiclePlate}</p>
                      </div>

                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Eye className="w-4 h-4 text-purple-500" />
                            <span className="text-sm text-gray-600">Görüntülenme</span>
                          </div>
                          <span className="font-semibold text-gray-900">{vehicle.totalViews || 0}</span>
                        </div>
                        
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Calendar className="w-4 h-4 text-blue-500" />
                            <span className="text-sm text-gray-600">Rezervasyon</span>
                          </div>
                          <span className="font-semibold text-gray-900">{vehicle.totalBookings || 0}</span>
                        </div>
                        
                        <div className="flex items-center justify-between pt-2 border-t border-gray-200">
                          <div className="flex items-center gap-2">
                            <DollarSign className="w-4 h-4 text-green-500" />
                            <span className="text-sm text-gray-600">Kazanç</span>
                          </div>
                          <span className="font-bold text-green-600">
                            ₺{(vehicle.totalVehicleEarnings || 0).toLocaleString('tr-TR')}
                          </span>
                        </div>
                      </div>

                      {/* Performance Bar */}
                      <div className="pt-3">
                        <div className="flex justify-between text-xs text-gray-600 mb-1">
                          <span>Performans</span>
                          <span>
                            {Math.round(((vehicle.totalViews || 0) / Math.max(stats.totalViews, 1)) * 100)}%
                          </span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div 
                            className="bg-gradient-to-r from-purple-500 to-indigo-600 h-2 rounded-full transition-all duration-500"
                            style={{
                              width: `${Math.min(100, ((vehicle.totalViews || 0) / Math.max(stats.totalViews, 1)) * 100)}%`
                            }}
                          ></div>
                        </div>
                      </div>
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