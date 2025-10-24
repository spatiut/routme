'use client';

import { useParams } from 'next/navigation';
import { useEffect, useState, useCallback, useRef } from 'react';
import chatApi from '@/lib/chatapi';
import { EnhancedChatBubble } from '@/components/chat/enhanced/ChatBubble';
import { EnhancedMessageInput } from '@/components/chat/enhanced/MessageInput';
import { io, Socket } from 'socket.io-client';
import { useAuth } from '@/context/authcontext';

// Default avatar as a data URI (40x40 gray circle with user icon)
const DEFAULT_AVATAR = "data:image/svg+xml,%3csvg width='40' height='40' xmlns='http://www.w3.org/2000/svg'%3e%3crect width='40' height='40' fill='%23e5e7eb'/%3e%3cpath d='M20 8a6 6 0 1 0 0 12 6 6 0 0 0 0-12zM9 30a11 11 0 1 1 22 0v2H9v-2z' fill='%23a1a1aa'/%3e%3c/svg%3e";

type Message = {
  id: string;
  senderId: string;
  text: string;
  content?: string;
  createdAt: string;
  status?: 'sent' | 'delivered' | 'read';
};

type Conversation = {
  id: string;
  bookingId: string;
  currentUserId: string;
  hostName?: string;
  renterName?: string;
  hostFullName?: string;
  renterFullName?: string;
  hostProfilePhotoUrl?: string;
  renterProfilePhotoUrl?: string;
  onlineUsers?: string[];
  userCount?: number;
  lastMessage?: Message;
  lastMessageAt?: string;
  hostId?: string | number;
  renterId?: string | number;
};

export default function ChatRoomPage() {
  const { bookingId } = useParams() as { bookingId: string };
  const { user } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [otherUserTyping, setOtherUserTyping] = useState(false);
  const [roomInfo, setRoomInfo] = useState<any>(null);
  const [isUserInRoom, setIsUserInRoom] = useState(false);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const socketRef = useRef<Socket | null>(null);
  const [error, setError] = useState<string | null>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const fetchData = useCallback(async () => {
    if (!bookingId) return;
    
    try {
      setLoading(true);
      setError(null);
      
      // Get messages for this booking
      let messages: Message[] = [];
      try {
        const msgRes = await chatApi.get(`/chat/messages/${bookingId}`);
        messages = msgRes.data;
      } catch (error) {
        // Don't fail completely if messages can't be loaded
        messages = [];
      }
      
      // Get conversation info from inbox context
      let conversationData: any = null;
      try {
        const inboxRes = await chatApi.get('/chat/inbox/context');
        const bookingInfo = inboxRes.data.find((b: any) => b.id === bookingId);
        if (bookingInfo) {
          conversationData = {
            id: bookingInfo.id,
            bookingId: bookingInfo.id,
            hostFullName: bookingInfo.hostFullName,
            renterFullName: bookingInfo.renterFullName,
            hostProfilePhotoUrl: bookingInfo.hostProfilePhotoUrl,
            renterProfilePhotoUrl: bookingInfo.renterProfilePhotoUrl,
            hostId: bookingInfo.hostId,
            renterId: bookingInfo.renterId,
            onlineUsers: bookingInfo.onlineUsers || [],
            userCount: bookingInfo.userCount || 0
          };
        }
      } catch (error) {
        // Could not get inbox context, continue with basic data
      }
      
      // If we don't have conversation data, create a basic one
      if (!conversationData) {
        conversationData = {
          id: bookingId,
          bookingId: bookingId,
          hostFullName: 'Ev Sahibi',
          renterFullName: 'Kiracı',
          hostId: user?.id ? String(user.id) : '1',
          renterId: user?.id ? String(user.id) : '2',
          onlineUsers: [],
          userCount: 0
        };
      }
      
      // Map the conversation data to the expected format
      const mappedConversation: Conversation = {
        id: conversationData.bookingId,
        bookingId: conversationData.bookingId,
        currentUserId: user?.id ? String(user.id) : '1',
        hostFullName: conversationData.hostFullName,
        renterFullName: conversationData.renterFullName,
        hostProfilePhotoUrl: conversationData.hostProfilePhotoUrl,
        renterProfilePhotoUrl: conversationData.renterProfilePhotoUrl,
        hostId: conversationData.hostId,
        renterId: conversationData.renterId,
        onlineUsers: conversationData.onlineUsers || [],
        userCount: conversationData.userCount || 0
      };
      
      // Map messages to the expected format
      const mappedMessages: Message[] = messages.map((msg: any) => ({
        id: msg.id,
        content: msg.text || msg.content,
        text: msg.text || msg.content,
        type: 'text',
        status: msg.status || 'sent',
        senderId: msg.senderId,
        createdAt: msg.createdAt,
      }));
      
      // Set the last message if available
      if (mappedMessages.length > 0) {
        mappedConversation.lastMessage = mappedMessages[0];
        mappedConversation.lastMessageAt = mappedMessages[0].createdAt;
      }
      
      setConversation(mappedConversation);
      // Sort messages in chronological order (oldest first) for proper display
      setMessages(mappedMessages.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()));
      setRoomInfo({
        bookingId: bookingId,
        userCount: conversationData.userCount || 0,
        onlineUsers: conversationData.onlineUsers || [],
        participants: []
      });
      setIsUserInRoom(true);
      
    } catch (err) {
      setError('Mesajlar yüklenirken bir hata oluştu. Lütfen sayfayı yenileyin.');
    } finally {
      setLoading(false);
    }
  }, [bookingId, user?.id]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    // Connect to socket.io server
    const socketUrl = process.env.NEXT_PUBLIC_CHAT_SOCKET_URL || 'ws://localhost:4010/chat';
    
    const socket = io(socketUrl, {
      transports: ['websocket'],
      withCredentials: true,
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      // WebSocket connected successfully
    });

    socket.on('connect_error', (error) => {
      // WebSocket connection error
    });

    socket.on('disconnect', (reason) => {
      // WebSocket disconnected
    });

    // Join the booking room
    if (bookingId) {
      socket.emit('joinRoom', { 
        bookingId: bookingId,
        userId: conversation?.currentUserId || '1',
        userName: 'Web User'
      });
    }

    // Listen for new messages
    socket.on('message', (message: any) => {
      const newMessage: Message = {
        id: message.id || `ws-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        text: message.text || message.content,
        content: message.text || message.content,
        senderId: message.senderId,
        createdAt: message.createdAt || new Date().toISOString(),
        status: 'delivered'
      };
      
      setMessages(prev => {
        // Avoid duplicates
        if (prev.some(m => m.id === newMessage.id)) return prev;
        return [...prev, newMessage];
      });
    });

    // Listen for typing events
    socket.on('userTyping', ({ userId, isTyping }: { userId: string; isTyping: boolean }) => {
      if (userId !== (conversation?.currentUserId || '1')) {
        setOtherUserTyping(isTyping);
      }
    });

    // Listen for user join/leave events
    socket.on('userJoined', (data: any) => {
      setRoomInfo(data);
    });

    socket.on('userLeft', (data: any) => {
      setRoomInfo(data);
    });

    return () => {
      socket.disconnect();
    };
  }, [bookingId, conversation?.currentUserId]);

  const handleSend = async (text: string) => {
    if (!text.trim() || sending || !bookingId) return;

    const optimisticMessage: Message = {
      id: `temp-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      text: text.trim(),
      content: text.trim(),
      senderId: conversation?.currentUserId || '1',
      createdAt: new Date().toISOString(),
      status: 'sent'
    };

    try {
      setSending(true);
      setMessages(prev => [...prev, optimisticMessage]);

      // Ensure user is in the room before sending
      try {
        await chatApi.post('/chat/room/join', { bookingId });
      } catch (err) {
        setMessages(prev => prev.filter(m => m.id !== optimisticMessage.id));
        setSending(false);
        return;
      }

      // Now send the message
      try {
        await chatApi.post('/chat/send-enhanced', {
          bookingId,
          text: text.trim(),
          type: 'text',
        });
      } catch (error) {
        // Fallback to basic send
        await chatApi.post('/chat/send', {
          bookingId,
          text: text.trim(),
        });
      }
    } catch (err) {
      setMessages(prev => prev.filter(m => m.id !== optimisticMessage.id));
    } finally {
      setSending(false);
    }
  };

  const handleTypingStart = () => {
    if (!isTyping) {
      setIsTyping(true);
      socketRef.current?.emit('typing', { bookingId, isTyping: true });
    }
    
    // Clear existing timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
  };

  const handleTypingStop = () => {
    setIsTyping(false);
    socketRef.current?.emit('typing', { bookingId, isTyping: false });
    
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
  };

  if (loading) return (
    <div className="flex items-center justify-center h-full bg-gradient-to-br from-blue-50 to-indigo-50">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto mb-4"></div>
        <p className="text-gray-600 font-medium">Sohbet yükleniyor...</p>
      </div>
    </div>
  );

  if (error) return (
    <div className="flex items-center justify-center h-full bg-gradient-to-br from-red-50 to-pink-50">
      <div className="text-center max-w-md mx-auto p-6">
        <div className="text-red-500 mb-4">
          <svg className="w-16 h-16 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
          </svg>
        </div>
        <h3 className="text-lg font-semibold text-gray-900 mb-2">Bağlantı Hatası</h3>
        <p className="text-gray-600 mb-4">{error}</p>
        <button 
          onClick={() => {
            setError(null);
            fetchData();
          }}
          className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors font-medium"
        >
          Tekrar Dene
        </button>
      </div>
    </div>
  );

  // Robust online status logic
  const isHost = String(conversation?.hostId) === String(conversation?.currentUserId);
  const otherUserId = isHost ? String(conversation?.renterId) : String(conversation?.hostId);
  const otherUserOnline = conversation?.onlineUsers?.includes(otherUserId);
  
  const currentUserId = conversation?.currentUserId || (user?.id ? String(user.id) : '1');
  const otherUserName = isHost ? conversation?.renterFullName : conversation?.hostFullName;
  const otherUserPhoto = (isHost ? conversation?.renterProfilePhotoUrl : conversation?.hostProfilePhotoUrl) || DEFAULT_AVATAR;

  return (
    <div className="flex flex-col h-full max-h-[calc(100vh-64px)] bg-gradient-to-br from-gray-50 to-blue-50">
      {/* Enhanced Header */}
      <div className="flex-shrink-0 p-6 bg-white border-b border-gray-200 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="relative">
            <img
              src={otherUserPhoto}
              alt={otherUserName}
              className="w-12 h-12 rounded-full object-cover border-2 border-gray-200 shadow-sm"
              onError={(e) => {
                (e.target as HTMLImageElement).src = DEFAULT_AVATAR;
              }}
            />
            {otherUserOnline && (
              <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 rounded-full border-2 border-white shadow-sm"></div>
            )}
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="text-xl font-semibold text-gray-900 truncate">{otherUserName}</h1>
            <div className="flex items-center gap-2 text-sm">
              {otherUserOnline ? (
                <span className="flex items-center gap-1 text-green-600 font-medium">
                  <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                  Çevrimiçi
                </span>
              ) : (
                <span className="text-gray-500">Çevrimdışı</span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Enhanced Messages Area */}
      <div className="flex-1 overflow-y-auto p-6 space-y-4 min-h-0">
        {messages.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-center max-w-sm mx-auto">
              <div className="text-gray-400 mb-4">
                <svg className="w-16 h-16 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-gray-700 mb-2">Sohbet Başlatın</h3>
              <p className="text-gray-500 text-sm">Bu rezervasyona ait henüz bir mesaj yok.</p>
              <p className="text-gray-400 text-xs mt-1">İlk mesajınızı göndererek konuşmayı başlatın</p>
            </div>
          </div>
        ) : (
          <div className="space-y-1">
            {/* Typing indicator */}
            {otherUserTyping && (
              <div className="flex justify-start mb-4">
                <div className="bg-gray-100 rounded-2xl rounded-bl-md px-4 py-3 max-w-xs">
                  <div className="flex items-center gap-1">
                    <span className="text-xs text-gray-500 mr-2">{otherUserName} yazıyor</span>
                    <div className="flex space-x-1">
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                    </div>
                  </div>
                </div>
              </div>
            )}
            
            {messages.map((msg, index) => {
              const isOwn = String(msg.senderId) === String(conversation?.currentUserId);
              const previousMsg = messages[index - 1];
              const isGrouped = previousMsg && 
                previousMsg.senderId === msg.senderId && 
                new Date(msg.createdAt).getTime() - new Date(previousMsg.createdAt).getTime() < 300000; // 5 minutes
              
              return (
                <EnhancedChatBubble
                  key={msg.id}
                  message={msg}
                  isOwn={isOwn}
                  avatar={isOwn ? undefined : otherUserPhoto}
                  showAvatar={!isOwn && !isGrouped}
                  showTimestamp={!isGrouped}
                  isGrouped={isGrouped}
                />
              );
            })}
            
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Enhanced Message Input */}
      <div className="flex-shrink-0 p-6 bg-white border-t border-gray-200">
        <EnhancedMessageInput 
          onSend={handleSend}
          disabled={sending}
          placeholder={`${otherUserName} ile mesajlaşın...`}
          onTypingStart={handleTypingStart}
          onTypingStop={handleTypingStop}
        />
      </div>
    </div>
  );
}