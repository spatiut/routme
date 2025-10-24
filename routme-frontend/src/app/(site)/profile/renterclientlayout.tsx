'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { createContext, useContext } from 'react';
import CarIcon from '@/components/icons/caricon';
import ArchiveIcon from '@/components/icons/archiveicon';
import { User, Home } from 'lucide-react';
import { useAuth } from '@/context/authcontext';

const navItems = [
  { href: '/profile', icon: <User className="w-5 h-5" />, label: 'Profil Özeti' },
  { href: '/profile/active', icon: <CarIcon />, label: 'Aktif Kiralamalar' },
  { href: '/profile/history', icon: <ArchiveIcon />, label: 'Geçmiş Kiralamalar' },
];

export const RenterContext = createContext<any>(null);
export const useRenterProfile = () => useContext(RenterContext);

export default function RenterClientLayout({
  children,
  renterProfile,
}: {
  children: React.ReactNode;
  renterProfile: any;
}) {
  const pathname = usePathname();
  const { user } = useAuth();

  return (
    <RenterContext.Provider value={renterProfile}>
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
          <aside className="hidden md:block w-72 bg-white shadow-xl border-r border-gray-200">
            {/* Sidebar Header */}
            <div className="bg-gradient-to-br from-slate-900 via-indigo-900 to-blue-900 p-6 text-white">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 bg-gradient-to-br from-blue-400 to-indigo-500 rounded-xl flex items-center justify-center overflow-hidden">
                  {user && ((user as any).profilePhotoUrl || (user as any).profilePhoto || (user as any).avatar || (user as any).photoUrl) ? (
                    <img 
                      src={(user as any).profilePhotoUrl || (user as any).profilePhoto || (user as any).avatar || (user as any).photoUrl} 
                      alt="Profil Fotoğrafı" 
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <User className="w-6 h-6 text-white" />
                  )}
                </div>
                <div>
                  <h2 className="text-xl font-bold">Profil Paneli</h2>
                  <p className="text-blue-100 text-sm">Hesap Yönetimi</p>
                </div>
              </div>
            </div>

            {/* Navigation */}
            <nav className="p-6 space-y-2">
              {navItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group ${
                    pathname === item.href 
                      ? 'bg-gradient-to-r from-indigo-600 to-blue-600 text-white shadow-lg' 
                      : 'text-gray-700 hover:bg-indigo-50 hover:text-indigo-700'
                  }`}
                >
                  <span className={`transition-colors ${
                    pathname === item.href ? 'text-white' : 'text-gray-400 group-hover:text-indigo-600'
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
            <div className="absolute bottom-0 left-0 w-72 p-6 border-t border-gray-200 bg-gray-50">
              <div className="flex items-center gap-3 text-sm text-gray-600">
                <Home className="w-4 h-4" />
                <span>RoutMe Profil Sistemi</span>
              </div>
            </div>
          </aside>

          {/* Sayfa içeriği */}
          <main className="flex-1 overflow-auto">
            {children}
          </main>
        </div>
      </div>
    </RenterContext.Provider>
  );
}
