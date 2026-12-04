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

const MENU = [
  { label: 'Data Pribadi', desc: 'Ubah nama, nomor telepon & foto profil', icon: 'person-outline', screen: 'EditProfile' },
  { label: 'Keamanan & Password', desc: 'Perbarui kata sandi akun Anda', icon: 'lock-closed-outline', screen: 'ChangePassword' },
  { label: 'Pengaturan Aplikasi', desc: 'Notifikasi & preferensi tampilan', icon: 'settings-outline', screen: 'Settings' },
  { label: 'Pusat Bantuan & FAQ', desc: 'Panduan pemesanan & kontak admin', icon: 'help-circle-outline', screen: 'Help' },
];

export const ProfileClientScreen = ({ navigation }: any) => {
  const dispatch = useDispatch();
  const insets = useSafeAreaInsets();
  const user = useSelector((state: RootState) => state.auth.user);
  const [events, setEvents] = useState<any[]>([]);
  const [logoutVisible, setLogoutVisible] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [isAvatarModalVisible, setIsAvatarModalVisible] = useState(false);
  const avatarUrl = getAssetUrl(user?.avatar_url);

  useEffect(() => {
    api
      .get('/events')
      .then((response) => {
        if (response.data?.success) setEvents(response.data.data || []);
      })
      .catch(() => null);
  }, []);

  const completedEvents = useMemo(
    () => events.filter((event) => String(event.status).toLowerCase() === 'selesai').length,
    [events]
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
      {/* Dark Navy Header */}
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <View style={styles.headerRow}>
          <TouchableOpacity
            style={styles.iconBtn}
            onPress={() => navigation.getParent()?.navigate('Beranda')}
          >
            <Ionicons name="chevron-back" size={22} color="#FFFFFF" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Profil Saya</Text>
          <TouchableOpacity
            style={styles.iconBtn}
            onPress={() => navigation.navigate('Settings')}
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
        {/* Overlapping Avatar */}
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

        {/* Profile Info Card */}
        <View style={styles.profileCard}>
          <Text style={styles.userName}>{user?.name || 'Client FND'}</Text>
          <Text style={styles.userEmail}>{user?.email || '-'}</Text>
          <Text style={styles.userPhone}>{user?.phone || 'Nomor telepon belum diatur'}</Text>

          <View style={styles.statsRow}>
            {[
              { value: events.length, label: 'Total Event' },
              { value: completedEvents, label: 'Selesai' },
              { value: '4.9 ★', label: 'Rating Layanan' },
            ].map((item) => (
              <View key={item.label} style={styles.statBox}>
                <Text style={styles.statValue}>{item.value}</Text>
                <Text style={styles.statLabel}>{item.label}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Menu List */}
        <View style={styles.menuCard}>
          {MENU.map((item, index) => (
            <TouchableOpacity
              key={item.label}
              onPress={() => navigation.navigate(item.screen)}
              style={[
                styles.menuItem,
                index < MENU.length - 1 && styles.menuItemBorder,
              ]}
            >
              <View style={styles.menuIconBox}>
                <Ionicons name={item.icon as any} size={19} color="#0F172A" />
              </View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.menuLabel}>{item.label}</Text>
                <Text style={styles.menuDesc}>{item.desc}</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color="#94A3B8" />
            </TouchableOpacity>
          ))}
        </View>

        {/* Logout Button */}
        <TouchableOpacity style={styles.logoutBtn} onPress={() => setLogoutVisible(true)}>
          <Ionicons name="log-out-outline" size={20} color="#EF4444" />
          <Text style={styles.logoutText}>Keluar dari Akun</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Confirm Logout */}
      <ConfirmDialog
        visible={logoutVisible}
        onClose={() => !isLoggingOut && setLogoutVisible(false)}
        onConfirm={handleLogout}
        loading={isLoggingOut}
        icon="log-out-outline"
        iconBg="#FEF2F2"
        iconColor="#EF4444"
        title="Keluar dari Akun?"
        description="Apakah Anda yakin ingin keluar dari sesi ini? Anda dapat masuk kembali kapan saja."
        confirmLabel="Ya, Keluar"
        confirmBg="#EF4444"
        cancelLabel="Batal"
      />

      {/* Avatar Viewer Modal */}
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
          <Text style={{ color: '#94A3B8', marginTop: 16, fontSize: 13 }}>Foto Profil</Text>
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
    marginHorizontal: 20,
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
    fontSize: 19,
    fontWeight: '900',
    color: '#0F172A',
    textAlign: 'center',
  },
  userEmail: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    marginTop: 3,
  },
  userPhone: {
    fontSize: 12,
    color: '#94A3B8',
    textAlign: 'center',
    marginTop: 2,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 18,
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: '#FFF7ED',
    borderWidth: 1,
    borderColor: '#FED7AA',
    borderRadius: 14,
    paddingVertical: 12,
  },
  statValue: {
    fontSize: 15,
    fontWeight: '900',
    color: '#0F172A',
  },
  statLabel: {
    fontSize: 10.5,
    color: '#64748B',
    marginTop: 2,
    fontWeight: '600',
  },
  menuCard: {
    marginHorizontal: 20,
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
    fontSize: 13.5,
    fontWeight: '800',
    color: '#0F172A',
  },
  menuDesc: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 1,
  },
  logoutBtn: {
    marginHorizontal: 20,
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
    fontSize: 14,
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
