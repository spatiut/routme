'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { createContext, useContext, useEffect, useState } from 'react';
import CarIcon from '@/components/icons/caricon';
import StatisticsIcon from '@/components/icons/statisticsicon';
import DashboardIcon from '@/components/icons/dashboardicon';
import CalendarIcon from '@/components/icons/calendaricon';
import { User, Home, Award } from 'lucide-react';
import { useAuth } from '@/context/authcontext';
import api from '@/lib/api';

const HostContext = createContext<any>(null);
export const useHostProfile = () => useContext(HostContext);

export default function HostLayoutClient({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [hostProfile, setHostProfile] = useState<any>(null);
  const { user } = useAuth();

  useEffect(() => {
    api.get('/auth/host-profile/me')
      .then((res) => setHostProfile(res.data.data))
      .catch((err) => console.error('Host profili alınamadı:', err));
  }, []);

  const navItems = [
    { href: '/host/profile', icon: <User className="w-5 h-5" />, label: 'Host Profili' },
    { href: '/host/dashboard', icon: <DashboardIcon />, label: 'Dashboard' },
    { href: '/host/vehicles', icon: <CarIcon />, label: 'Araçlarım' },
    { href: '/host/bookings', icon: <CalendarIcon />, label: 'Rezervasyonlar' },
    { href: '/host/statistics', icon: <StatisticsIcon />, label: 'İstatistikler' },
  ];

  return (
    <HostContext.Provider value={hostProfile}>
      <div className="flex flex-col min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
        {/* Mobil navbar (768px altı) */}
        <nav className="flex md:hidden items-center justify-around bg-gradient-to-r from-indigo-600 to-blue-600 text-white h-16 shadow-lg">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center text-xs rounded-lg p-2 hover:bg-white hover:bg-opacity-20 transition-all ${
                pathname === item.href ? 'text-indigo-900 font-bold bg-white bg-opacity-90' : 'text-blue-100'
              }`}
            >
              <span className="text-lg mb-1">{item.icon}</span>
              <span className="text-[10px] leading-tight text-center">{item.label}</span>
            </Link>
          ))}
        </nav>

        {/* Ana içerik */}
        <div className="flex flex-1 w-full">
          {/* Enhanced Sidebar sadece büyük ekranlarda */}
          <aside className="hidden md:block w-72 bg-white shadow-xl border-r border-gray-200 relative">
            {/* Sidebar Header */}
            <div className="bg-gradient-to-br from-slate-900 via-purple-900 to-indigo-900 p-6 text-white">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-gradient-to-br from-purple-400 to-indigo-500 rounded-xl flex items-center justify-center overflow-hidden">
                  {user?.hostProfile?.profilePhotoUrl ? (
                    <img 
                      src={user.hostProfile.profilePhotoUrl} 
                      alt="Host Profil Fotoğrafı" 
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Award className="w-6 h-6 text-white" />
                  )}
                </div>
                <div>
                  <h2 className="text-xl font-bold">
                    {(user as any)?.hostName || 'Host Paneli'}
                  </h2>
                  <p className="text-purple-100 text-sm">
                    {user?.firstName && user?.lastName 
                      ? `${user.firstName} ${user.lastName}` 
                      : 'Araç Yönetimi'
                    }
                  </p>
                </div>
              </div>
            </div>

            {/* Navigation */}
            <nav className="p-6 space-y-2 pb-20">
              {navItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group ${
                    pathname === item.href 
                      ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-lg' 
                      : 'text-gray-700 hover:bg-purple-50 hover:text-purple-700'
                  }`}
                >
                  <span className={`transition-colors ${
                    pathname === item.href ? 'text-white' : 'text-gray-400 group-hover:text-purple-600'
                  }`}>
                    {item.icon}
                  </span>
                  <span className="font-medium">{item.label}</span>
                  {pathname === item.href && (
                    <div className="ml-auto w-2 h-2 bg-white rounded-full"></div>
                  )}
                </Link>
              ))}
            </nav>

            {/* Sidebar Footer */}
            <div className="absolute bottom-0 left-0 right-0 p-6 border-t border-gray-200 bg-gray-50">
              <div className="flex items-center gap-3 text-sm text-gray-600">
                <Home className="w-4 h-4" />
                <span>RoutMe Host Sistemi</span>
              </div>
            </div>
          </aside>

          {/* Sayfa içeriği */}
          <main className="flex-1 overflow-auto">
            {children}
          </main>
        </div>
      </div>
    </HostContext.Provider>
  );
}
