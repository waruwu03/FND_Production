import React, { useEffect, useMemo, useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  RefreshControl,
  StyleSheet,
  LayoutChangeEvent,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSelector } from 'react-redux';
import { DrawerActions, useNavigation, useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RootState } from '../../store';
import { api, getAssetUrl } from '../../services/api';
import { EmptyState, InfoRow, ProgressBar, StatusBadge } from '../../components/FndUi';
import { formatDate, getEventImage, getEventStatusMeta, getLocationParts, initials } from '../../utils/fnd';
import { AnimatedButton } from '../../components/AnimatedButton';

const CAROUSEL_ITEMS = [
  {
    id: 1,
    tag: 'SOP LAPANGAN',
    title: 'SAFETY FIRST',
    subtitle: 'Prioritaskan keselamatan kerja & pengecekan grounding kelistrikan dalam setiap instalasi.',
    image: 'https://images.unsplash.com/photo-1508215885820-4585e5610e28?w=900&q=80',
    action: 'Tugas',
    cta: 'Lihat Tugas',
  },
  {
    id: 2,
    tag: 'GEOFENCE CHECK-IN',
    title: 'ABSENSI LOKASI GPS',
    subtitle: 'Pastikan Anda melakukan Check-In di dalam radius 100m lokasi venue saat tiba di lapangan.',
    image: 'https://images.unsplash.com/photo-1516280440502-8693c06637ee?w=900&q=80',
    action: 'CheckIn',
    cta: 'Buka Maps Check-In',
  },
  {
    id: 3,
    tag: 'KOORDINASI TIM',
    title: 'CREW BRIEFING',
    subtitle: 'Periksa daftar peralatan dan jadwal loading/unloading terbaru dari Admin Operasional.',
    image: 'https://images.unsplash.com/photo-1540324155974-7523202daa3f?w=900&q=80',
    action: 'Notifikasi',
    cta: 'Cek Notifikasi',
  },
];

const QUICK_MENU = [
  { label: 'Tugas Aktif', icon: 'briefcase', screen: 'Tugas', bg: '#FFF7ED', color: '#F97316' },
  { label: 'Check-In', icon: 'location', screen: 'CheckIn', bg: '#EFF6FF', color: '#2563EB' },
  {
    label: 'Riwayat',
    icon: 'document-text',
    screen: 'Profil',
    params: { screen: 'RiwayatTugas' },
    bg: '#F5F3FF',
    color: '#7C3AED',
  },
  { label: 'Profil', icon: 'person', screen: 'Profil', bg: '#ECFDF5', color: '#059669' },
];

const CircularProgress = ({
  percentage,
  color = '#F97316',
  size = 38,
  strokeWidth = 3,
  children,
}: any) => {
  const borderStyle: any = { borderColor: 'transparent' };
  if (percentage > 0) borderStyle.borderTopColor = color;
  if (percentage >= 25) borderStyle.borderRightColor = color;
  if (percentage >= 50) borderStyle.borderBottomColor = color;
  if (percentage >= 75) borderStyle.borderLeftColor = color;

  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        borderWidth: strokeWidth,
        borderColor: '#E2E8F0',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
      }}
    >
      <View
        style={[
          {
            position: 'absolute',
            width: size,
            height: size,
            borderRadius: size / 2,
            borderWidth: strokeWidth,
            transform: [{ rotate: '-45deg' }],
          },
          borderStyle,
        ]}
      />
      {children}
    </View>
  );
};

export const CrewDashboardScreen = () => {
  const user = useSelector((state: RootState) => state.auth.user);
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const [tasks, setTasks] = useState<any[]>([]);
  const [readNotifs, setReadNotifs] = useState<string[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const avatarUrl = getAssetUrl(user?.avatar_url);

  const [carouselWidth, setCarouselWidth] = useState(340);
  const [activeSlide, setActiveSlide] = useState(0);
  const scrollViewRef = useRef<ScrollView>(null);

  const fetchTasks = async () => {
    const response = await api.get('/events/assigned');
    if (response.data?.success) {
      setTasks(response.data.data || []);
    }
  };

  const loadReadNotifs = async () => {
    try {
      const stored = await AsyncStorage.getItem('crew_read_notifications');
      if (stored) setReadNotifs(JSON.parse(stored));
    } catch {}
  };

  useFocusEffect(
    useCallback(() => {
      fetchTasks().catch(() => null);
      loadReadNotifs();
    }, [])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchTasks().catch(() => null);
    await loadReadNotifs();
    setRefreshing(false);
  };

  const goToSlide = useCallback(
    (index: number) => {
      const safeIndex = (index + CAROUSEL_ITEMS.length) % CAROUSEL_ITEMS.length;
      setActiveSlide(safeIndex);
      scrollViewRef.current?.scrollTo({
        x: safeIndex * carouselWidth,
        animated: true,
      });
    },
    [carouselWidth]
  );

  useEffect(() => {
    const timer = setInterval(() => {
      goToSlide(activeSlide + 1);
    }, 4500);
    return () => clearInterval(timer);
  }, [activeSlide, goToSlide]);

  const handleCarouselLayout = (e: LayoutChangeEvent) => {
    const w = Math.floor(e.nativeEvent.layout.width);
    if (w > 100 && w !== carouselWidth) {
      setCarouselWidth(w);
    }
  };

  const handleMomentumScrollEnd = (e: any) => {
    const offsetX = e.nativeEvent.contentOffset.x;
    if (carouselWidth > 0) {
      const idx = Math.round(offsetX / carouselWidth);
      if (idx >= 0 && idx < CAROUSEL_ITEMS.length) {
        setActiveSlide(idx);
      }
    }
  };

  const unreadCount = useMemo(() => {
    return tasks.filter((t) => !readNotifs.includes(`task-${t.id}-${t.status}`)).length;
  }, [tasks, readNotifs]);

  const activeTasks = useMemo(
    () => tasks.filter((task) => !['selesai', 'cancel'].includes(String(task.status).toLowerCase())),
    [tasks]
  );
  const completedTasks = tasks.filter((task) => String(task.status).toLowerCase() === 'selesai');
  const today = new Date().toISOString().slice(0, 10);
  const todayTasks = tasks.filter((task) => String(task.event_date || '').startsWith(today));
  const primaryTasks = (todayTasks.length ? todayTasks : activeTasks).slice(0, 3);

  const completedCount = completedTasks.length;
  const totalCount = tasks.length;
  const taskPercentage = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  const activeEvent = activeTasks[0];
  const activeEventProgress = activeEvent ? getEventStatusMeta(activeEvent.status).progress : 0;

  const openDrawer = () => navigation.dispatch(DrawerActions.openDrawer());
  const openNotifications = () => navigation.getParent()?.navigate('Notifikasi');
  const openProfile = () => navigation.getParent()?.navigate('Profil');

  const goTo = (screen: string, params?: any) => {
    if (['Notifikasi', 'Profil', 'Tugas', 'CheckIn'].includes(screen)) {
      navigation.getParent()?.navigate(screen, params);
    } else {
      navigation.navigate(screen, params);
    }
  };

  return (
    <View style={styles.root}>
      {/* Top Dark Navy Header */}
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <View style={styles.headerTopRow}>
          <TouchableOpacity onPress={openDrawer} style={styles.iconBtn}>
            <Ionicons name="menu-outline" size={22} color="#FFFFFF" />
          </TouchableOpacity>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Image
              source={require('../../../assets/icon.png')}
              style={{ width: 32, height: 32, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(251, 191, 36, 0.35)' }}
              resizeMode="cover"
            />
            <View>
              <Text style={styles.brandTitle}>FND PRODUCTION</Text>
              <Text style={styles.brandSubtitle}>CREW OPERATIONS</Text>
            </View>
          </View>
          <TouchableOpacity onPress={openNotifications} style={styles.iconBtn}>
            <Ionicons name="notifications-outline" size={20} color="#FFFFFF" />
            {unreadCount > 0 && (
              <View style={styles.notifBadge}>
                <Text style={styles.notifBadgeText}>{unreadCount > 9 ? '9+' : unreadCount}</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={styles.userRow} onPress={openProfile} activeOpacity={0.85}>
          {avatarUrl ? (
            <Image key={avatarUrl} source={{ uri: avatarUrl }} style={styles.avatarImage} />
          ) : (
            <View style={styles.avatarFallback}>
              <Text style={styles.avatarInitials}>{initials(user?.name)}</Text>
            </View>
          )}
          <View style={{ marginLeft: 12, flex: 1 }}>
            <Text style={styles.greetingSub}>Kru Operasional Aktif 🛠️</Text>
            <Text style={styles.greetingName} numberOfLines={1}>
              {user?.name || 'Andi Setiawan'}
            </Text>
          </View>
          <View style={styles.crewRolePill}>
            <Ionicons name="radio-button-on" size={11} color="#10B981" />
            <Text style={styles.crewRoleText}>On Duty</Text>
          </View>
        </TouchableOpacity>
      </View>

      {/* Main Content Sheet */}
      <View style={styles.bodySheet}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#F97316" />}
          contentContainerStyle={styles.scrollContent}
        >
          {/* Interactive Hero Banner Slider */}
          <View style={styles.carouselWrapper} onLayout={handleCarouselLayout}>
            <View style={styles.carouselViewport}>
              <ScrollView
                ref={scrollViewRef}
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                onMomentumScrollEnd={handleMomentumScrollEnd}
                scrollEventThrottle={16}
              >
                {CAROUSEL_ITEMS.map((item) => (
                  <View key={item.id} style={[styles.carouselSlide, { width: carouselWidth }]}>
                    <Image source={{ uri: item.image }} style={styles.carouselImage} resizeMode="cover" />
                    <View style={styles.carouselOverlay} />
                    <View style={styles.carouselContent}>
                      <View style={styles.carouselTopRow}>
                        <View style={styles.carouselTagPill}>
                          <Text style={styles.carouselTagText}>{item.tag}</Text>
                        </View>
                      </View>
                      <View style={{ marginVertical: 4 }}>
                        <Text style={styles.carouselTitle}>{item.title}</Text>
                        <Text style={styles.carouselSubtitle} numberOfLines={2}>
                          {item.subtitle}
                        </Text>
                      </View>
                      <View style={styles.carouselFooterRow}>
                        <TouchableOpacity
                          style={styles.carouselCtaBtn}
                          onPress={() => goTo(item.action)}
                          activeOpacity={0.85}
                        >
                          <Text style={styles.carouselCtaText}>{item.cta}</Text>
                          <Ionicons name="arrow-forward" size={14} color="#FFFFFF" />
                        </TouchableOpacity>
                        <View style={styles.carouselArrows}>
                          <TouchableOpacity style={styles.arrowBtn} onPress={() => goToSlide(activeSlide - 1)}>
                            <Ionicons name="chevron-back" size={16} color="#FFFFFF" />
                          </TouchableOpacity>
                          <TouchableOpacity style={styles.arrowBtn} onPress={() => goToSlide(activeSlide + 1)}>
                            <Ionicons name="chevron-forward" size={16} color="#FFFFFF" />
                          </TouchableOpacity>
                        </View>
                      </View>
                    </View>
                  </View>
                ))}
              </ScrollView>
            </View>

            <View style={styles.dotsRow}>
              {CAROUSEL_ITEMS.map((item, index) => (
                <TouchableOpacity
                  key={item.id}
                  onPress={() => goToSlide(index)}
                  style={[styles.dot, activeSlide === index ? styles.dotActive : styles.dotIdle]}
                />
              ))}
            </View>
          </View>

          {/* Quick Menu */}
          <View style={styles.quickMenuRow}>
            {QUICK_MENU.map((item) => (
              <AnimatedButton
                key={item.label}
                style={styles.quickMenuItem}
                onPress={() => goTo(item.screen, item.params)}
              >
                <View style={[styles.quickMenuIconBox, { backgroundColor: item.bg }]}>
                  <Ionicons name={item.icon as any} size={24} color={item.color} />
                </View>
                <Text style={styles.quickMenuLabel}>{item.label}</Text>
              </AnimatedButton>
            ))}
          </View>

          {/* Performance Analytics Card */}
          <View style={styles.statsContainer}>
            <Text style={styles.sectionTitle}>Performa Bulan Ini</Text>
            <View style={styles.gridContainer}>
              <View style={styles.statCard}>
                <CircularProgress percentage={taskPercentage} color="#F97316">
                  <Text style={styles.circleText}>{taskPercentage}%</Text>
                </CircularProgress>
                <View style={styles.textContainer}>
                  <Text style={styles.statValue}>{completedCount}</Text>
                  <Text style={styles.statLabel} numberOfLines={1}>
                    Tugas Selesai
                  </Text>
                </View>
              </View>

              <View style={styles.statCard}>
                <CircularProgress percentage={totalCount > 0 ? 100 : 0} color="#3B82F6">
                  <Text style={styles.circleText}>{totalCount}</Text>
                </CircularProgress>
                <View style={styles.textContainer}>
                  <Text style={styles.statValue}>{totalCount}</Text>
                  <Text style={styles.statLabel} numberOfLines={1}>
                    Total Penugasan
                  </Text>
                </View>
              </View>

              <View style={styles.statCard}>
                <CircularProgress percentage={activeEventProgress} color="#10B981">
                  <Text style={styles.circleText}>{activeEventProgress}%</Text>
                </CircularProgress>
                <View style={styles.textContainer}>
                  <Text style={styles.statValue}>{activeEventProgress}%</Text>
                  <Text style={styles.statLabel} numberOfLines={1}>
                    Progres Event
                  </Text>
                </View>
              </View>

              <View style={styles.statCard}>
                <CircularProgress percentage={96} color="#F59E0B">
                  <Text style={{ fontSize: 11, color: '#F59E0B', fontWeight: 'bold' }}>★</Text>
                </CircularProgress>
                <View style={styles.textContainer}>
                  <Text style={styles.statValue}>4.8</Text>
                  <Text style={styles.statLabel} numberOfLines={1}>
                    Rating Kinerja
                  </Text>
                </View>
              </View>
            </View>
          </View>

          {/* Today's Tasks Section */}
          <View style={{ marginBottom: 16 }}>
            <View style={styles.sectionHeader}>
              <View>
                <Text style={styles.sectionTitle}>Jadwal Tugas Anda</Text>
                <Text style={styles.sectionSub}>Daftar event yang ditugaskan kepada Anda</Text>
              </View>
              <TouchableOpacity style={styles.seeAllBtn} onPress={() => goTo('Tugas')}>
                <Text style={styles.seeAllText}>Lihat Semua</Text>
                <Ionicons name="chevron-forward" size={13} color="#F97316" />
              </TouchableOpacity>
            </View>

            {primaryTasks.length === 0 ? (
              <EmptyState
                icon="calendar-outline"
                title="Belum ada tugas aktif"
                description="Penugasan event dari Admin Operasional akan muncul di sini."
              />
            ) : (
              primaryTasks.map((task) => {
                const status = getEventStatusMeta(task.status);
                const location = getLocationParts(task);
                const isOngoing = status.label.toLowerCase() === 'on going';
                const thumbUrl = getAssetUrl(getEventImage(task)) || getEventImage(task);
                return (
                  <AnimatedButton
                    key={task.id}
                    style={styles.taskCard}
                    onPress={() => navigation.navigate('DetailTugas', { taskId: task.id, event: task })}
                  >
                    <Image source={{ uri: thumbUrl }} style={styles.taskThumb} resizeMode="cover" />
                    <View style={{ flex: 1 }}>
                      <View style={styles.taskHeaderRow}>
                        <Text style={styles.taskTitle} numberOfLines={1}>
                          {task.name}
                        </Text>
                        <StatusBadge
                          label={status.label}
                          bg={isOngoing ? 'bg-emerald-50' : 'bg-blue-50'}
                          text={isOngoing ? 'text-emerald-600' : 'text-blue-600'}
                        />
                      </View>
                      <InfoRow icon="location-outline" title={location.venue} dense />
                      <InfoRow icon="time-outline" title={`${formatDate(task.event_date)} • 08:00 WIB`} dense />
                    </View>
                  </AnimatedButton>
                );
              })
            )}
          </View>
        </ScrollView>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#0F172A',
  },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 24,
    backgroundColor: '#0F172A',
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  notifBadge: {
    position: 'absolute',
    top: -2,
    right: -2,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#EF4444',
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#0F172A',
  },
  notifBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  brandTitle: {
    fontSize: 13,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 1.2,
  },
  brandSubtitle: {
    fontSize: 9,
    fontWeight: '700',
    color: '#94A3B8',
    letterSpacing: 1.5,
    marginTop: 1,
  },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarImage: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#1E293B',
    borderWidth: 2,
    borderColor: 'rgba(249,115,22,0.7)',
  },
  avatarFallback: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitials: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  greetingSub: {
    fontSize: 11.5,
    color: '#94A3B8',
    fontWeight: '600',
  },
  greetingName: {
    fontSize: 17,
    fontWeight: '800',
    color: '#FFFFFF',
    marginTop: 1,
  },
  crewRolePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(16,185,129,0.15)',
    borderWidth: 1,
    borderColor: 'rgba(16,185,129,0.35)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
  },
  crewRoleText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#10B981',
  },
  bodySheet: {
    flex: 1,
    marginTop: -12,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    backgroundColor: '#F8FAFC',
    overflow: 'hidden',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 32,
  },
  carouselWrapper: {
    marginBottom: 20,
    width: '100%',
  },
  carouselViewport: {
    borderRadius: 22,
    overflow: 'hidden',
    backgroundColor: '#0F172A',
    elevation: 4,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 14,
  },
  carouselSlide: {
    height: 184,
    position: 'relative',
    justifyContent: 'space-between',
  },
  carouselImage: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
  },
  carouselOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.58)',
  },
  carouselContent: {
    flex: 1,
    padding: 18,
    justifyContent: 'space-between',
  },
  carouselTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  carouselTagPill: {
    backgroundColor: 'rgba(249, 115, 22, 0.9)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  carouselTagText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  carouselTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  carouselSubtitle: {
    marginTop: 4,
    fontSize: 12,
    lineHeight: 17,
    color: 'rgba(255,255,255,0.9)',
  },
  carouselFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  carouselCtaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#F97316',
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 20,
  },
  carouselCtaText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  carouselArrows: {
    flexDirection: 'row',
    gap: 8,
  },
  arrowBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 12,
    gap: 6,
  },
  dot: {
    height: 6,
    borderRadius: 3,
  },
  dotActive: {
    width: 24,
    backgroundColor: '#F97316',
  },
  dotIdle: {
    width: 7,
    backgroundColor: '#CBD5E1',
  },
  quickMenuRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    paddingVertical: 16,
    paddingHorizontal: 14,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    elevation: 2,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
  },
  quickMenuItem: {
    alignItems: 'center',
    width: 68,
  },
  quickMenuIconBox: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  quickMenuLabel: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#0F172A',
    textAlign: 'center',
  },
  statsContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 16,
    marginBottom: 22,
  },
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginTop: 12,
  },
  statCard: {
    width: '48.5%',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 12,
    borderRadius: 16,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#F1F5F9',
    marginBottom: 8,
  },
  circleText: {
    fontSize: 8.5,
    fontWeight: '900',
    color: '#0F172A',
  },
  textContainer: {
    marginLeft: 10,
    flex: 1,
  },
  statValue: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0F172A',
  },
  statLabel: {
    fontSize: 10,
    color: '#64748B',
    marginTop: 1,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
  },
  sectionSub: {
    fontSize: 11.5,
    color: '#64748B',
    marginTop: 1,
  },
  seeAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 12,
    backgroundColor: '#FFF7ED',
  },
  seeAllText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#F97316',
  },
  taskCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 14,
    marginBottom: 12,
  },
  taskThumb: {
    width: 68,
    height: 68,
    borderRadius: 14,
    marginRight: 12,
    backgroundColor: '#E2E8F0',
  },
  taskHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  taskTitle: {
    flex: 1,
    marginRight: 8,
    fontSize: 14,
    fontWeight: '800',
    color: '#0F172A',
  },
});
