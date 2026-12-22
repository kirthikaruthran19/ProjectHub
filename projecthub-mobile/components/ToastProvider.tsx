import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';

import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Platform,
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';

type ToastType = 'success' | 'error' | 'warning' | 'info';

interface ToastData {
  id: number;
  type: ToastType;
  message: string;
}

interface ToastContextType {
  showToast: (
    message: string,
    type?: ToastType,
    duration?: number
  ) => void;
  hideToast: () => void;
}

const ToastContext = createContext<ToastContextType | undefined>(
  undefined
);

const COLORS = {
  success: '#15966B',
  error: '#DC4655',
  warning: '#D99125',
  info: '#3157D5',
};

export function ToastProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [toast, setToast] = useState<ToastData | null>(null);

  const translateY = useRef(new Animated.Value(-100)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toastId = useRef(0);

  const hideToast = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 0,
        duration: 200,
        useNativeDriver: Platform.OS !== 'web',
      }),
      Animated.timing(translateY, {
        toValue: -100,
        duration: 200,
        useNativeDriver: Platform.OS !== 'web',
      }),
    ]).start(() => {
      setToast(null);
    });
  }, [opacity, translateY]);

  const showToast = useCallback(
    (
      message: string,
      type: ToastType = 'success',
      duration = 3500
    ) => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }

      const id = ++toastId.current;

      setToast({ id, type, message });

      translateY.setValue(-100);
      opacity.setValue(0);

      requestAnimationFrame(() => {
        Animated.parallel([
          Animated.spring(translateY, {
            toValue: 0,
            useNativeDriver: Platform.OS !== 'web',
            tension: 65,
            friction: 9,
          }),
          Animated.timing(opacity, {
            toValue: 1,
            duration: 250,
            useNativeDriver: Platform.OS !== 'web',
          }),
        ]).start();
      });

      timerRef.current = setTimeout(() => {
        if (toastId.current === id) {
          hideToast();
        }
      }, duration);
    },
    [hideToast, opacity, translateY]
  );

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  const getIcon = () => {
    switch (toast?.type) {
      case 'success':
        return 'checkmark-circle';
      case 'error':
        return 'close-circle';
      case 'warning':
        return 'alert-circle';
      default:
        return 'information-circle';
    }
  };

  return (
    <ToastContext.Provider value={{ showToast, hideToast }}>
      {children}

      {toast && (
        <View
          pointerEvents="box-none"
          style={styles.toastContainer}
        >
          <Animated.View
            style={[
              styles.toast,
              {
                backgroundColor: COLORS[toast.type],
                opacity,
                transform: [{ translateY }],
              },
            ]}
          >
            <Ionicons
              name={getIcon()}
              size={25}
              color="#FFFFFF"
            />

            <View style={styles.messageContainer}>
              <Text style={styles.title}>
                {{
                  success: 'Success',
                  error: 'Something went wrong',
                  warning: 'Attention',
                  info: 'Information',
                }[toast.type]}
              </Text>

              <Text style={styles.message}>
                {toast.message}
              </Text>
            </View>

            <TouchableOpacity
              onPress={hideToast}
              style={styles.closeButton}
            >
              <Ionicons
                name="close"
                size={20}
                color="#FFFFFF"
              />
            </TouchableOpacity>
          </Animated.View>
        </View>
      )}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);

  if (!context) {
    throw new Error(
      'useToast must be used inside ToastProvider.'
    );
  }

  return context;
}

const styles = StyleSheet.create({
  toastContainer: {
    position: 'absolute',
    top: Platform.OS === 'web' ? 20 : 55,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 99999,
    elevation: 999,
    paddingHorizontal: 15,
  },

  toast: {
    width: '100%',
    maxWidth: 460,
    minHeight: 75,
    borderRadius: 13,
    paddingHorizontal: 16,
    paddingVertical: 13,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 5,
    },
    shadowOpacity: 0.18,
    shadowRadius: 12,
    elevation: 10,
  },

  messageContainer: {
    flex: 1,
    minWidth: 0,
  },

  title: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '900',
    marginBottom: 3,
  },

  message: {
    color: '#FFFFFF',
    fontSize: 12,
    lineHeight: 18,
  },

  closeButton: {
    padding: 5,
  },
});