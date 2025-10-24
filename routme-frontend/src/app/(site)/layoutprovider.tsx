'use client';

import { usePathname } from 'next/navigation';
import Navbar from '@/components/navbar';
import Footer from '@/components/footer';
import { Toaster } from 'react-hot-toast';

export function LayoutProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const hideLayout = pathname.startsWith('/inbox');

  return (
    <>
      <div className="relative z-50">
        <Navbar />
      </div>
      {children}
      {!hideLayout && <Footer />}
      <Toaster />
    </>
  );
}