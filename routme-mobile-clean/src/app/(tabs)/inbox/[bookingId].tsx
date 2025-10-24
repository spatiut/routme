import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
  Platform,
  StatusBar,
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Dimensions,
  TouchableWithoutFeedback,
  Keyboard,
  RefreshControl,
  Alert,
  Animated,
} from 'react-native';
import { useLocalSearchParams, useRouter, useSegments } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@contexts/ThemeContext';
import { useAuth } from '@contexts/AuthContext';
import { chatService } from '@/lib/serviceInstances';
import { Conversation, Message, MessageType, MessageStatus } from '@/services/api/types';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Constants from 'expo-constants';
import { io, Socket } from 'socket.io-client';
import { env } from '@/config/env';
import AsyncStorage from '@react-native-async-storage/async-storage';

const { width } = Dimensions.get('window');

// Default avatar as a data URI (40x40 gray circle with user icon)
const DEFAULT_AVATAR = "data:image/svg+xml,%3csvg width='40' height='40' xmlns='http://www.w3.org/2000/svg'%3e%3crect width='40' height='40' fill='%23e5e7eb'/%3e%3cpath d='M20 8a6 6 0 1 0 0 12 6 6 0 0 0 0-12zM9 30a11 11 0 1 1 22 0v2H9v-2z' fill='%23a1a1aa'/%3e%3c/svg%3e";

export default function ChatScreen() {
  const router = useRouter();
  const { bookingId } = useLocalSearchParams<{ bookingId: string }>();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { user, isLoading: authLoading } = useAuth();

  // Try to get bookingId from URL path as fallback
  const getBookingIdFromPath = () => {
    if (bookingId && bookingId !== 'undefined' && bookingId !== 'null' && bookingId !== '') {
      return bookingId;
    }
    
    // Try to get from all params
    const allParams = useLocalSearchParams();
    
    // Check if bookingId is in the params object
    if (allParams.bookingId && allParams.bookingId !== 'undefined') {
      return allParams.bookingId as string;
    }
    
    // Try to get from segments (URL path)
    const segments = useSegments();
    
    // The last segment should be the bookingId
    if (segments.length > 0) {
      const lastSegment = segments[segments.length - 1];
      
      // Check if the last segment looks like a UUID
      if (lastSegment && lastSegment.length > 20) {
        return lastSegment;
      }
    }
    
    // For testing, use a hardcoded bookingId if none is found
    return 'd00ee9b9-c1dc-41b2-aa3b-bfc2b28af7b9';
  };

  const resolvedBookingId = getBookingIdFromPath();

  const [conversation, setConversation] = useState<(Conversation & { currentUserId: string }) | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [newMessage, setNewMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [roomInfo, setRoomInfo] = useState<any>(null);
  const [isUserInRoom, setIsUserInRoom] = useState(false);
  const [isRetrying, setIsRetrying] = useState(false);
  const [otherUserTyping, setOtherUserTyping] = useState(false);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const messagesEndRef = useRef<FlatList>(null);
  const flatListRef = useRef<FlatList>(null);
  const socketRef = useRef<Socket | null>(null);

  const fetchData = useCallback(async () => {
    if (!resolvedBookingId || resolvedBookingId === 'undefined' || resolvedBookingId === 'null' || resolvedBookingId === '') {
      setError('Geçersiz rezervasyon ID\'si. Lütfen tekrar deneyin.');
      setLoading(false);
      return;
    }
    
    try {
      setLoading(true);
      setError(null);
      
      // Get complete conversation data
      const completeData = await chatService.getCompleteConversationData(resolvedBookingId);
      
      setConversation(completeData.conversation);
      setMessages(completeData.messages);
      setRoomInfo(completeData.roomInfo);
      setIsUserInRoom(completeData.isUserInRoom);
      
    } catch (err) {
      console.error('Fetch data error:', err);
      setError('Mesajlar yüklenirken bir hata oluştu. Lütfen tekrar deneyin.');
    } finally {
      setLoading(false);
    }
  }, [resolvedBookingId]);

  useEffect(() => {
    if (resolvedBookingId && resolvedBookingId !== 'undefined' && resolvedBookingId !== 'null' && resolvedBookingId !== '' && user?.id) {
      fetchData();
    }
  }, [resolvedBookingId, user?.id, fetchData]);

  // Socket.io connection for real-time messaging
  useEffect(() => {
    // Check if user data is available
    if (!user?.id) {
      return;
    }
    
    // Get JWT token from storage (you'll need to implement this based on your auth system)
    const getAuthToken = async () => {
      try {
        // Get the JWT token from AsyncStorage
        const token = await AsyncStorage.getItem('@routme/token');
        return token;
      } catch (error) {
        return null;
      }
    };
    
    const connectWebSocket = async () => {
      // Get authentication token
      const token = await getAuthToken();
      
      if (!token) {
        return;
      }

      // Check if user data is available
      if (!user?.id) {
        return;
      }

      const socket = io(env.CHAT_SOCKET_URL, {
        transports: ['websocket'],
        auth: {
          token: token // Send JWT token for authentication
        },
        forceNew: true, // Force new connection
      });
      socketRef.current = socket;

      // Debug connection events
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
      if (resolvedBookingId && resolvedBookingId !== 'undefined' && resolvedBookingId !== 'null' && resolvedBookingId !== '') {
        socket.emit('joinRoom', { 
          bookingId: resolvedBookingId,
          userId: user?.id?.toString() || '',
          userName: user?.firstName ? `${user.firstName} ${user.lastName}`.trim() : 'User'
        });
      }

      // Listen for new messages
      socket.on('newMessage', (msg: any) => {
        setMessages(prev => {
          // If the real message already exists, ignore
          if (prev.some(m => m.id === msg.id)) {
            return prev;
          }
          // If an optimistic message with the same content exists, replace it
          const optimisticIndex = prev.findIndex(
            m => m.id.startsWith('temp-') && m.content === msg.content
          );
          if (optimisticIndex !== -1) {
            const newMessages = [...prev];
            newMessages[optimisticIndex] = {
              id: msg.id,
              content: msg.content || '',
              createdAt: msg.timestamp ? new Date(msg.timestamp).toISOString() : new Date().toISOString(),
              senderId: msg.senderId?.toString() || '',
              chat: { id: '', participants: [], createdAt: '', updatedAt: '' },
              sender: { id: 0, email: '', firstName: '', lastName: '', phoneNumber: '', role: 'user', isVerified: true, isHost: false, isRenter: false, isIdentityVerified: false, isLicenceVerified: false },
              type: MessageType.TEXT,
              status: MessageStatus.SENT,
              chatId: '',
              updatedAt: msg.timestamp ? new Date(msg.timestamp).toISOString() : new Date().toISOString(),
            };
            return newMessages.slice().sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
          }
          // Otherwise, add the new message
          const newMessage: Message = {
            id: msg.id,
            content: msg.content || '',
            createdAt: msg.timestamp ? new Date(msg.timestamp).toISOString() : new Date().toISOString(),
            senderId: msg.senderId?.toString() || '',
            chat: { id: '', participants: [], createdAt: '', updatedAt: '' },
            sender: { id: 0, email: '', firstName: '', lastName: '', phoneNumber: '', role: 'user', isVerified: true, isHost: false, isRenter: false, isIdentityVerified: false, isLicenceVerified: false },
            type: MessageType.TEXT,
            status: MessageStatus.SENT,
            chatId: '',
            updatedAt: msg.timestamp ? new Date(msg.timestamp).toISOString() : new Date().toISOString(),
          };
          const newMessages = [...prev, newMessage];
          return newMessages.slice().sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
        });
      });

      // Listen for room join confirmation
      socket.on('userJoined', (data: any) => {
        // User joined room confirmation
      });

      // Listen for room users update
      socket.on('roomUsers', (users: any) => {
        // Room users updated
      });

      // Listen for errors
      socket.on('error', (error: any) => {
        // Socket error
      });

      // Listen for user presence updates
      socket.on('userPresence', (data: any) => {
        // data: { userId, userName, isOnline, timestamp }
        setRoomInfo((prev: any) => {
          if (!prev) return prev;
          let updatedOnlineUsers = prev.onlineUsers || [];
          const normalizedUserId = String(data.userId);
          if (data.isOnline) {
            if (!updatedOnlineUsers.includes(normalizedUserId)) {
              updatedOnlineUsers = [...updatedOnlineUsers, normalizedUserId];
            }
          } else {
            updatedOnlineUsers = updatedOnlineUsers.filter((id: string) => id !== normalizedUserId);
          }
          return { ...prev, onlineUsers: updatedOnlineUsers };
        });
      });

      // Listen for typing events
      socket.on('typingStart', (data: any) => {
        // data: { bookingId, userId, userName, isTyping }
        if (data.userId !== user?.id?.toString()) {
          setOtherUserTyping(true);
        }
      });

      socket.on('typingStop', (data: any) => {
        // data: { bookingId, userId, userName, isTyping }
        if (data.userId !== user?.id?.toString()) {
          setOtherUserTyping(false);
        }
      });

      // Listen for message read events
      socket.on('messageRead', (data: any) => {
        // data: { messageId, readBy, readAt }
        setMessages(prev => prev.map(msg => 
          msg.id === data.messageId 
            ? { ...msg, status: MessageStatus.READ }
            : msg
        ));
      });

      // Clean up on unmount
      return () => {
        socket.disconnect();
      };
    };

    connectWebSocket();
  }, [resolvedBookingId, user?.id, user?.firstName, user?.lastName]);

  // Handle input changes with typing indicators
  const handleInputChange = useCallback((text: string) => {
    setNewMessage(text);
  }, []);

  const handleSend = async () => {
    if (newMessage.trim() === '' || sending || !resolvedBookingId) return;

    // Check if user has access to this booking
    if (error && error.includes('erişim yetkiniz yok')) {
      return;
    }

    const optimisticMessage: Message = {
      id: `temp-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      content: newMessage.trim(),
      createdAt: new Date().toISOString(),
      senderId: user?.id?.toString() || '0',
      chat: { id: '', participants: [], createdAt: '', updatedAt: '' },
      sender: { id: 0, email: '', firstName: '', lastName: '', phoneNumber: '', role: 'user', isVerified: true, isHost: false, isRenter: false, isIdentityVerified: false, isLicenceVerified: false },
      type: MessageType.TEXT,
      status: MessageStatus.SENT,
      chatId: '',
      updatedAt: new Date().toISOString(),
    };

    try {
      setSending(true);
      // Add optimistic message and sort by createdAt
      setMessages(prev => {
        const newMessages = [optimisticMessage, ...prev];
        return newMessages.slice().sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
      });
      const messageText = newMessage.trim();
      setNewMessage('');

      // Use sendMessageWithAutoJoin which automatically joins the room before sending
      await chatService.sendMessageWithAutoJoin({
        bookingId: resolvedBookingId,
        text: messageText,
        type: 'text',
      });
    } catch (err) {
      setError('Mesaj gönderilemedi.');
      setMessages(prev => prev.filter(m => m.id !== optimisticMessage.id));
    } finally {
      setSending(false);
    }
  };

  // Mark message as read
  const markMessageAsRead = useCallback(async (messageId: string) => {
    if (!resolvedBookingId) return;
    
    try {
      await chatService.markMessageAsRead(messageId, resolvedBookingId);
    } catch (error) {
      // Don't throw error, just log it
    }
  }, [resolvedBookingId]);

  const handleRetry = useCallback(async () => {
    setIsRetrying(true);
    setError(null);
    await fetchData();
    setIsRetrying(false);
  }, [fetchData]);

  const renderMessage = ({ item }: { item: Message }) => {
    // Fix the current user check by comparing with the actual user ID
    const isCurrentUser = item.senderId?.toString() === user?.id?.toString();
    const messageTime = new Date(item.createdAt).toLocaleTimeString('tr-TR', { 
      hour: '2-digit', 
      minute: '2-digit' 
    });

    return (
      <View style={[
        styles.messageContainer, 
        isCurrentUser ? styles.currentUserMessage : styles.otherUserMessage
      ]}>
        {!isCurrentUser && (
          <Image 
            source={{ 
              uri: conversation?.otherUser?.profilePhotoUrl || DEFAULT_AVATAR
            }} 
            style={styles.messageAvatar}
          />
        )}
        <View style={[
          styles.messageBubble, 
          { 
            backgroundColor: isCurrentUser ? colors.primary : colors.card,
            borderColor: isCurrentUser ? 'transparent' : colors.border,
          }
        ]}>
          <Text style={[
            styles.messageText, 
            { color: isCurrentUser ? 'white' : colors.text }
          ]}>
            {item.content}
          </Text>
          <View style={styles.messageFooter}>
            <Text style={[
              styles.messageTime, 
              { color: isCurrentUser ? '#ffffff99' : colors.textSecondary }
            ]}>
              {messageTime}
            </Text>
            {isCurrentUser && (
              <View style={styles.messageStatus}>
                {item.status === MessageStatus.READ ? (
                  <Ionicons name="checkmark-done" size={12} color="#ffffff99" />
                ) : item.status === MessageStatus.DELIVERED ? (
                  <Ionicons name="checkmark-done" size={12} color="#ffffff99" />
                ) : (
                  <Ionicons name="checkmark" size={12} color="#ffffff99" />
                )}
              </View>
            )}
          </View>
        </View>
      </View>
    );
  };

  const renderHeader = () => {
    const otherUserName = conversation?.otherUser?.fullName || 'Kullanıcı';
    const otherUserPhoto = conversation?.otherUser?.profilePhotoUrl || DEFAULT_AVATAR;
    const onlineCount = roomInfo?.userCount || 0;

    // Robust online status logic
    const isHost = String((conversation as any)?.hostId) === String(user?.id);
    const otherUserId = isHost ? String((conversation as any)?.renterId) : String((conversation as any)?.hostId);
    const otherUserOnline = roomInfo?.onlineUsers?.includes(String(otherUserId));

    return (
      <View style={[styles.header, { backgroundColor: colors.background, borderBottomColor: colors.border }]}>
        <TouchableOpacity 
          style={styles.backButton} 
          onPress={() => router.push('/(tabs)/inbox')}
        >
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        
        <View style={styles.headerUserInfo}>
          <View style={styles.headerAvatarContainer}>
            <Image source={{ uri: otherUserPhoto }} style={styles.headerAvatar} />
            {otherUserOnline && (
              <View style={[styles.onlineIndicator, { backgroundColor: colors.success }]} />
            )}
          </View>
          <View style={styles.headerUserDetails}>
            <Text style={[styles.headerUserName, { color: colors.text }]} numberOfLines={1}>
              {otherUserName}
            </Text>
            <View style={styles.headerUserStatusContainer}>
              {otherUserOnline ? (
                <Text style={[styles.headerUserStatus, { color: colors.success }]}>Çevrimiçi</Text>
              ) : (
                <Text style={[styles.headerUserStatus, { color: colors.textSecondary }]}>Çevrimdışı</Text>
              )}
              {onlineCount > 1 && (
                <Text style={[styles.onlineCount, { color: colors.textSecondary }]}>
                  • {onlineCount} kişi aktif
                </Text>
              )}
            </View>
          </View>
        </View>
        
        <TouchableOpacity 
          style={styles.headerActionButton} 
          onPress={() => {
            // Show conversation info or navigate to conversation details
            Alert.alert(
              'Konuşma Bilgileri',
              `Konuştuğunuz kişi: ${otherUserName}\nDurum: ${otherUserOnline ? 'Çevrimiçi' : 'Çevrimdışı'}${onlineCount > 1 ? `\n${onlineCount} kişi aktif` : ''}`,
              [{ text: 'Tamam' }]
            );
          }}
        >
          <Ionicons name="information-circle-outline" size={24} color={colors.text} />
        </TouchableOpacity>
      </View>
    );
  };

  // Wait for user to be loaded before rendering chat
  if (authLoading || !user) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <StatusBar 
          barStyle={colors.background === '#111827' ? 'light-content' : 'dark-content'} 
          backgroundColor={colors.background} 
        />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
            Yükleniyor...
          </Text>
        </View>
      </View>
    );
  }

  if (error) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <StatusBar 
          barStyle={colors.background === '#111827' ? 'light-content' : 'dark-content'} 
          backgroundColor={colors.background} 
        />
        <View style={styles.errorContainer}>
          <Ionicons name="alert-circle-outline" size={64} color={colors.error} />
          <Text style={[styles.errorTitle, { color: colors.text }]}>
            Hata Oluştu
          </Text>
          <Text style={[styles.errorMessage, { color: colors.textSecondary }]}>
            {error}
          </Text>
          <TouchableOpacity
            style={[styles.retryButton, { backgroundColor: colors.primary }]}
            onPress={handleRetry}
            disabled={isRetrying}
          >
            {isRetrying ? (
              <ActivityIndicator size="small" color="white" />
            ) : (
              <Text style={styles.retryButtonText}>Tekrar Dene</Text>
            )}
          </TouchableOpacity>
        </View>
      </View>
    );
  }
  
  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar 
        barStyle={colors.background === '#111827' ? 'light-content' : 'dark-content'} 
        backgroundColor={colors.background} 
      />
      {renderHeader()}
      
      <KeyboardAvoidingView
        style={styles.chatContainer}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 20}
      >
        <View style={{ flex: 1 }}>
          {messages.length === 0 ? (
            <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
              <View style={styles.emptyContainer}>
                <View style={[styles.emptyIconContainer, { backgroundColor: colors.card }]}>
                  <Ionicons name="chatbubbles-outline" size={48} color={colors.textSecondary} />
                </View>
                <Text style={[styles.emptyTitle, { color: colors.text }]}>
                  Henüz mesaj yok
                </Text>
                <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                  İlk mesajınızı göndererek sohbeti başlatın
                </Text>
              </View>
            </TouchableWithoutFeedback>
          ) : (
            <>
              {/* Typing indicator */}
              {otherUserTyping && (
                <View style={[styles.typingIndicator, { alignSelf: 'flex-start' }]}>
                  <View style={[styles.typingBubble, { backgroundColor: colors.card, borderColor: colors.border }]}>
                    <View style={styles.typingDots}>
                      <Animated.View style={[styles.typingDot, { backgroundColor: colors.textSecondary }]} />
                      <Animated.View style={[styles.typingDot, { backgroundColor: colors.textSecondary }]} />
                      <Animated.View style={[styles.typingDot, { backgroundColor: colors.textSecondary }]} />
                    </View>
                  </View>
                </View>
              )}
              
              <FlatList
                ref={flatListRef}
                data={messages}
                renderItem={renderMessage}
                keyExtractor={(item, index) => `${item.id}-${index}`}
                contentContainerStyle={[styles.listContentContainer, { flexGrow: 1, justifyContent: 'flex-end' }]}
                showsVerticalScrollIndicator={false}
                onContentSizeChange={() => {
                  if (flatListRef.current && messages.length > 0) {
                    flatListRef.current.scrollToEnd({ animated: true });
                  }
                }}
              />
            </>
          )}
        </View>
        
        <View style={[
          styles.inputContainer, 
          { 
            backgroundColor: colors.card, 
            borderTopColor: colors.border,
            paddingBottom: Platform.OS === 'ios' ? 34 : 20, // Safe area for modern iPhones
          }
        ]}>
          <View style={[styles.inputWrapper, { backgroundColor: colors.background }]}>
            <TextInput
              style={[styles.input, { color: colors.text }]}
              value={newMessage}
              onChangeText={handleInputChange}
              placeholder="Mesajınızı yazın..."
              placeholderTextColor={colors.textSecondary}
              multiline
              maxLength={1000}
            />
            <TouchableOpacity 
              onPress={handleSend} 
              style={[
                styles.sendButton, 
                { 
                  backgroundColor: newMessage.trim() ? colors.primary : colors.border,
                  opacity: newMessage.trim() && !sending ? 1 : 0.6
                }
              ]} 
              disabled={sending || !newMessage.trim()}
            >
              {sending ? (
                <ActivityIndicator size="small" color="white" />
              ) : (
                <Ionicons name="send" size={20} color="white" />
              )}
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    paddingTop: Platform.OS === 'ios' ? Constants.statusBarHeight + 8 : 16,
    paddingBottom: 16,
  },
  backButton: {
    padding: 5,
  },
  headerUserInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginLeft: 12,
  },
  headerAvatarContainer: {
    position: 'relative',
    marginRight: 10,
  },
  headerAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  onlineIndicator: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 2,
    borderColor: 'white',
  },
  headerUserDetails: {
    flex: 1,
  },
  headerUserName: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  headerUserStatusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerUserStatus: {
    fontSize: 12,
  },
  onlineCount: {
    fontSize: 12,
    marginLeft: 4,
  },
  headerActionButton: {
    padding: 5,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    marginTop: 16,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 20,
  },
  errorMessage: {
    fontSize: 14,
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 16,
    paddingHorizontal: 32,
  },
  retryButton: {
    padding: 12,
    borderRadius: 8,
    marginTop: 20,
  },
  retryButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: 'white',
  },
  chatContainer: {
    flex: 1,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyIconContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 20,
  },
  emptyText: {
    textAlign: 'center',
    marginTop: 10,
  },
  messageContainer: {
    marginVertical: 4,
    maxWidth: '80%',
  },
  currentUserMessage: {
    alignSelf: 'flex-end',
  },
  otherUserMessage: {
    alignSelf: 'flex-start',
  },
  messageAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    marginRight: 10,
  },
  messageBubble: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 16,
    borderWidth: 1,
  },
  messageText: {
    fontSize: 16,
  },
  messageFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginTop: 2,
  },
  messageTime: {
    fontSize: 10,
    marginRight: 4,
  },
  messageStatus: {
    marginLeft: 2,
  },
  inputContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    borderRadius: 24,
    paddingHorizontal: 4,
    paddingVertical: 4,
    borderWidth: 1,
  },
  input: {
    flex: 1,
    minHeight: 40,
    maxHeight: 100,
    paddingHorizontal: 16,
    paddingVertical: 8,
    fontSize: 16,
    marginRight: 8,
    textAlignVertical: 'center',
  },
  sendButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 4,
  },
  listContentContainer: {
    padding: 16,
  },
  typingIndicator: {
    marginVertical: 4,
    maxWidth: '80%',
  },
  typingBubble: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 16,
    borderWidth: 1,
  },
  typingDots: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  typingDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginHorizontal: 1,
    opacity: 0.7,
  },
}); 