import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Platform, StatusBar, ActivityIndicator, RefreshControl, Image, Modal, Dimensions, Animated, Alert } from 'react-native';
import { PanGestureHandler } from 'react-native-gesture-handler';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@contexts/ThemeContext';
import Constants from 'expo-constants';
import { chatService } from '@/lib/serviceInstances';
import { Conversation, MessageType, MessageStatus } from '@/services/api/types';
import { NotLoggedInView } from '@/components/ui/NotLoggedInView';
import { useAuth } from '@contexts/AuthContext';
import { AuthModal } from '@/components/modals/AuthModal';
import { useToast } from '@contexts/ToastContext';

// Default avatar as a data URI (50x50 gray circle with user icon)
const DEFAULT_AVATAR = "data:image/svg+xml,%3csvg width='50' height='50' xmlns='http://www.w3.org/2000/svg'%3e%3crect width='50' height='50' fill='%23e5e7eb'/%3e%3cpath d='M25 10a7.5 7.5 0 1 0 0 15 7.5 7.5 0 0 0 0-15zM11.25 37.75 13.75 0 1 1 27.5 0v2.5H11.25v-2.5z' fill='%23a1a1aa'/%3e%3c/svg%3e";

interface BookingWithoutConversation {
  id: string;
  vehicleTitle?: string;
  startDate: string;
  endDate: string;
  hasConversation: boolean;
  totalPrice?: string;
  status?: string;
  vehiclePlate?: string;
  hostFullName?: string;
  renterFullName?: string;
  hostProfilePhotoUrl?: string;
  renterProfilePhotoUrl?: string;
  hostId?: number;
  renterId?: number;
  vehicleId?: number;
  // Enhanced fields from new chat service
  onlineUsers?: string[];
  userCount?: number;
}

interface SectionData {
  type: 'conversations' | 'bookings';
  title: string;
  data: Conversation[] | BookingWithoutConversation[];
}

export default function InboxScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { isAuthenticated, user } = useAuth();
  const { showToast } = useToast();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [availableBookings, setAvailableBookings] = useState<BookingWithoutConversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isStartConversationModalVisible, setIsStartConversationModalVisible] = useState(false);
  const [authVisible, setAuthVisible] = useState(false);
  const [swipedConversation, setSwipedConversation] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    if (!isAuthenticated) {
      setLoading(false);
      return;
    }

    try {
      setError(null);
      setLoading(true);
      const [fetchedConversations, inboxContext] = await Promise.all([
        chatService.getUserConversations(),
        chatService.getInboxContext(),
      ]);
      
      // Map the API response to the expected Conversation format
      const mappedConversations: Conversation[] = fetchedConversations.map((conv: any) => {
        // Try to find matching booking info from inbox context to get profile photos
        const matchingBooking = inboxContext?.bookings?.find(b => b.id === conv.bookingId);
        
        // Determine if current user is host or renter
        const currentUserId = user?.id?.toString();
        const isHost = conv.hostId === currentUserId || String(conv.hostId) === currentUserId;
        const isRenter = conv.renterId === currentUserId || String(conv.renterId) === currentUserId;
        
        // Get the other user's info
        const otherUserInfo = isHost 
          ? {
              id: conv.renterId?.toString() || conv.renterName || 'unknown',
              fullName: conv.renterFullName || conv.renterName || 'Kiracı',
              profilePhotoUrl: matchingBooking?.renterProfilePhotoUrl || DEFAULT_AVATAR
            }
          : {
              id: conv.hostId?.toString() || conv.hostName || 'unknown',
              fullName: conv.hostFullName || conv.hostName || 'Ev Sahibi',
              profilePhotoUrl: matchingBooking?.hostProfilePhotoUrl || DEFAULT_AVATAR
            };
        
        return {
          id: conv.bookingId, // Use bookingId as the conversation id
          bookingId: conv.bookingId,
          lastMessage: conv.lastMessage ? {
            id: conv.lastMessage.id,
            content: conv.lastMessage.text,
            type: MessageType.TEXT,
            status: MessageStatus.SENT,
            senderId: conv.lastMessage.senderId,
            chatId: conv.bookingId,
            createdAt: conv.lastMessage.createdAt,
            updatedAt: conv.lastMessage.createdAt,
            chat: { id: conv.bookingId, participants: [], createdAt: '', updatedAt: '' },
            sender: { id: 0, email: '', firstName: '', lastName: '', phoneNumber: '', role: 'user', isVerified: true, isHost: false, isRenter: false, isIdentityVerified: false, isLicenceVerified: false }
          } : null,
          otherUser: otherUserInfo,
          unreadCount: 0, // API doesn't provide this yet
          onlineUsers: conv.onlineUsers || [],
          userCount: conv.userCount || 0,
          lastMessageAt: conv.lastMessageAt,
          // Store user IDs for online status checking
          hostId: conv.hostId,
          renterId: conv.renterId,
          // Add expired flag for UI indication
          isExpired: conv.isExpired || false,
        };
      });
      
      // Remove duplicates based on bookingId
      const uniqueConversations = mappedConversations.filter((conv, index, self) => 
        index === self.findIndex(c => c.bookingId === conv.bookingId)
      );
      
      setConversations(uniqueConversations);
      
      // Add null checks and default to empty array if bookings is undefined
      const bookings = inboxContext?.bookings || [];
      
      // Filter out bookings that already have conversations
      const availableBookingsData: BookingWithoutConversation[] = bookings
        .filter((booking: any) => {
          const hasConversation = uniqueConversations.some(conv => conv.bookingId === booking.id);
          return !hasConversation;
        })
        .map((booking: any) => ({
          id: booking.id,
          vehicleTitle: booking.vehicleTitle || 'Araç',
          startDate: booking.startDate,
          endDate: booking.endDate,
          hasConversation: false,
          totalPrice: booking.totalPrice,
          status: booking.status,
          vehiclePlate: booking.vehiclePlate,
          hostFullName: booking.hostFullName,
          renterFullName: booking.renterFullName,
          hostProfilePhotoUrl: booking.hostProfilePhotoUrl,
          renterProfilePhotoUrl: booking.renterProfilePhotoUrl,
          hostId: booking.hostId,
          renterId: booking.renterId,
          vehicleId: booking.vehicleId,
          onlineUsers: [],
          userCount: 0
        }));
        
      // Remove duplicates from available bookings as well
      const uniqueAvailableBookings = availableBookingsData.filter((booking, index, self) => 
        index === self.findIndex(b => b.id === booking.id)
      );
      
      setAvailableBookings(uniqueAvailableBookings);
    } catch (err) {
      setError('Mesajlar yüklenirken bir hata oluştu.');
      console.error('Fetch data error:', err);
      // Set empty arrays on error to prevent further issues
      setConversations([]);
      setAvailableBookings([]);
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, user]);

  useFocusEffect(
    useCallback(() => {
      fetchData();
    }, [fetchData])
  );

  const onRefresh = useCallback(async () => {
    if (!isAuthenticated) {
      return;
    }
    setRefreshing(true);
    await fetchData();
    setRefreshing(false);
  }, [fetchData, isAuthenticated]);

  const handleStartConversation = async (bookingId: string) => {
    try {
      // Auto-join the room when starting a conversation
      await chatService.joinRoom(bookingId);
      setIsStartConversationModalVisible(false);
      
      router.push(`/inbox/${bookingId}` as any);
    } catch (error) {
      // Still navigate even if room join fails
      setIsStartConversationModalVisible(false);
      
      router.push(`/inbox/${bookingId}` as any);
    }
  };

  // Add delete conversation function
  const deleteConversation = async (bookingId: string, reason?: string) => {
    try {
      // Call the API endpoint to delete conversation
      const response = await chatService.deleteConversation(bookingId, reason);
      if (response.success) {
        showToast(response.message || 'Konuşma başarıyla silindi', 'success');
        
        // Immediately remove the conversation from local state
        setConversations(prevConversations => 
          prevConversations.filter(conv => conv.bookingId !== bookingId)
        );
        
        // Also refresh the conversation list to ensure consistency
        await fetchData();
      }
    } catch (error: any) {
      const errorMessage = error.message || 'Konuşma silinirken hata oluştu';
      showToast(errorMessage, 'error');
    }
  };

  const handleDeleteConversation = (bookingId: string, otherUserName: string) => {
    Alert.alert(
      'Konuşmayı Sil',
      `${otherUserName} ile olan konuşmanızı silmek istediğinizden emin misiniz? Bu işlem geri alınamaz ve tüm mesajlar arşivlenecek.`,
      [
        {
          text: 'İptal',
          style: 'cancel',
          onPress: () => setSwipedConversation(null)
        },
        {
          text: 'Sil',
          style: 'destructive',
          onPress: () => {
            deleteConversation(bookingId, 'Kullanıcı tarafından silindi');
            setSwipedConversation(null);
          }
        }
      ]
    );
  };

  // Helper function to check if user is online
  const isUserOnline = (onlineUsers?: string[], userId?: string | number) => {
    if (!onlineUsers || !userId) return false;
    return onlineUsers.includes(String(userId));
  };

  // Helper function to get online user count
  const getOnlineUserCount = (userCount?: number) => {
    return userCount || 0;
  };
  
  const renderConversationItem = ({ item }: { item: Conversation }) => {
    // Check if the other user is online using the correct user ID
    const currentUserId = user?.id?.toString();
    const isHost = item.hostId === currentUserId || String(item.hostId) === currentUserId;
    const otherUserId = isHost ? String(item.renterId) : String(item.hostId);
    const otherUserOnline = isUserOnline(item.onlineUsers, otherUserId);
    const onlineCount = getOnlineUserCount(item.userCount);
    const otherUserName = item.otherUser?.fullName || 'Kullanıcı';
    const isExpired = (item as any).isExpired || false;

    const handleConversationPress = () => {
      router.push(`/inbox/${item.bookingId}` as any);
    };

    // Swipe animation value
    const swipeAnimation = new Animated.Value(0);

    const handleSwipeGesture = (event: any) => {
      const { translationX } = event.nativeEvent;
      
      if (translationX < -50) {
        // Swipe left - reveal delete button on the right
        Animated.spring(swipeAnimation, {
          toValue: -80, // Move left to reveal delete button on right
          useNativeDriver: false,
        }).start();
        setSwipedConversation(item.bookingId);
      } else if (translationX > 20) {
        // Swipe right - hide delete button
        Animated.spring(swipeAnimation, {
          toValue: 0,
          useNativeDriver: false,
        }).start();
        setSwipedConversation(null);
      }
    };

    return (
      <View style={styles.conversationWrapper}>
        {/* Delete button (behind the conversation item) */}
        {swipedConversation === item.bookingId && (
          <View style={styles.deleteButtonContainer}>
            <TouchableOpacity 
              onPress={() => handleDeleteConversation(item.bookingId, otherUserName)}
              style={styles.deleteButton}
            >
              <Ionicons name="trash-outline" size={24} color="white" />
            </TouchableOpacity>
          </View>
        )}

        {/* Main conversation item with swipe gesture */}
        <PanGestureHandler onGestureEvent={handleSwipeGesture}>
          <Animated.View
            style={[
              styles.conversationItem,
              { 
                backgroundColor: colors.card,
                transform: [{ translateX: swipeAnimation }],
                opacity: isExpired ? 0.7 : 1,
              }
            ]}
          >
            <TouchableOpacity 
              style={styles.conversationContent}
              onPress={handleConversationPress}
            >
              <View style={styles.avatarContainer}>
                <Image source={{ uri: item.otherUser?.profilePhotoUrl || DEFAULT_AVATAR }} style={styles.avatar} />
                {/* Online status indicator - only show for active bookings */}
                {!isExpired && otherUserOnline && (
                  <View style={[styles.onlineIndicator, { backgroundColor: colors.success }]} />
                )}
                {/* Expired indicator */}
                {isExpired && (
                  <View style={[styles.expiredIndicator, { backgroundColor: colors.textSecondary }]}>
                    <Ionicons name="time-outline" size={8} color="white" />
                  </View>
                )}
              </View>
              
              <View style={styles.conversationDetails}>
                <View style={styles.conversationHeader}>
                  <Text style={[styles.otherUserName, { color: colors.text }]} numberOfLines={1}>
                    {otherUserName}
                  </Text>
                  {item.lastMessage && (
                    <Text style={[styles.timestamp, { color: colors.textSecondary }]}>
                      {new Date(item.lastMessage.createdAt).toLocaleTimeString('tr-TR', { 
                        hour: '2-digit', 
                        minute: '2-digit' 
                      })}
                    </Text>
                  )}
                </View>
                
                <View style={styles.messageRow}>
                  <Text style={[styles.lastMessage, { color: colors.textSecondary }]} numberOfLines={1}>
                    {item.lastMessage?.content || 'Henüz mesaj yok'}
                  </Text>
                </View>
                
                <View style={styles.conversationFooter}>
                  <View style={styles.statusContainer}>
                    {isExpired && (
                      <Text style={[styles.expiredLabel, { color: colors.textSecondary }]}>
                        Süresi dolmuş
                      </Text>
                    )}
                    {/* Online status text - only show for active bookings */}
                    {!isExpired && otherUserOnline && (
                      <Text style={[styles.onlineText, { color: colors.success }]}>
                        Çevrimiçi
                      </Text>
                    )}
                    {/* Online user count - only show for active bookings */}
                    {!isExpired && onlineCount > 1 && (
                      <Text style={[styles.onlineCountText, { color: colors.textSecondary }]}>
                        • {onlineCount} kişi aktif
                      </Text>
                    )}
                  </View>
                  
                  {/* Unread count badge */}
                  {item.unreadCount > 0 && (
                    <View style={[styles.unreadBadge, { backgroundColor: colors.primary }]}>
                      <Text style={styles.unreadText}>{item.unreadCount}</Text>
                    </View>
                  )}
                </View>
              </View>
            </TouchableOpacity>
          </Animated.View>
        </PanGestureHandler>
      </View>
    );
  };

  const renderBookingItem = ({ item }: { item: BookingWithoutConversation }) => {
    // Determine if current user is host or renter based on the booking data
    const currentUserId = user?.id?.toString();
    const isCurrentUserHost = String(item.hostId) === currentUserId;
    const isCurrentUserRenter = String(item.renterId) === currentUserId;
    
    const otherUserInfo = isCurrentUserHost 
      ? {
          name: item.renterFullName || 'Kiracı',
          photoUrl: item.renterProfilePhotoUrl,
          role: 'Kiracı',
          userId: item.renterId?.toString() // Convert to string
        }
      : {
          name: item.hostFullName || 'Ev Sahibi',
          photoUrl: item.hostProfilePhotoUrl,
          role: 'Ev Sahibi',
          userId: item.hostId?.toString() // Convert to string
        };

    // Check if the other user is online
    const otherUserOnline = isUserOnline(item.onlineUsers, otherUserInfo.userId);
    const onlineCount = getOnlineUserCount(item.userCount);

    return (
      <TouchableOpacity 
        style={[styles.bookingItem, { backgroundColor: colors.card }]}
        onPress={() => handleStartConversation(item.id)}
      >
        <View style={styles.bookingHeader}>
          <View style={styles.userInfoContainer}>
            <View style={styles.userAvatarContainer}>
              <Image 
                source={{ 
                  uri: otherUserInfo.photoUrl || DEFAULT_AVATAR
                }} 
                style={styles.userAvatar}
              />
              {otherUserOnline && (
                <View style={[styles.onlineIndicator, { backgroundColor: colors.success }]} />
              )}
            </View>
            <View style={styles.userDetails}>
              <View style={styles.userInfoContainer}>
                <Text style={[styles.modalUserName, { color: colors.text }]} numberOfLines={1}>
                  {otherUserInfo.name}
                </Text>
                {otherUserOnline && (
                  <Text style={[styles.onlineText, { color: colors.success }]}>
                    Çevrimiçi
                  </Text>
                )}
              </View>
              <Text style={[styles.userRole, { color: colors.textSecondary }]}>
                {otherUserInfo.role}
              </Text>
            </View>
          </View>
          
          <View style={styles.bookingHeaderRight}>
            {onlineCount > 0 && (
              <View style={[styles.onlineCount, { backgroundColor: colors.success }]}>
                <Text style={styles.onlineCount}>{onlineCount}</Text>
              </View>
            )}
            <View style={[styles.bookingStatusBadge, { backgroundColor: colors.primary }]}>
              <Text style={styles.bookingStatusText}>
                {item.status === 'approved' ? 'Onaylandı' : 
                 item.status === 'pending' ? 'Bekliyor' : 
                 item.status === 'cancelled' ? 'İptal' : 'Aktif'}
              </Text>
            </View>
          </View>
        </View>
        
        <View style={styles.bookingDetails}>
          <View style={styles.bookingInfoRow}>
            <View style={styles.infoIconContainer}>
              <Ionicons name="car-outline" size={16} color={colors.textSecondary} />
            </View>
            <Text style={[styles.bookingInfoText, { color: colors.textSecondary }]} numberOfLines={1}>
              {item.vehiclePlate || 'Plaka bilgisi yok'}
            </Text>
          </View>
          
          <View style={styles.bookingInfoRow}>
            <View style={styles.infoIconContainer}>
              <Ionicons name="calendar-outline" size={16} color={colors.textSecondary} />
            </View>
            <Text style={[styles.bookingInfoText, { color: colors.textSecondary }]} numberOfLines={1}>
              {new Date(item.startDate).toLocaleDateString('tr-TR', { 
                day: 'numeric', 
                month: 'short'
              })} - {new Date(item.endDate).toLocaleDateString('tr-TR', { 
                day: 'numeric', 
                month: 'short'
              })}
            </Text>
          </View>
          
          {item.totalPrice && (
            <View style={styles.bookingInfoRow}>
              <View style={styles.infoIconContainer}>
                <Ionicons name="wallet-outline" size={16} color={colors.textSecondary} />
              </View>
              <Text style={[styles.bookingPrice, { color: colors.primary }]}>
                ₺{Number(item.totalPrice).toLocaleString('tr-TR')}
              </Text>
            </View>
          )}
        </View>
        
        <View style={styles.bookingAction}>
          <View style={[styles.startChatButton, { backgroundColor: colors.primary }]}>
            <Ionicons name="chatbubble-outline" size={18} color="white" />
            <Text style={styles.startChatText}>Sohbet Başlat</Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  const renderContent = () => {
    if (!isAuthenticated) {
      return (
        <NotLoggedInView
          onLoginPress={() => setAuthVisible(true)}
          title="Mesajlarınıza Erişin"
          message="Rezervasyonlarınızla ilgili mesajları görüntülemek ve araç sahipleriyle iletişim kurmak için giriş yapın."
          icon="chatbubbles"
        />
      );
    }

    if (loading) {
      return <ActivityIndicator style={styles.centered} size="large" color={colors.primary} />;
    }

    if (error) {
      return <Text style={[styles.errorText, { color: colors.textSecondary }]}>{error}</Text>;
    }

    if (conversations.length === 0) {
      return (
        <View style={styles.emptyContainer}>
          <Ionicons name="chatbubbles-outline" size={64} color={colors.textSecondary} />
          <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
            Henüz konuşma bulunmuyor.
          </Text>
          <TouchableOpacity
            style={[styles.startConversationButton, { backgroundColor: colors.primary }]}
            onPress={() => setIsStartConversationModalVisible(true)}
          >
            <Text style={styles.startConversationButtonText}>Konuşma Başlat</Text>
          </TouchableOpacity>
        </View>
      );
    }

    return (
      <FlatList
        data={conversations}
        renderItem={renderConversationItem}
        keyExtractor={(item, index) => `conversation-${item.bookingId || item.id || index}-${index}`}
        contentContainerStyle={styles.listContentContainer}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[colors.primary]}
            tintColor={colors.primary}
          />
        }
      />
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar 
        barStyle={colors.background === '#111827' ? 'light-content' : 'dark-content'} 
        backgroundColor={colors.background} 
      />
      <View style={[styles.header, { backgroundColor: colors.background }]}>
        <View style={styles.headerSpacer} />
        <Text style={[styles.headerTitle, { color: colors.text }]}>
          Mesajlar
        </Text>
        <TouchableOpacity 
          style={styles.addButton} 
          onPress={() => setIsStartConversationModalVisible(true)}
        >
          <Ionicons name="add" size={24} color={colors.primary} />
        </TouchableOpacity>
      </View>
      {renderContent()}

      {/* Start Conversation Modal */}
      <Modal
        visible={isStartConversationModalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setIsStartConversationModalVisible(false)}
      >
        <View style={[styles.modalContainer, { backgroundColor: colors.background }]}>
          <View style={[styles.modalHeader, { backgroundColor: colors.background, borderBottomColor: colors.border }]}>
            <TouchableOpacity 
              onPress={() => setIsStartConversationModalVisible(false)}
              style={styles.modalCloseButton}
            >
              <Ionicons name="close" size={24} color={colors.text} />
            </TouchableOpacity>
            <Text style={[styles.modalTitle, { color: colors.text }]}>
              Konuşma Başlat
            </Text>
            <View style={styles.modalHeaderSpacer} />
          </View>

          <View style={styles.modalContent}>
            {availableBookings.length === 0 ? (
              <View style={styles.emptyModalContainer}>
                <View style={[styles.emptyIconContainer, { backgroundColor: colors.card }]}>
                  <Ionicons name="car-outline" size={48} color={colors.textSecondary} />
                </View>
                <Text style={[styles.emptyModalTitle, { color: colors.text }]}>
                  Konuşma Bulunamadı
                </Text>
                <Text style={[styles.emptyModalText, { color: colors.textSecondary }]}>
                  Konuşma başlatılabilecek rezervasyon bulunmuyor.
                </Text>
              </View>
            ) : (
              <FlatList
                data={availableBookings}
                renderItem={renderBookingItem}
                keyExtractor={(item, index) => `booking-${item.id || index}-${index}`}
                contentContainerStyle={styles.modalListContent}
                showsVerticalScrollIndicator={false}
              />
            )}
          </View>
        </View>
      </Modal>
      <AuthModal
        visible={authVisible}
        onClose={() => setAuthVisible(false)}
        onSuccess={() => {
          setAuthVisible(false);
          fetchData();
        }}
      />
    </View>
  );
}

const { height: screenHeight } = Dimensions.get('window');

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    paddingTop: Platform.OS === 'ios' ? Constants.statusBarHeight + 8 : 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'transparent',
    position: 'relative',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    lineHeight: 32,
    textAlign: 'center',
  },
  headerSpacer: {
    position: 'absolute',
    width: 16,
    height: '100%',
  },
  addButton: {
    position: 'absolute',
    right: 16,
    top: 42,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 8,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorText: {
    textAlign: 'center',
    marginTop: 20,
    fontSize: 16,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  emptyText: {
    fontSize: 16,
    textAlign: 'center',
    marginTop: 16,
    marginBottom: 24,
  },
  startConversationButton: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
  },
  startConversationButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  listContentContainer: {
    paddingVertical: 8,
  },
  conversationItem: {
    backgroundColor: 'transparent', // Background handled by content
    borderRadius: 12,
    overflow: 'hidden', // Ensure content doesn't overflow when swiping
  },
  conversationWrapper: {
    position: 'relative',
    marginHorizontal: 16,
    marginBottom: 8,
  },
  deleteButtonContainer: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    right: 0,
    width: 80,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#dc2626',
    borderRadius: 12,
    zIndex: 1,
  },
  deleteButton: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  conversationContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  avatarContainer: {
    position: 'relative',
    marginRight: 12,
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
  },
  onlineIndicator: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: 'white',
  },
  conversationDetails: {
    flex: 1,
    justifyContent: 'center',
    minWidth: 0,
  },
  conversationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 4,
    width: '100%',
  },
  otherUserName: {
    fontSize: 16,
    fontWeight: 'bold',
    flex: 1,
    minWidth: 0,
  },
  timestamp: {
    fontSize: 12,
    minWidth: 45,
    textAlign: 'right',
    flexShrink: 0,
  },
  messageRow: {
    marginTop: 4,
    marginBottom: 4,
  },
  lastMessage: {
    fontSize: 14,
    flex: 1,
    minWidth: 0,
  },
  conversationFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
    width: '100%',
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  onlineText: {
    fontSize: 12,
    fontWeight: '500',
    marginLeft: 8,
    flexShrink: 0,
  },
  onlineCountText: {
    fontSize: 12,
    marginLeft: 8,
    flexShrink: 0,
  },
  badgeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  unreadBadge: {
    width: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    flexShrink: 0,
  },
  unreadText: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
  },
  onlineCount: {
    fontSize: 12,
    marginLeft: 8,
    flexShrink: 0,
  },
  modalContainer: {
    flex: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
    paddingTop: 16,
  },
  modalCloseButton: {
    padding: 8,
    marginRight: 8,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '600',
    flex: 1,
    textAlign: 'center',
  },
  modalHeaderSpacer: {
    width: 40,
  },
  modalContent: {
    flex: 1,
    paddingTop: 8,
  },
  emptyModalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  emptyIconContainer: {
    width: 96,
    height: 96,
    borderRadius: 48,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  emptyModalTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 8,
    textAlign: 'center',
  },
  emptyModalText: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  modalListContent: {
    padding: 16,
    paddingBottom: 32,
  },
  bookingItem: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  bookingHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  userInfoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  userAvatarContainer: {
    position: 'relative',
    marginRight: 8,
  },
  userAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  userDetails: {
    flexDirection: 'column',
    flex: 1,
  },
  modalUserName: {
    fontSize: 16,
    fontWeight: 'bold',
    marginRight: 8,
  },
  userRole: {
    fontSize: 12,
  },
  bookingHeaderRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  bookingStatusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  bookingStatusText: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
  },
  bookingDetails: {
    flex: 1,
  },
  bookingInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  infoIconContainer: {
    width: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  bookingInfoText: {
    fontSize: 14,
    marginLeft: 8,
  },
  bookingAction: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 16,
  },
  startChatButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
  },
  startChatText: {
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 8,
    color: 'white',
  },
  bookingPrice: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  expiredIndicator: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: 16,
    height: 16,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'red', // Or any other color for expired
    borderWidth: 2,
    borderColor: 'white',
  },
  expiredLabel: {
    fontSize: 10,
    fontWeight: 'bold',
    backgroundColor: '#dc2626',
    color: 'white',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    marginLeft: 8,
    flexShrink: 0, // Don't shrink label
  },
});