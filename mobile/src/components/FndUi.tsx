import React, { useEffect, useRef } from 'react';
import {
  ActivityIndicator,
  Animated,
  Modal,
  Text,
  TouchableOpacity,
  View,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type IconName = keyof typeof Ionicons.glyphMap;

type HeaderProps = {
  title: string;
  subtitle?: string;
  dark?: boolean;
  onBack?: () => void;
  rightIcon?: IconName;
  onRightPress?: () => void;
};

export function FndHeader({ title, subtitle, dark = false, onBack, rightIcon, onRightPress }: HeaderProps) {
  const insets = useSafeAreaInsets();
  const iconColor = dark ? '#FFFFFF' : '#0F172A';

  return (
    <View
      style={[
        styles.headerContainer,
        {
          paddingTop: insets.top + 10,
          backgroundColor: dark ? '#0F172A' : '#FFFFFF',
          borderBottomColor: dark ? 'rgba(255,255,255,0.08)' : '#F1F5F9',
        },
      ]}
    >
      <View style={styles.headerRow}>
        <TouchableOpacity
          onPress={onBack}
          disabled={!onBack}
          style={[
            styles.headerIconBtn,
            onBack && { backgroundColor: dark ? 'rgba(255,255,255,0.1)' : '#F8FAFC' },
          ]}
        >
          {onBack ? <Ionicons name="chevron-back" size={22} color={iconColor} /> : null}
        </TouchableOpacity>

        <View style={{ alignItems: 'center', flex: 1 }}>
          <Text style={[styles.headerTitle, { color: dark ? '#FFFFFF' : '#0F172A' }]} numberOfLines={1}>
            {title}
          </Text>
          {subtitle ? (
            <Text style={{ fontSize: 11, color: dark ? '#94A3B8' : '#64748B', marginTop: 1 }}>{subtitle}</Text>
          ) : null}
        </View>

        <TouchableOpacity
          onPress={onRightPress}
          disabled={!rightIcon}
          style={[
            styles.headerIconBtn,
            rightIcon && { backgroundColor: dark ? 'rgba(255,255,255,0.1)' : '#F8FAFC' },
          ]}
        >
          {rightIcon ? <Ionicons name={rightIcon} size={20} color={iconColor} /> : null}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const BADGE_BG_MAP: Record<string, string> = {
  'bg-slate-100': '#F1F5F9',
  'bg-blue-100': '#DBEAFE',
  'bg-blue-50': '#EFF6FF',
  'bg-blue-500': '#3B82F6',
  'bg-emerald-100': '#D1FAE5',
  'bg-emerald-50': '#ECFDF5',
  'bg-emerald-500': '#10B981',
  'bg-orange-100': '#FFEDD5',
  'bg-orange-50': '#FFF7ED',
  'bg-red-100': '#FEE2E2',
  'bg-red-50': '#FEF2F2',
};

const BADGE_TEXT_MAP: Record<string, string> = {
  'text-slate-600': '#475569',
  'text-slate-500': '#64748B',
  'text-blue-700': '#1D4ED8',
  'text-blue-600': '#2563EB',
  'text-emerald-700': '#047857',
  'text-emerald-600': '#059669',
  'text-orange-700': '#C2410C',
  'text-orange-600': '#EA580C',
  'text-accent': '#F97316',
  'text-red-600': '#DC2626',
  'text-white': '#FFFFFF',
};

export function StatusBadge({ label, bg, text }: { label: string; bg: string; text: string }) {
  const bgKey = bg.split(' ')[0];
  const textKey = text.split(' ')[0];
  const backgroundColor = BADGE_BG_MAP[bgKey] || '#F1F5F9';
  const color = BADGE_TEXT_MAP[textKey] || '#0F172A';

  return (
    <View className={`${bg} rounded-lg px-2.5 py-1`} style={[styles.badge, { backgroundColor }]}>
      <Text className={`${text} text-[10px] font-bold`} style={[styles.badgeText, { color }]}>
        {label}
      </Text>
    </View>
  );
}

export function InfoRow({
  icon,
  title,
  subtitle,
  dense = false,
}: {
  icon: IconName;
  title: string;
  subtitle?: string;
  dense?: boolean;
}) {
  return (
    <View style={[styles.infoRow, { marginBottom: dense ? 6 : 12 }]}>
      <Ionicons name={icon} size={dense ? 14 : 18} color="#64748B" style={{ marginTop: dense ? 1 : 2 }} />
      <View style={{ marginLeft: 8, flex: 1 }}>
        <Text
          style={{
            fontSize: dense ? 12 : 13.5,
            fontWeight: '600',
            color: '#0F172A',
          }}
          numberOfLines={dense ? 1 : 2}
        >
          {title}
        </Text>
        {subtitle ? (
          <Text style={{ marginTop: 2, fontSize: 11.5, color: '#64748B' }} numberOfLines={2}>
            {subtitle}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

export function ProgressBar({ progress, color = '#F97316' }: { progress: number; color?: string }) {
  const safeProgress = Math.max(0, Math.min(100, Number(progress || 0)));
  return (
    <View style={styles.progressTrack}>
      <View style={[styles.progressFill, { width: `${safeProgress}%`, backgroundColor: color }]} />
    </View>
  );
}

export function EmptyState({
  icon,
  title,
  description,
}: {
  icon: IconName;
  title: string;
  description?: string;
}) {
  return (
    <View style={styles.emptyCard}>
      <View style={styles.emptyIconCircle}>
        <Ionicons name={icon} size={32} color="#F97316" />
      </View>
      <Text style={styles.emptyTitle}>{title}</Text>
      {description ? <Text style={styles.emptyDesc}>{description}</Text> : null}
    </View>
  );
}

export function LoadingState({ dark = false }: { dark?: boolean }) {
  return (
    <View
      style={{
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: dark ? '#0F172A' : '#FFFFFF',
      }}
    >
      <ActivityIndicator size="large" color={dark ? '#FFFFFF' : '#F97316'} />
    </View>
  );
}

// ─── Skeleton Loaders ────────────────────────────────────────────────────────────
export function Skeleton({ style, dark = false }: { style?: any; dark?: boolean }) {
  const fadeAnim = useRef(new Animated.Value(0.35)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(fadeAnim, { toValue: 0.9, duration: 800, useNativeDriver: true }),
        Animated.timing(fadeAnim, { toValue: 0.35, duration: 800, useNativeDriver: true }),
      ])
    ).start();
  }, []);

  return (
    <Animated.View
      style={[
        { backgroundColor: dark ? '#334155' : '#E2E8F0', opacity: fadeAnim },
        style,
      ]}
    />
  );
}

export function TugasCardSkeleton() {
  return (
    <View style={styles.skeletonCard}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Skeleton style={{ width: 44, height: 44, borderRadius: 14 }} />
          <View style={{ marginLeft: 12 }}>
            <Skeleton style={{ width: 130, height: 15, borderRadius: 7, marginBottom: 6 }} />
            <Skeleton style={{ width: 85, height: 11, borderRadius: 5 }} />
          </View>
        </View>
        <Skeleton style={{ width: 64, height: 24, borderRadius: 8 }} />
      </View>
      <View style={{ height: 1, backgroundColor: '#F1F5F9', marginVertical: 10 }} />
      <Skeleton style={{ width: 140, height: 12, borderRadius: 6, marginBottom: 8 }} />
      <Skeleton style={{ width: 180, height: 12, borderRadius: 6, marginBottom: 14 }} />
      <Skeleton style={{ width: '100%', height: 6, borderRadius: 3, marginBottom: 12 }} />
      <Skeleton style={{ width: '100%', height: 42, borderRadius: 12 }} />
    </View>
  );
}

export function DetailHeroSkeleton() {
  return (
    <View style={{ flex: 1, backgroundColor: '#0F172A' }}>
      <Skeleton dark style={{ height: 240, width: '100%' }} />
      <View
        style={{
          marginTop: -16,
          flex: 1,
          borderTopLeftRadius: 24,
          borderTopRightRadius: 24,
          backgroundColor: '#FFFFFF',
          paddingHorizontal: 20,
          paddingTop: 24,
        }}
      >
        <Skeleton style={{ width: 200, height: 26, borderRadius: 8, marginBottom: 20 }} />
        <Skeleton style={{ width: 160, height: 15, borderRadius: 6, marginBottom: 8 }} />
        <Skeleton style={{ width: 240, height: 14, borderRadius: 6, marginBottom: 20 }} />
        <View style={{ flexDirection: 'row', gap: 10, marginBottom: 24 }}>
          <Skeleton style={{ flex: 1, height: 46, borderRadius: 14 }} />
          <Skeleton style={{ flex: 1, height: 46, borderRadius: 14 }} />
        </View>
        <Skeleton style={{ width: '100%', height: 120, borderRadius: 16 }} />
      </View>
    </View>
  );
}

// ─── Premium Bottom Sheet Modal ────────────────────────────────────────────────
type PremiumModalProps = {
  visible: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  maxHeight?: string;
};

export function PremiumModal({ visible, onClose, title, children, maxHeight = '80%' }: PremiumModalProps) {
  const slideAnim = useRef(new Animated.Value(300)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.timing(fadeAnim, { toValue: 1, duration: 220, useNativeDriver: true }),
        Animated.spring(slideAnim, { toValue: 0, damping: 20, stiffness: 200, useNativeDriver: true }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(fadeAnim, { toValue: 0, duration: 180, useNativeDriver: true }),
        Animated.timing(slideAnim, { toValue: 300, duration: 180, useNativeDriver: true }),
      ]).start();
    }
  }, [visible]);

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <Animated.View
          style={{
            flex: 1,
            justifyContent: 'flex-end',
            backgroundColor: 'rgba(15,23,42,0.65)',
            opacity: fadeAnim,
          }}
        >
          <TouchableOpacity style={{ flex: 1 }} activeOpacity={1} onPress={onClose} />
          <Animated.View
            style={{
              backgroundColor: '#FFFFFF',
              borderTopLeftRadius: 28,
              borderTopRightRadius: 28,
              maxHeight: maxHeight as any,
              paddingBottom: 24,
              transform: [{ translateY: slideAnim }],
              shadowColor: '#000',
              shadowOffset: { width: 0, height: -8 },
              shadowOpacity: 0.15,
              shadowRadius: 20,
              elevation: 16,
            }}
          >
            <View style={{ alignItems: 'center', paddingTop: 12, paddingBottom: 4 }}>
              <View style={{ width: 42, height: 4, borderRadius: 2, backgroundColor: '#CBD5E1' }} />
            </View>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{title}</Text>
              <TouchableOpacity onPress={onClose} style={styles.modalCloseBtn}>
                <Ionicons name="close" size={18} color="#64748B" />
              </TouchableOpacity>
            </View>
            {children}
          </Animated.View>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

// ─── Premium Confirm Dialog ────────────────────────────────────────────────────
type ConfirmDialogProps = {
  visible: boolean;
  onClose: () => void;
  onConfirm: () => void;
  loading?: boolean;
  icon?: IconName;
  iconBg?: string;
  iconColor?: string;
  title: string;
  description: string;
  confirmLabel?: string;
  confirmBg?: string;
  cancelLabel?: string;
};

export function ConfirmDialog({
  visible,
  onClose,
  onConfirm,
  loading = false,
  icon = 'warning',
  iconBg = '#FEF2F2',
  iconColor = '#EF4444',
  title,
  description,
  confirmLabel = 'Konfirmasi',
  confirmBg = '#EF4444',
  cancelLabel = 'Kembali',
}: ConfirmDialogProps) {
  const scaleAnim = useRef(new Animated.Value(0.9)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.timing(fadeAnim, { toValue: 1, duration: 200, useNativeDriver: true }),
        Animated.spring(scaleAnim, { toValue: 1, damping: 16, stiffness: 240, useNativeDriver: true }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(fadeAnim, { toValue: 0, duration: 160, useNativeDriver: true }),
        Animated.timing(scaleAnim, { toValue: 0.9, duration: 160, useNativeDriver: true }),
      ]).start();
    }
  }, [visible]);

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={() => !loading && onClose()}>
      <Animated.View
        style={{
          flex: 1,
          justifyContent: 'center',
          alignItems: 'center',
          paddingHorizontal: 24,
          backgroundColor: 'rgba(15,23,42,0.68)',
          opacity: fadeAnim,
        }}
      >
        <Animated.View
          style={{
            width: '100%',
            maxWidth: 380,
            backgroundColor: '#FFFFFF',
            borderRadius: 26,
            padding: 24,
            alignItems: 'center',
            transform: [{ scale: scaleAnim }],
            shadowColor: '#0F172A',
            shadowOpacity: 0.2,
            shadowRadius: 24,
            shadowOffset: { width: 0, height: 10 },
            elevation: 18,
          }}
        >
          <View
            style={{
              width: 68,
              height: 68,
              borderRadius: 34,
              backgroundColor: iconBg,
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 16,
            }}
          >
            <Ionicons name={icon} size={32} color={iconColor} />
          </View>

          <Text style={{ fontSize: 18, fontWeight: '800', color: '#0F172A', textAlign: 'center', marginBottom: 8 }}>
            {title}
          </Text>
          <Text style={{ fontSize: 13.5, color: '#64748B', textAlign: 'center', marginBottom: 20, lineHeight: 20 }}>
            {description}
          </Text>

          <View style={{ flexDirection: 'row', width: '100%', gap: 10 }}>
            <TouchableOpacity
              style={{
                flex: 1,
                paddingVertical: 13,
                borderRadius: 14,
                backgroundColor: '#F1F5F9',
                alignItems: 'center',
                justifyContent: 'center',
              }}
              onPress={onClose}
              disabled={loading}
            >
              <Text style={{ fontSize: 14, fontWeight: '700', color: '#475569' }}>{cancelLabel}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={{
                flex: 1,
                paddingVertical: 13,
                borderRadius: 14,
                backgroundColor: confirmBg,
                alignItems: 'center',
                justifyContent: 'center',
                flexDirection: 'row',
              }}
              onPress={onConfirm}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={{ fontSize: 14, fontWeight: '700', color: '#FFFFFF' }}>{confirmLabel}</Text>
              )}
            </TouchableOpacity>
          </View>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  headerContainer: {
    paddingHorizontal: 20,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  headerRow: {
    height: 42,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerIconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  badge: {
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
    alignSelf: 'flex-start',
  },
  badgeText: {
    fontSize: 10.5,
    fontWeight: '800',
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  progressTrack: {
    height: 7,
    borderRadius: 4,
    backgroundColor: '#F1F5F9',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  emptyCard: {
    alignItems: 'center',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
    paddingVertical: 32,
    paddingHorizontal: 24,
  },
  emptyIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#FFF7ED',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
    textAlign: 'center',
  },
  emptyDesc: {
    marginTop: 6,
    fontSize: 12.5,
    lineHeight: 19,
    color: '#64748B',
    textAlign: 'center',
  },
  skeletonCard: {
    marginBottom: 16,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    backgroundColor: '#FFFFFF',
    padding: 16,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0F172A',
  },
  modalCloseBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
