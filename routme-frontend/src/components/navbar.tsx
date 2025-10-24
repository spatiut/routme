'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState, useRef, useEffect, useMemo } from 'react';
import { useMediaQuery } from '@/hooks/usemediaquery';
import { useAuth } from '@/context/authcontext';
import dynamic from 'next/dynamic';
import LoginIcon from './icons/loginicon';
import RegisterIcon from './icons/registericon';
import LogoutIcon from './icons/logouticon';
import SettingsIcon from './icons/settingsicon';
import FavoritesIcon from './icons/favoritesicon';
import CarKeysIcon from './icons/carkeysicon';
import ProfileIcon from './icons/profileicon';
import HamburgerIcon from './icons/hamburgericon';
import SupportIcon from './icons/supporticon';
import DriversLicenseIcon from './icons/driverslicenseicon';
import HelpIcon from './icons/helpicon';
import InboxIcon from './icons/inboxicon';
import { NotificationBell } from '@/components/notifications';

const LoginModal = dynamic(() => import('@/components/modals/loginmodal'), {
    loading: () => null,
    ssr: false,
  });
  
const RegisterModal = dynamic(() => import('@/components/modals/registermodal/registermodal'), {
    loading: () => null,
    ssr: false,
});
  
const RegisterWithEmailModal = dynamic(() => import('@/components/modals/registermodal/email/registeremailmodal'), {
    loading: () => null,
    ssr: false,
});

const modalRoutes = ['/login', '/register'];

export default function Navbar() {
    const pathname = usePathname();
    const [isOpen, setIsOpen] = useState(false);
    const menuRef = useRef<HTMLUListElement>(null);
    const buttonRef = useRef<HTMLButtonElement>(null);
    const router = useRouter();
    const isDesktop = useMediaQuery('(min-width: 768px)');
    const [showLoginModal, setShowLoginModal] = useState(false);
    const [showRegisterModal, setShowRegisterModal] = useState(false);
    const [showRegisterWithEmailModal, setShowRegisterWithEmailModal] = useState(false);

    const { user, logout, loading } = useAuth();

    const handleModalClick = (href: string) => {
        if (isDesktop) {
        if (href === '/login') setShowLoginModal(true);
        if (href === '/register') setShowRegisterModal(true);
        } else {
            router.push(href);
        }
    };

    const handleOpenRegisterWithEmail = () => {
        setShowRegisterModal(false);
        setShowRegisterWithEmailModal(true);
    };

    const handleLoginClick = () => {
        if (user) return;
        setShowLoginModal(true);
      };

    const linkStyle = (href: string) =>
        pathname === href ? 'text-indigo-600' : 'text-gray-600';

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
        if (
            menuRef.current &&
            !menuRef.current.contains(event.target as Node) &&
            buttonRef.current &&
            !buttonRef.current.contains(event.target as Node)
        ) {
            setIsOpen(false);
        }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, []);

    const desktopLinks = useMemo(() => {
        if (loading) return [];
      
        const links: { href?: string; label: React.ReactNode; onClick?: () => void }[] = [];
        if (!user) {
          links.push({ label: (
              <button
                onClick={handleLoginClick}
                className="text-sm font-medium p-2 rounded-[5px] hover:bg-indigo-200 no-underline flex items-center gap-1"
              >
                <LoginIcon /> Giriş
              </button>
            ),
          });
      
          links.push({ label: (
              <button
                onClick={() => setShowRegisterModal(true)}
                className="text-sm font-medium p-2 rounded-[5px] hover:bg-indigo-200 no-underline flex items-center gap-1"
              >
                <RegisterIcon /> Kayıt Ol
              </button>
            ),
          });
        }
      
        if (user?.isHost) {
          links.push({ href: '/host/profile', label: 'Host Dashboard' });
        }
      
        if (user?.isRenter) {
          links.push({ href: '/profile', label: 'Profil' });
        }
      
        return links;
      }, [user, loading, handleLoginClick]);

    const hamburgerLinks = useMemo(() => {
        if (loading) return [];
      
        // Ortak linkler (herkese açık)
        const links = [
          {href: '/support', label: (<div className="flex flex-row items-center gap-2"><SupportIcon /> Destek</div>)},
          {href: '/help', label: (<div className="flex flex-row items-center gap-2"><HelpIcon /> Yardım</div>)},
          {href: '/inbox', label: (<div className="flex flex-row items-center gap-2"><InboxIcon /> Mesajlar</div>)},
        ];
      
        // Giriş yapmamış kullanıcılar
        if (!user) {
          return [
            {href: '/login', label: (<div className="flex flex-row items-center gap-2"><LoginIcon /> Giriş</div>)},
            {href: '/register', label: (<div className="flex flex-row items-center gap-2"><RegisterIcon /> Kayıt Ol</div>)},
            ...links,
          ];
        }
      
        // Giriş yapmış kullanıcılar için ekler
        if (!user.isHost) links.unshift({href: '/become-host', label: (<div className="flex flex-row items-center gap-2"><CarKeysIcon /> Aracını Kiraya Ver</div>)});
      
        if (!user.isRenter) links.unshift({href: '/become-renter', label: (<div className="flex flex-row items-center gap-2"><DriversLicenseIcon /> Kiracı Ol</div>)});
      
        return links;
    }, [user, loading]);

    const userMenuLinks = useMemo(() => {
        if (!user) return [];
        const links = [];
      
        links.push({ href: '/favorites', label: ( <div className="flex flex-row items-center gap-2"><FavoritesIcon /> Favorilerim</div> ) });
      
        links.push({ href: '/settings', label: ( <div className="flex flex-row items-center gap-2"><SettingsIcon /> Ayarlar</div> ) });
      
        links.push({
          onClick: () => {
            logout();
            setIsOpen(false);
            router.push('/');
          },
          label: ( <div className="flex flex-row items-center gap-2 text-red-600"><LogoutIcon /> Çıkış Yap</div> ),
        });
      
        return links;
      }, [user, logout, router]);

    return (
        <nav className="bg-white border-b border-gray-200 sticky top-0 z-50">
            <div className="w-full px-2 sm:px-3 lg:px-4">
                <div className="flex justify-between h-16">
                    <div className="flex items-center">
                        <Link href="/" className="flex-shrink-0 flex items-center">
                            <span className="text-2xl font-bold text-indigo-600">RoutMe</span>
                        </Link>
                    </div>

                    {/* Desktop menu */}
                    {isDesktop && (
                        <div className="hidden md:flex md:items-center md:space-x-8">
                            <Link href="/" className={`${linkStyle('/')} hover:text-indigo-600 transition-colors`}>
                                Ana Sayfa
                            </Link>
                            <Link href="/cars" className={`${linkStyle('/cars')} hover:text-indigo-600 transition-colors`}>
                                Araçlar
                            </Link>
                            {/* Only show "Become Host" if user is not already a host */}
                            {(!user || !user.isHost) && (
                                <Link href="/become-host" className={`${linkStyle('/become-host')} hover:text-indigo-600 transition-colors`}>
                                    Ev Sahibi Ol
                                </Link>
                            )}
                            {/* Only show "Become Renter" if user is not already a renter */}
                            {(!user || !user.isRenter) && (
                                <Link href="/become-renter" className={`${linkStyle('/become-renter')} hover:text-indigo-600 transition-colors`}>
                                    Kiracı Ol
                                </Link>
                            )}
                        </div>
                    )}

                    {/* Right side */}
                    <div className="flex items-center space-x-3">
                        {/* Desktop links */}
                        {isDesktop && (
                            <div className="hidden md:flex md:items-center md:space-x-3">
                                {desktopLinks.map((link, index) => (
                                    <div key={index}>
                                        {link.href ? (
                                            <Link href={link.href} className="text-gray-600 hover:text-indigo-600 transition-colors">
                                                {link.label}
                                            </Link>
                                        ) : (
                                            link.label
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}

                        {/* Add notifications for authenticated users */}
                        {user && <NotificationBell />}

                        {/* Hamburger menu - Full edge alignment */}
                        <div className="relative">
                            <button
                                ref={buttonRef}
                                onClick={() => setIsOpen(!isOpen)}
                                className="flex items-center justify-center text-gray-600 hover:text-gray-800 focus:outline-none w-12 h-12 hover:bg-gray-100 rounded-lg transition-colors"
                            >
                                <span className="sr-only">Menüyü aç</span>
                                <div className="w-7 h-7 flex items-center justify-center">
                                    <HamburgerIcon />
                                </div>
                            </button>

                            {isOpen && (
                                <ul
                                    ref={menuRef}
                                    className="absolute right-0 mt-2 w-72 bg-white border border-gray-200 rounded-xl shadow-2xl z-50 py-2"
                                >
                                    {user && (
                                        <li>
                                            <Link
                                                href={user.isHost ? "/host/profile" : user.isRenter ? "/profile" : "/profile"}
                                                className="flex items-center px-6 py-4 text-gray-700 hover:bg-gray-50 border-b border-gray-100 transition-colors"
                                                onClick={() => setIsOpen(false)}
                                            >
                                                <ProfileIcon />
                                                <span className="ml-3 font-medium">
                                                    {user.isHost ? "Host Dashboard" : user.isRenter ? "Profil" : "Profil"}
                                                </span>
                                            </Link>
                                        </li>
                                    )}
                                    
                                    {hamburgerLinks.map((link, index) => (
                                        <li key={index}>
                                            <Link
                                                href={link.href}
                                                className="flex items-center px-6 py-4 text-gray-700 hover:bg-gray-50 transition-colors"
                                                onClick={() => {
                                                    handleModalClick(link.href);
                                                    setIsOpen(false);
                                                }}
                                            >
                                                {link.label}
                                            </Link>
                                        </li>
                                    ))}

                                    {user && userMenuLinks.map((link, index) => (
                                        <li key={`user-${index}`} className={index === 0 ? "border-t border-gray-100" : ""}>
                                            {link.href ? (
                                                <Link
                                                    href={link.href}
                                                    className="flex items-center px-6 py-4 text-gray-700 hover:bg-gray-50 transition-colors"
                                                    onClick={() => setIsOpen(false)}
                                                >
                                                    {link.label}
                                                </Link>
                                            ) : (
                                                <button
                                                    onClick={link.onClick}
                                                    className="flex items-center w-full px-6 py-4 text-gray-700 hover:bg-gray-50 transition-colors"
                                                >
                                                    {link.label}
                                                </button>
                                            )}
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Modals */}
            {showLoginModal && (
                <LoginModal
                    onClose={() => setShowLoginModal(false)}
                    onSwitchToRegister={() => {
                        setShowLoginModal(false);
                        setShowRegisterModal(true);
                    }}
                />
            )}

            {showRegisterModal && (
                <RegisterModal
                    onClose={() => setShowRegisterModal(false)}
                    onSwitchToLogin={() => {
                        setShowRegisterModal(false);
                        setShowLoginModal(true);
                    }}
                    onContinueWithEmail={handleOpenRegisterWithEmail}
                />
            )}

            {showRegisterWithEmailModal && (
                <RegisterWithEmailModal
                    onClose={() => setShowRegisterWithEmailModal(false)}
                />
            )}
        </nav>
    );
}