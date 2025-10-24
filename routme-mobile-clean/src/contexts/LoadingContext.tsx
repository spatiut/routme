import React, {
    createContext,
    useContext,
    useState,
    useCallback,
    useMemo,
    ReactNode,
  } from 'react';
  import { ActivityIndicator, View, StyleSheet, Modal, Text } from 'react-native';
  
  interface LoadingContextType {
    isLoading: boolean;
    showLoading: (message?: string) => void;
    hideLoading: () => void;
    loadingMessage: string | null;
  }
  
  const LoadingContext = createContext<LoadingContextType | undefined>(undefined);
  
  export const LoadingProvider = ({ children }: { children: ReactNode }) => {
    const [isLoading, setIsLoading] = useState(false);
    const [loadingMessage, setLoadingMessage] = useState<string | null>(null);
  
    const showLoading = useCallback((message?: string) => {
      setIsLoading(true);
      setLoadingMessage(message || null);
    }, []);
  
    const hideLoading = useCallback(() => {
      setIsLoading(false);
      setLoadingMessage(null);
    }, []);
  
    const value = useMemo(
      () => ({ isLoading, showLoading, hideLoading, loadingMessage }),
      [isLoading, loadingMessage, showLoading, hideLoading]
    );
  
    return (
      <LoadingContext.Provider value={value}>
        {children}
        <Modal
          transparent
          visible={isLoading}
          animationType="fade"
          statusBarTranslucent
          pointerEvents="none" // 👈 Tıklamayı geçirir
        >
          <View style={styles.modalContainer}>
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color="#7C3AED" />
              {!!loadingMessage && (
                <Text style={styles.messageText}>{loadingMessage}</Text>
              )}
            </View>
          </View>
        </Modal>
      </LoadingContext.Provider>
    );
  };
  
  export const useLoading = (): LoadingContextType => {
    const context = useContext(LoadingContext);
    if (!context) {
      throw new Error('useLoading must be used within a LoadingProvider');
    }
    return context;
  };
  
  const styles = StyleSheet.create({
    modalContainer: {
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.5)',
      justifyContent: 'center',
      alignItems: 'center',
    },
    loadingContainer: {
      backgroundColor: 'white',
      padding: 24,
      borderRadius: 12,
      alignItems: 'center',
      maxWidth: '80%',
    },
    messageText: {
      marginTop: 12,
      fontSize: 16,
      color: '#333',
      textAlign: 'center',
    },
  });
