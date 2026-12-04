import React, { useState, useEffect } from 'react';
import { Modal, View, Text, TouchableOpacity, Animated, Easing, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export type AlertButton = {
  text?: string;
  onPress?: () => void;
  style?: 'default' | 'cancel' | 'destructive';
};

export type AlertOptions = {
  title: string;
  message?: string;
  buttons?: AlertButton[];
};

let alertListener: ((options: AlertOptions) => void) | null = null;

export const PremiumAlert = {
  alert: (title: string, message?: string, buttons?: AlertButton[]) => {
    if (alertListener) {
      alertListener({ title, message, buttons });
    } else {
      import('react-native').then(({ Alert }) => Alert.alert(title, message, buttons));
    }
  },
};

export const PremiumAlertProvider = ({ children }: { children: React.ReactNode }) => {
  const [visible, setVisible] = useState(false);
  const [config, setConfig] = useState<AlertOptions | null>(null);
  const [fadeAnim] = useState(new Animated.Value(0));
  const [scaleAnim] = useState(new Animated.Value(0.9));

  useEffect(() => {
    alertListener = (options) => {
      setConfig(options);
      setVisible(true);
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
          easing: Easing.out(Easing.ease),
        }),
        Animated.spring(scaleAnim, {
          toValue: 1,
          friction: 8,
          tension: 40,
          useNativeDriver: true,
        }),
      ]).start();
    };

    return () => {
      alertListener = null;
    };
  }, [fadeAnim, scaleAnim]);

  const closeAlert = (onPress?: () => void) => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 150,
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 0.9,
        duration: 150,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setVisible(false);
      setConfig(null);
      if (onPress) onPress();
    });
  };

  const getIconName = (title: string) => {
    const lowerTitle = title.toLowerCase();
    if (lowerTitle.includes('error') || lowerTitle.includes('gagal') || lowerTitle.includes('ditolak') || lowerTitle.includes('konflik')) {
      return { name: 'close-circle', color: '#EF4444', bg: '#FEF2F2' };
    }
    if (lowerTitle.includes('sukses') || lowerTitle.includes('berhasil')) {
      return { name: 'checkmark-circle', color: '#10B981', bg: '#ECFDF5' };
    }
    if (lowerTitle.includes('keluar') || lowerTitle.includes('hapus') || lowerTitle.includes('perhatian')) {
      return { name: 'warning', color: '#F59E0B', bg: '#FFFBEB' };
    }
    return { name: 'information-circle', color: '#3B82F6', bg: '#EFF6FF' };
  };

  const defaultButtons: AlertButton[] = [{ text: 'OK', style: 'default' }];
  const buttonsToRender = config?.buttons && config.buttons.length > 0 ? config.buttons : defaultButtons;

  return (
    <>
      {children}
      {visible && config && (
        <Modal transparent visible={visible} animationType="none" statusBarTranslucent>
          <Animated.View style={[styles.overlay, { opacity: fadeAnim }]}>
            <View style={styles.backdrop} />

            <Animated.View style={[styles.card, { transform: [{ scale: scaleAnim }] }]}>
              <View style={styles.headerContainer}>
                <View style={[styles.iconBadge, { backgroundColor: getIconName(config.title).bg }]}>
                  <Ionicons
                    name={getIconName(config.title).name as any}
                    size={36}
                    color={getIconName(config.title).color}
                  />
                </View>
                <Text style={styles.titleText}>{config.title}</Text>
                {config.message && <Text style={styles.messageText}>{config.message}</Text>}
              </View>

              <View
                style={[
                  styles.buttonRow,
                  { flexDirection: buttonsToRender.length > 2 ? 'column' : 'row' },
                ]}
              >
                {buttonsToRender.map((btn, idx) => {
                  const isCancel = btn.style === 'cancel';
                  const isDestructive = btn.style === 'destructive';

                  return (
                    <TouchableOpacity
                      key={idx}
                      onPress={() => closeAlert(btn.onPress)}
                      style={[
                        styles.button,
                        isCancel
                          ? styles.buttonCancel
                          : isDestructive
                          ? styles.buttonDestructive
                          : styles.buttonPrimary,
                      ]}
                    >
                      <Text
                        style={[
                          styles.buttonText,
                          isCancel
                            ? styles.buttonTextCancel
                            : isDestructive
                            ? styles.buttonTextDestructive
                            : styles.buttonTextPrimary,
                        ]}
                      >
                        {btn.text || 'OK'}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </Animated.View>
          </Animated.View>
        </Modal>
      )}
    </>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(2, 6, 23, 0.72)',
  },
  card: {
    backgroundColor: '#FFFFFF',
    width: '100%',
    maxWidth: 380,
    borderRadius: 24,
    padding: 24,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.25,
    shadowRadius: 24,
    elevation: 12,
  },
  headerContainer: {
    alignItems: 'center',
    marginBottom: 16,
  },
  iconBadge: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  titleText: {
    fontSize: 19,
    fontWeight: '700',
    color: '#0F172A',
    textAlign: 'center',
    marginBottom: 8,
  },
  messageText: {
    fontSize: 14,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 20,
  },
  buttonRow: {
    gap: 10,
    marginTop: 12,
  },
  button: {
    flex: 1,
    borderRadius: 14,
    paddingVertical: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonPrimary: {
    backgroundColor: '#0F172A',
  },
  buttonCancel: {
    backgroundColor: '#F1F5F9',
  },
  buttonDestructive: {
    backgroundColor: '#FEF2F2',
  },
  buttonText: {
    fontSize: 15,
    fontWeight: '600',
  },
  buttonTextPrimary: {
    color: '#FFFFFF',
  },
  buttonTextCancel: {
    color: '#334155',
  },
  buttonTextDestructive: {
    color: '#DC2626',
  },
});
