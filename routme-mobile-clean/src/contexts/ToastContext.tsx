import React, {
    createContext,
    useContext,
    useState,
    useCallback,
    useMemo,
    ReactNode,
    useEffect,
  } from 'react';
  import {
    Animated,
    StyleSheet,
    Text,
    View,
    Dimensions,
  } from 'react-native';
  
  type ToastType = 'success' | 'error' | 'info' | 'warning';
  
  interface Toast {
    id: string;
    message: string;
    type: ToastType;
    duration?: number;
  }
  
  interface ToastContextType {
    showToast: (message: string, type?: ToastType, duration?: number) => void;
    hideToast: (id: string) => void;
    hideAllToasts: () => void;
  }
  
  const ToastContext = createContext<ToastContextType | undefined>(undefined);
  
  const TOAST_DURATION = 3000;
  const TOAST_ANIMATION_DURATION = 300;
  
  export const ToastProvider = ({ children }: { children: ReactNode }) => {
    const [toasts, setToasts] = useState<Toast[]>([]);
    const [animations] = useState(new Map<string, Animated.Value>());
  
    const getToastColor = (type: ToastType): string => {
      switch (type) {
        case 'success':
          return '#22c55e';
        case 'error':
          return '#ef4444';
        case 'warning':
          return '#facc15';
        case 'info':
        default:
          return '#3b82f6';
      }
    };
  
    const showToast = useCallback(
      (message: string, type: ToastType = 'info', duration = TOAST_DURATION) => {
        const id = Date.now().toString();
        const animation = new Animated.Value(0);
        animations.set(id, animation);
        setToasts(prev => [...prev, { id, message, type, duration }]);
  
        Animated.timing(animation, {
          toValue: 1,
          duration: TOAST_ANIMATION_DURATION,
          useNativeDriver: true,
        }).start();
  
        if (duration > 0) {
          setTimeout(() => {
            hideToast(id);
          }, duration);
        }
      },
      [animations]
    );
  
    const hideToast = useCallback(
      (id: string) => {
        const animation = animations.get(id);
        if (animation) {
          Animated.timing(animation, {
            toValue: 0,
            duration: TOAST_ANIMATION_DURATION,
            useNativeDriver: true,
          }).start(() => {
            requestAnimationFrame(() => {
              setToasts(prev => prev.filter(t => t.id !== id));
              animations.delete(id);
            });
          });
        }
      },
      [animations]
    );
  
    const hideAllToasts = useCallback(() => {
      toasts.forEach(t => hideToast(t.id));
    }, [toasts, hideToast]);
  
    useEffect(() => {
      return () => {
        animations.forEach(a => a.stopAnimation());
        animations.clear();
      };
    }, []);
  
    const contextValue = useMemo(() => ({
      showToast,
      hideToast,
      hideAllToasts,
    }), [showToast, hideToast, hideAllToasts]);
  
    return (
      <ToastContext.Provider value={contextValue}>
        {children}
        <View style={styles.container} pointerEvents="box-none">
          {toasts.map(toast => {
            const animation = animations.get(toast.id);
            if (!animation) return null;
  
            return (
              <Animated.View
                key={toast.id}
                style={[
                  styles.toast,
                  {
                    backgroundColor: getToastColor(toast.type),
                    opacity: animation,
                    transform: [
                      {
                        translateY: animation.interpolate({
                          inputRange: [0, 1],
                          outputRange: [-100, 0],
                        }),
                      },
                    ],
                  },
                ]}
              >
                <Text style={styles.message}>{toast.message}</Text>
              </Animated.View>
            );
          })}
        </View>
      </ToastContext.Provider>
    );
  };
  
  export const useToast = (): ToastContextType => {
    const ctx = useContext(ToastContext);
    if (!ctx) throw new Error('useToast must be used within ToastProvider');
    return ctx;
  };
  
  const styles = StyleSheet.create({
    container: {
      position: 'absolute',
      top: 50,
      left: 20,
      right: 20,
      zIndex: 9999,
      alignItems: 'center',
    },
    toast: {
      padding: 14,
      borderRadius: 8,
      marginVertical: 5,
      width: Dimensions.get('window').width - 40,
      shadowColor: '#000',
      shadowOpacity: 0.25,
      shadowRadius: 3.84,
      elevation: 5,
    },
    message: {
      color: 'white',
      fontSize: 16,
      textAlign: 'center',
    },
  });
