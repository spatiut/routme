'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import chatApi, { deleteConversation } from '@/lib/chatapi';
import { cn } from '@/utils/utils';
import { ChevronLeft, Trash2, MessageCircle, Plus, Search, Settings, Bell, Filter } from 'lucide-react';
import { useAuth } from '@/context/authcontext';
import toast from 'react-hot-toast';
import { formatDistanceToNow } from 'date-fns';
import { tr } from 'date-fns/locale';

type Conversation = {
  bookingId: string;
  hostName?: string;
  renterName?: string;
  hostFullName?: string;
  renterFullName?: string;
  hostProfilePhotoUrl?: string;
  renterProfilePhotoUrl?: string;
  lastMessage?: {
    text: string;
    createdAt: string;
  };
  onlineUsers?: string[];
  userCount?: number;
  lastMessageAt?: string;
  hostId?: string;
  renterId?: string;
};

const DEFAULT_AVATAR = "data:image/svg+xml,%3csvg width='40' height='40' xmlns='http://www.w3.org/2000/svg'%3e%3crect width='40' height='40' fill='%23e5e7eb'/%3e%3cpath d='M20 8a6 6 0 1 0 0 12 6 6 0 0 0 0-12zM9 30a11 11 0 1 1 22 0v2H9v-2z' fill='%23a1a1aa'/%3e%3c/svg%3e";

export default function InboxLayout({ children }: { children: React.ReactNode }) {
  const [showSidebar, setShowSidebar] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [swipedConversation, setSwipedConversation] = useState<string | null>(null);
  const [deleteConfirmDialog, setDeleteConfirmDialog] = useState<{
    isOpen: boolean;
    bookingId: string | null;
    conversationName: string;
  }>({ isOpen: false, bookingId: null, conversationName: '' });
  const sidebarRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const { user } = useAuth();

  useEffect(() => {
    const checkMobile = () => {
      const mobile = window.innerWidth < 768;
      setIsMobile(mobile);
      setShowSidebar(!mobile);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        isMobile &&
        showSidebar &&
        sidebarRef.current &&
        !sidebarRef.current.contains(e.target as Node)
      ) {
        setShowSidebar(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isMobile, showSidebar]);

  const fetchConversations = async () => {
    try {
      const res = await chatApi.get('/chat/inbox/conversations');
      setConversations(res.data);
    } catch (err) {
      toast.error('Konuşmalar yüklenirken hata oluştu');
    }
  };

  useEffect(() => {
    fetchConversations();
  }, []);

  const handleDeleteConversation = async (bookingId: string, reason?: string) => {
    try {
      const response = await deleteConversation(bookingId, reason);
      if (response.data.success) {
        toast.success(response.data.message || 'Konuşma başarıyla silindi');
        await fetchConversations();
        if (window.location.pathname.includes(bookingId)) {
          router.push('/inbox');
        }
      }
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || 'Konuşma silinirken hata oluştu';
      toast.error(errorMessage);
    }
    setDeleteConfirmDialog({ isOpen: false, bookingId: null, conversationName: '' });
  };

  const handleBack = () => {
    setShowSidebar(true);
  };

  const handleOpenConversation = (bookingId: string) => {
    if (isMobile) setShowSidebar(false);
    router.push(`/inbox/${bookingId}`);
  };

  const isUserOnline = (onlineUsers?: string[], userId?: string | number) => {
    if (!onlineUsers || !userId) return false;
    return onlineUsers.includes(String(userId));
  };

  const currentUserId = user?.id ? String(user.id) : '1';

  const uniqueConversations = conversations.filter(
    (conv, index, self) =>
      index === self.findIndex((c) => c.bookingId === conv.bookingId)
  );

  const filteredConversations = uniqueConversations.filter(conv => {
    if (!searchQuery.trim()) return true;
    const isHost = String(conv.hostId) === String(currentUserId);
    const otherUserName = isHost ? conv.renterFullName : conv.hostFullName;
    return otherUserName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
           conv.lastMessage?.text?.toLowerCase().includes(searchQuery.toLowerCase());
  });

  return (
    <div className="flex h-[calc(100vh-64px)] relative bg-gray-50">
      {/* Enhanced Delete Confirmation Dialog */}
      {deleteConfirmDialog.isOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-md w-full mx-4 border border-gray-100">
            <div className="flex items-center gap-4 mb-6">
              <div className="w-14 h-14 bg-red-50 rounded-full flex items-center justify-center">
                <Trash2 className="w-7 h-7 text-red-600" />
              </div>
              <div>
                <h3 className="text-xl font-semibold text-gray-900">Konuşmayı Sil</h3>
                <p className="text-sm text-gray-500 mt-1">Bu işlem geri alınamaz</p>
              </div>
            </div>
            <div className="bg-gray-50 rounded-lg p-4 mb-6">
              <p className="text-gray-700">
                <span className="font-semibold text-gray-900">{deleteConfirmDialog.conversationName}</span> ile olan konuşmanızı silmek istediğinizden emin misiniz? 
                Tüm mesajlar kalıcı olarak silinecektir.
              </p>
            </div>
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setDeleteConfirmDialog({ isOpen: false, bookingId: null, conversationName: '' })}
                className="px-6 py-3 text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-xl transition-colors font-medium"
              >
                İptal
              </button>
              <button
                onClick={() => {
                  if (deleteConfirmDialog.bookingId) {
                    handleDeleteConversation(deleteConfirmDialog.bookingId, 'Kullanıcı tarafından silindi');
                  }
                }}
                className="px-6 py-3 bg-red-600 text-white hover:bg-red-700 rounded-xl transition-colors font-medium"
              >
                Sil
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Enhanced Tool-like Sidebar */}
      <div
        ref={sidebarRef}
        className={cn(
          'w-96 bg-white border-r border-gray-200 overflow-hidden transition-transform duration-300 z-20 md:static fixed h-full shadow-xl md:shadow-lg',
          showSidebar ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        {/* Modern Sidebar Header */}
        <div className="bg-gradient-to-br from-slate-900 via-gray-800 to-slate-900 text-white p-6 border-b border-gray-700">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center shadow-lg">
                <MessageCircle className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="font-bold text-xl">Mesajlar</h1>
                <p className="text-slate-300 text-sm">{filteredConversations.length} aktif konuşma</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => router.push('/inbox')}
                className="p-2 hover:bg-white hover:bg-opacity-10 rounded-lg transition-colors"
                title="Yeni konuşma başlat"
              >
                <Plus className="w-5 h-5" />
              </button>
              <button className="p-2 hover:bg-white hover:bg-opacity-10 rounded-lg transition-colors">
                <Settings className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Search Bar */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Konuşmalarda ara..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-3 bg-white bg-opacity-10 backdrop-blur-sm border border-white border-opacity-20 rounded-xl text-white placeholder-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-transparent transition-all"
            />
          </div>
        </div>

        {/* Conversations List */}
        <div className="flex-1 overflow-y-auto bg-gray-50">
          {filteredConversations.length === 0 ? (
            <div className="p-8 text-center">
              <div className="w-20 h-20 bg-gray-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <MessageCircle className="w-10 h-10 text-gray-400" />
              </div>
              <h3 className="font-semibold text-gray-900 mb-2 text-lg">
                {searchQuery ? 'Konuşma bulunamadı' : 'Henüz mesaj yok'}
              </h3>
              <p className="text-sm text-gray-500 mb-6">
                {searchQuery ? 'Farklı bir arama terimi deneyin' : 'Rezervasyonlarınızdan konuşma başlatabilirsiniz'}
              </p>
              {!searchQuery && (
                <button
                  onClick={() => router.push('/inbox')}
                  className="px-6 py-3 bg-gradient-to-r from-indigo-600 to-blue-600 text-white rounded-xl text-sm font-medium hover:from-indigo-700 hover:to-blue-700 transition-all shadow-lg"
                >
                  Konuşma Başlat
                </button>
              )}
            </div>
          ) :
            <div className="p-2">
              {filteredConversations.map((conv) => {
                const isHost = String(conv.hostId) === String(currentUserId);
                const otherUserName = isHost ? conv.renterFullName : conv.hostFullName;
                const otherUserPhoto = (isHost ? conv.renterProfilePhotoUrl : conv.hostProfilePhotoUrl) || DEFAULT_AVATAR;
                const otherUserId = isHost ? conv.renterId : conv.hostId;
                const isOnline = isUserOnline(conv.onlineUsers, otherUserId);
                
                return (
                  <div
                    key={conv.bookingId}
                    className="relative group mb-2"
                    onClick={() => handleOpenConversation(conv.bookingId)}
                    onTouchStart={(e) => {
                      e.preventDefault();
                      setSwipedConversation(conv.bookingId);
                    }}
                    onTouchEnd={() => setSwipedConversation(null)}
                  >
                    <div className="bg-white hover:bg-blue-50 transition-all duration-200 cursor-pointer rounded-xl border border-gray-200 hover:border-blue-200 hover:shadow-md p-4 group-hover:scale-[1.02]">
                      <div className="flex items-center gap-4">
                        <div className="relative flex-shrink-0">
                          <img
                            src={otherUserPhoto}
                            alt={otherUserName || 'User'}
                            className="w-14 h-14 rounded-full object-cover border-2 border-gray-200 group-hover:border-blue-300 transition-colors shadow-sm"
                            onError={(e) => {
                              (e.target as HTMLImageElement).src = DEFAULT_AVATAR;
                            }}
                          />
                          {isOnline && (
                            <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-green-500 rounded-full border-2 border-white shadow-sm">
                              <div className="w-full h-full bg-green-400 rounded-full animate-pulse"></div>
                            </div>
                          )}
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between mb-2">
                            <h3 className="font-semibold text-gray-900 truncate text-lg">
                              {otherUserName || 'Kullanıcı'}
                            </h3>
                            {conv.lastMessage && (
                              <span className="text-xs text-gray-500 flex-shrink-0 ml-2 bg-gray-100 px-2 py-1 rounded-full">
                                {formatDistanceToNow(new Date(conv.lastMessage.createdAt), {
                                  addSuffix: true,
                                  locale: tr
                                })}
                              </span>
                            )}
                          </div>
                          <p className="text-sm text-gray-600 truncate leading-relaxed">
                            {conv.lastMessage?.text || 'Henüz mesaj yok'}
                          </p>
                          {isOnline && (
                            <div className="flex items-center gap-2 mt-2">
                              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                              <span className="text-xs text-green-600 font-medium">Aktif</span>
                            </div>
                          )}
                        </div>

                        <div className="flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setDeleteConfirmDialog({
                                isOpen: true,
                                bookingId: conv.bookingId,
                                conversationName: otherUserName || 'Kullanıcı'
                              });
                            }}
                            className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                            title="Konuşmayı Sil"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {/* Mobile swipe delete indicator */}
                      {swipedConversation === conv.bookingId && (
                        <div className="absolute right-0 top-0 h-full flex items-center">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setDeleteConfirmDialog({
                                isOpen: true,
                                bookingId: conv.bookingId,
                                conversationName: otherUserName || 'Kullanıcı'
                              });
                              setSwipedConversation(null);
                            }}
                            className="bg-red-600 text-white p-4 h-full hover:bg-red-700 transition flex items-center justify-center rounded-r-xl"
                            title="Konuşmayı Sil"
                          >
                            <Trash2 className="w-5 h-5" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          }
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 relative z-10 bg-white">
        {isMobile && !showSidebar && (
          <button
            onClick={handleBack}
            className="absolute left-4 top-4 z-30 p-3 bg-white shadow-xl rounded-full border border-gray-200 hover:bg-gray-50 transition-colors"
          >
            <ChevronLeft className="h-5 w-5 text-gray-600" />
          </button>
        )}
        <div className="h-full w-full overflow-hidden">{children}</div>
      </div>
    </div>
  );
}