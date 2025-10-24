'use client';

import { AdminAuthProvider, useAdminAuth } from "@/context/adminauthcontext";
import { Toaster } from "react-hot-toast";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import "./globals.css";
import { 
  HomeIcon, 
  UsersIcon, 
  TruckIcon, 
  CalendarIcon, 
  Cog6ToothIcon,
  ChartBarIcon,
  ShieldCheckIcon,
  DocumentTextIcon
} from "@heroicons/react/24/outline";

const navigation = [
  { name: 'Dashboard', href: '/admin/dashboard', icon: HomeIcon },
  { name: 'Users', href: '/admin/users', icon: UsersIcon },
  { name: 'Vehicles', href: '/admin/vehicles', icon: TruckIcon },
  { name: 'Bookings', href: '/admin/bookings', icon: CalendarIcon },
  { name: 'Reports', href: '/admin/reports', icon: ChartBarIcon },
  { name: 'Verifications', href: '/admin/verifications', icon: ShieldCheckIcon },
  { name: 'Documents', href: '/admin/documents', icon: DocumentTextIcon },
  { name: 'Settings', href: '/admin/settings', icon: Cog6ToothIcon },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr">
      <body>
        <AdminAuthProvider>
          <AdminShell>{children}</AdminShell>
          <Toaster />
        </AdminAuthProvider>
      </body>
    </html>
  );
}

function AdminShell({ children }: { children: React.ReactNode }) {
  const { logout, admin } = useAdminAuth();
  const router = useRouter();
  const pathname = usePathname();

  const handleLogout = async () => {
    await logout();
    router.push('/admin/login');
  };

  const isAdmin = admin?.role === 'admin' || admin?.role === 'superadmin';

  if (!isAdmin) {
    return <div className="p-6">{children}</div>;
  }

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Sidebar */}
      <div className="fixed inset-y-0 left-0 z-50 w-64 bg-white shadow-lg">
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className="flex items-center justify-center h-16 px-4 bg-indigo-600">
            <h1 className="text-xl font-bold text-white">RoutMe Admin</h1>
          </div>

          {/* Navigation */}
          <nav className="flex-1 px-2 py-4 space-y-1">
            {navigation.map((item) => {
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  className={`flex items-center px-4 py-2 text-sm font-medium rounded-md ${
                    isActive
                      ? 'bg-indigo-100 text-indigo-600'
                      : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                  }`}
                >
                  <item.icon className="w-5 h-5 mr-3" />
                  {item.name}
                </Link>
              );
            })}
          </nav>

          {/* Admin Info */}
          <div className="p-4 border-t border-gray-200">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <img
                  className="w-8 h-8 rounded-full"
                  src={`https://ui-avatars.com/api/?name=${admin?.email?.split('@')[0] || 'Admin'}`}
                  alt="Admin"
                />
              </div>
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-700">{admin?.email?.split('@')[0] || 'Admin'}</p>
                <p className="text-xs text-gray-500">{admin?.email || 'admin@routme.com'}</p>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="mt-4 w-full px-4 py-2 bg-red-600 text-white text-sm rounded hover:bg-red-700 transition"
            >
              Çıkış Yap
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="pl-64">
        <main className="p-6">
          {children}
        </main>
      </div>
    </div>
  );
}