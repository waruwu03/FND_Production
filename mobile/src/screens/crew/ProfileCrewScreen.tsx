import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  Modal,
  StyleSheet,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { logout } from '../../store/slices/authSlice';
import { RootState } from '../../store';
import { api, getAssetUrl } from '../../services/api';
import { initials } from '../../utils/fnd';
import { ConfirmDialog } from '../../components/FndUi';

const MENU_ITEMS = [
  { label: 'Data Pribadi', desc: 'Identitas kru & kontak darurat', icon: 'person-outline', screen: 'DataPribadi' },
  { label: 'Keahlian Teknis', desc: 'Sound System, Mixing, Audio & Lighting', icon: 'construct-outline', screen: 'Keahlian' },
  { label: 'Riwayat Tugas', desc: 'Daftar penugasan event yang telah selesai', icon: 'time-outline', screen: 'RiwayatTugas' },
  { label: 'Rekening Pembayaran', desc: 'Informasi rekening pencairan honor kru', icon: 'card-outline', screen: 'Rekening' },
  { label: 'Pengaturan Akun', desc: 'Preferensi notifikasi & kata sandi', icon: 'settings-outline', screen: 'PengaturanAkun' },
];

export const ProfileCrewScreen = ({ navigation }: any) => {
  const dispatch = useDispatch();
  const user = useSelector((state: RootState) => state.auth.user);
  const insets = useSafeAreaInsets();
  const avatarUrl = getAssetUrl(user?.avatar_url);
  const [tasks, setTasks] = useState<any[]>([]);
  const [isAvatarModalVisible, setIsAvatarModalVisible] = useState(false);
  const [logoutVisible, setLogoutVisible] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  useEffect(() => {
    api
      .get('/events/assigned')
      .then((response) => {
        if (response.data?.success) setTasks(response.data.data || []);
      })
      .catch(() => null);
  }, []);

  const completedCount = useMemo(
    () => tasks.filter((task) => String(task.status).toLowerCase() === 'selesai').length,
    [tasks]
  );

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      const refreshToken = await AsyncStorage.getItem('refreshToken');
      await api.post('/auth/logout', { refreshToken }).catch(() => null);
    } finally {
      dispatch(logout());
    }
  };

  return (
    <View style={styles.root}>
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <View style={styles.headerRow}>
          <TouchableOpacity
            style={styles.iconBtn}
            onPress={() => navigation.getParent()?.navigate('Beranda')}
          >
            <Ionicons name="chevron-back" size={22} color="#FFFFFF" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Profil Kru</Text>
          <TouchableOpacity
            style={styles.iconBtn}
            onPress={() => navigation.navigate('PengaturanAkun')}
          >
            <Ionicons name="settings-outline" size={20} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 40, paddingTop: 44 }}
      >
        <View style={styles.avatarOverlap}>
          <TouchableOpacity onPress={() => setIsAvatarModalVisible(true)} activeOpacity={0.85}>
            <View style={styles.avatarRing}>
              {avatarUrl ? (
                <Image key={avatarUrl} source={{ uri: avatarUrl }} style={styles.avatarImg} />
              ) : (
                <Text style={styles.avatarInitials}>{initials(user?.name)}</Text>
              )}
            </View>
          </TouchableOpacity>
        </View>

        <View style={styles.profileCard}>
          <Text style={styles.userName}>{user?.name || 'Andi Setiawan'}</Text>
          <View style={styles.roleRow}>
            <Ionicons name="mic-outline" size={14} color="#F97316" />
            <Text style={styles.roleText}>Senior Sound & Lighting Engineer</Text>
          </View>

          <View style={styles.divider} />

          <Text style={styles.sectionEyebrow}>PERFORMANCE ANALYTICS</Text>
          <View style={styles.statsRow}>
            {[
              { value: '3 Tahun', label: 'Pengalaman', emoji: '🏆' },
              { value: '4.8', label: 'Rating', emoji: '⭐' },
              { value: `${completedCount} Event`, label: 'Tugas Selesai', emoji: '✅' },
            ].map((item) => (
              <View key={item.label} style={styles.statBox}>
                <Text style={{ fontSize: 14, marginBottom: 4 }}>{item.emoji}</Text>
                <Text style={styles.statValue}>{item.value}</Text>
                <Text style={styles.statLabel}>{item.label}</Text>
              </View>
            ))}
          </View>

          <Text style={[styles.sectionEyebrow, { marginTop: 16 }]}>SPESIALISASI TEKNIS</Text>
          <View style={styles.skillsWrap}>
            {['🎛️ Sound Tech', '🎚️ Digital Mixing', '💡 Moving Beam DMX', '📡 Live Rigging'].map((tag) => (
              <View key={tag} style={styles.skillPill}>
                <Text style={styles.skillText}>{tag}</Text>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.menuCard}>
          {MENU_ITEMS.map((item, index) => (
            <TouchableOpacity
              key={item.label}
              onPress={() => item.screen && navigation.navigate(item.screen)}
              style={[
                styles.menuItem,
                index < MENU_ITEMS.length - 1 && styles.menuItemBorder,
              ]}
            >
              <View style={styles.menuIconBox}>
                <Ionicons name={item.icon as any} size={18} color="#0F172A" />
              </View>
              <View style={{ marginLeft: 12, flex: 1 }}>
                <Text style={styles.menuLabel}>{item.label}</Text>
                {item.desc ? <Text style={styles.menuDesc}>{item.desc}</Text> : null}
              </View>
              <Ionicons name="chevron-forward" size={16} color="#94A3B8" />
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity style={styles.logoutBtn} onPress={() => setLogoutVisible(true)}>
          <Ionicons name="log-out-outline" size={20} color="#EF4444" />
          <Text style={styles.logoutText}>Keluar dari Akun Kru</Text>
        </TouchableOpacity>
      </ScrollView>

      <ConfirmDialog
        visible={logoutVisible}
        onClose={() => !isLoggingOut && setLogoutVisible(false)}
        onConfirm={handleLogout}
        loading={isLoggingOut}
        icon="log-out-outline"
        iconBg="#FEF2F2"
        iconColor="#EF4444"
        title="Keluar dari Akun Kru?"
        description="Apakah Anda yakin ingin keluar dari sesi kru operasional ini?"
        confirmLabel="Ya, Keluar"
        confirmBg="#EF4444"
        cancelLabel="Batal"
      />

      <Modal
        visible={isAvatarModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setIsAvatarModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <TouchableOpacity
            style={styles.modalCloseBtn}
            onPress={() => setIsAvatarModalVisible(false)}
          >
            <Ionicons name="close" size={24} color="#FFFFFF" />
          </TouchableOpacity>
          {avatarUrl ? (
            <Image source={{ uri: avatarUrl }} style={{ width: '90%', height: 360 }} resizeMode="contain" />
          ) : (
            <View style={styles.modalFallbackCircle}>
              <Text style={{ fontSize: 48, fontWeight: '800', color: '#0F172A' }}>
                {initials(user?.name)}
              </Text>
            </View>
          )}
          <Text style={{ color: '#94A3B8', marginTop: 16, fontSize: 13 }}>Foto Profil Kru</Text>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  header: {
    backgroundColor: '#0F172A',
    paddingHorizontal: 20,
    paddingBottom: 60,
  },
  headerRow: {
    height: 42,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  scroll: {
    flex: 1,
    marginTop: -48,
  },
  avatarOverlap: {
    alignItems: 'center',
    zIndex: 10,
    marginBottom: -44,
  },
  avatarRing: {
    width: 92,
    height: 92,
    borderRadius: 46,
    borderWidth: 4,
    borderColor: '#FFFFFF',
    backgroundColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImg: {
    width: '100%',
    height: '100%',
  },
  avatarInitials: {
    fontSize: 24,
    fontWeight: '800',
    color: '#0F172A',
  },
  profileCard: {
    marginHorizontal: 16,
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 20,
    paddingTop: 54,
    paddingBottom: 20,
    elevation: 4,
    shadowColor: '#0F172A',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
  },
  userName: {
    fontSize: 18,
    fontWeight: '900',
    color: '#0F172A',
    textAlign: 'center',
  },
  roleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    marginTop: 4,
  },
  roleText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748B',
  },
  divider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginVertical: 14,
  },
  sectionEyebrow: {
    fontSize: 10,
    fontWeight: '800',
    color: '#94A3B8',
    letterSpacing: 0.6,
    marginBottom: 8,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#F1F5F9',
    borderRadius: 14,
    paddingVertical: 10,
  },
  statValue: {
    fontSize: 13,
    fontWeight: '900',
    color: '#0F172A',
  },
  statLabel: {
    fontSize: 9.5,
    color: '#64748B',
    marginTop: 2,
  },
  skillsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  skillPill: {
    backgroundColor: '#FFF7ED',
    borderWidth: 1,
    borderColor: '#FED7AA',
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  skillText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#EA580C',
  },
  menuCard: {
    marginHorizontal: 16,
    marginTop: 16,
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  menuItemBorder: {
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  menuIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuLabel: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0F172A',
  },
  menuDesc: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 1,
  },
  logoutBtn: {
    marginHorizontal: 16,
    marginTop: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 18,
    paddingVertical: 15,
  },
  logoutText: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#DC2626',
  },
  modalBackdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(15,23,42,0.92)',
  },
  modalCloseBtn: {
    position: 'absolute',
    top: 48,
    right: 24,
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalFallbackCircle: {
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
