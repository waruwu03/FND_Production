import React, { useState, useCallback, useEffect, useRef, useMemo } from 'react';
import { useFocusEffect } from '@react-navigation/native';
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
import { AnimatedButton } from '../../components/AnimatedButton';
import { Skeleton, EmptyState, ProgressBar, StatusBadge, PremiumModal } from '../../components/FndUi';
import { Toast } from '../../components/PremiumToast';
import { useSelector } from 'react-redux';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RootState } from '../../store';
import { getAssetUrl } from '../../services/api';
import { useGetEventsQuery } from '../../services/apiSlice';
import {
  formatCurrency,
  formatDate,
  getEventImage,
  getEventStatusMeta,
  getLocationParts,
  initials,
} from '../../utils/fnd';

const CAROUSEL_ITEMS = [
  {
    id: 1,
    tag: 'BEST SELLER • WEDDING',
    title: 'WEDDING PACKAGE',
    subtitle: 'Tata cahaya romantis, LED Videotron P2.9 & Sound System premium untuk hari spesial Anda.',
    priceTag: 'Mulai Rp 4.500.000',
    image: 'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?w=900&q=80',
    action: 'Booking',
  },
  {
    id: 2,
    tag: 'CORPORATE & SUMMIT',
    title: 'CORPORATE EVENT',
    subtitle: 'Setup multimedia profesional, live streaming multi-cam & audio jernih untuk konferensi.',
    priceTag: 'Mulai Rp 3.500.000',
    image: 'https://images.unsplash.com/photo-1511578314322-379afb476865?w=900&q=80',
    action: 'Booking',
  },
  {
    id: 3,
    tag: 'STAGE & CONCERT',
    title: 'MUSIC FESTIVAL',
    subtitle: 'Line array berdaya tinggi, moving head beam & rigging panggung berstandar konser.',
    priceTag: 'Mulai Rp 8.000.000',
    image: 'https://images.unsplash.com/photo-1459749411175-04bf5292ceea?w=900&q=80',
    action: 'Booking',
  },
];

const GALLERY_ITEMS = [
  {
    id: 'gal-1',
    title: 'Grand Wedding Reception Setup',
    category: 'Lighting & LED Videotron',
    venue: 'Ballroom Hotel Mulia Jakarta',
    image: 'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?w=800&q=80',
    specs: 'LED Screen 6x3m P2.9 + 16 Moving Head Beam + Ambience Par LED',
  },
  {
    id: 'gal-2',
    title: 'Music Festival & Stage Rigging',
    category: 'Sound System & Rigging',
    venue: 'JIExpo Kemayoran',
    image: 'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?w=800&q=80',
    specs: 'Line Array 20.000 Watt + Rigging Goalpost 12x10m + Laser Show',
  },
  {
    id: 'gal-3',
    title: 'National Corporate Summit 2026',
    category: 'Multimedia & Live Streaming',
    venue: 'ICE BSD City Tangerang',
    image: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=800&q=80',
    specs: '3-Cam Sony Broadcast + Switcher ATEM + Dual LED Backdrop',
  },
  {
    id: 'gal-4',
    title: 'Outdoor Concert Lighting Array',
    category: 'Lighting & Genset',
    venue: 'Lapangan Gasibu Bandung',
    image: 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=800&q=80',
    specs: '24 Moving Beam 230W + Smoke Gun + Genset Silent 80 kVA',
  },
];

const PROMO_ITEMS = [
  {
    id: 'promo-1',
    code: 'FNDWEDDING15',
    badge: 'DISKON 15%',
    title: 'Promo Paket Wedding Lengkap',
    desc: 'Potongan Rp 500.000 otomatis untuk pemesanan Sound System + Lighting + LED Videotron minimal Rp 10.000.000.',
    validUntil: 'Berlaku s/d 30 Desember 2026',
  },
  {
    id: 'promo-2',
    code: 'CORPSTREAM',
    badge: 'GRATIS KRU',
    title: 'Bundling Corporate & Live Streaming',
    desc: 'Gratis 1 Operator Kamera untuk setiap pemesanan paket Multimedia & Live Streaming event korporat.',
    validUntil: 'Berlaku untuk weekday (Senin–Jumat)',
  },
  {
    id: 'promo-3',
    code: 'EARLYBIRD10',
    badge: 'HEMAT 10%',
    title: 'Early Bird Booking (H-30)',
    desc: 'Pesan peralatan event minimal 30 hari sebelum acara dan dapatkan jaminan kunci stok (Pessimistic Lock) + diskon logistik.',
    validUntil: 'Semua kategori peralatan',
  },
];

const QUICK_MENU = [
  { label: 'Booking', icon: 'calendar', key: 'Booking', bg: '#FFF7ED', color: '#F97316' },
  { label: 'Layanan', icon: 'layers', key: 'Layanan', bg: '#EFF6FF', color: '#2563EB' },
  { label: 'Galeri', icon: 'images', key: 'Galeri', bg: '#F5F3FF', color: '#7C3AED' },
  { label: 'Promo', icon: 'pricetag', key: 'Promo', bg: '#ECFDF5', color: '#059669' },
];

export const ClientDashboardScreen = ({ navigation }: any) => {
  const user = useSelector((state: RootState) => state.auth.user);
  const insets = useSafeAreaInsets();
  const { data: events = [], isLoading, isFetching, refetch } = useGetEventsQuery();
  const loading = isLoading;
  const refreshing = isFetching && !isLoading;
  const avatarUrl = getAssetUrl(user?.avatar_url);

  const [readNotifs, setReadNotifs] = useState<string[]>([]);
  const [showGalleryModal, setShowGalleryModal] = useState(false);
  const [showPromoModal, setShowPromoModal] = useState(false);

  // Dynamic carousel width so it works cleanly on any phone/tablet/desktop web width
  const [carouselWidth, setCarouselWidth] = useState(340);
  const [activeSlide, setActiveSlide] = useState(0);
  const scrollViewRef = useRef<ScrollView>(null);

  const loadReadNotifs = useCallback(async () => {
    try {
      const stored = await AsyncStorage.getItem('client_read_notifications');
      if (stored) setReadNotifs(JSON.parse(stored));
    } catch {}
  }, []);

  useFocusEffect(
    useCallback(() => {
      refetch();
      loadReadNotifs();
    }, [refetch, loadReadNotifs])
  );

  const onRefresh = async () => {
    refetch();
    loadReadNotifs();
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

  // Auto-play slider every 4.5 seconds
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

  // Compute unread notifications dynamically
  const unreadNotifCount = useMemo(() => {
    const ids: string[] = [];
    events.forEach((ev: any) => {
      ids.push(`event-${ev.id}-${ev.status}`);
      if (Number(ev.paid_amount || 0) > 0) {
        ids.push(`payment-${ev.id}-${ev.paid_amount}`);
      }
    });
    return ids.filter((id) => !readNotifs.includes(id)).length;
  }, [events, readNotifs]);

  // Dashboard metrics
  const activeEventsCount = useMemo(
    () => events.filter((e: any) => !['selesai', 'cancel'].includes(String(e.status).toLowerCase())).length,
    [events]
  );
  const completedEventsCount = useMemo(
    () => events.filter((e: any) => String(e.status).toLowerCase() === 'selesai').length,
    [events]
  );

  const latestEvent =
    events.find((event: any) => !['selesai', 'cancel'].includes(String(event.status).toLowerCase())) || events[0];
  const latestStatus = latestEvent ? getEventStatusMeta(latestEvent.status) : null;
  const latestLocation = latestEvent ? getLocationParts(latestEvent) : null;
  const latestImageUri = latestEvent
    ? getAssetUrl(getEventImage(latestEvent)) || getEventImage(latestEvent)
    : '';

  const handleNavigate = (target: string) => {
    if (target === 'Booking') {
      navigation.getParent()?.navigate('Booking');
    } else if (target === 'EventSaya') {
      navigation.getParent()?.navigate('EventSaya');
    } else if (target === 'Layanan') {
      navigation.navigate('Layanan');
    } else if (target === 'Galeri') {
      setShowGalleryModal(true);
    } else if (target === 'Promo') {
      setShowPromoModal(true);
    }
  };

  return (
    <View style={styles.root}>
      {/* Top Dark Navy Header */}
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <View style={styles.headerTopRow}>
          <View style={styles.brandRow}>
            <Image
              source={require('../../../assets/icon.png')}
              style={styles.brandLogoImage}
              resizeMode="cover"
            />
            <View>
              <Text style={styles.brandTitle}>FND PRODUCTION</Text>
              <Text style={styles.brandSubtitle}>EVENT & EQUIPMENT RENTAL</Text>
            </View>
          </View>

          <TouchableOpacity
            style={styles.notifBtn}
            onPress={() => navigation.navigate('Notifikasi')}
            activeOpacity={0.8}
          >
            <Ionicons name="notifications-outline" size={20} color="#FFFFFF" />
            {unreadNotifCount > 0 && (
              <View style={styles.notifBadge}>
                <Text style={styles.notifBadgeText}>
                  {unreadNotifCount > 9 ? '9+' : unreadNotifCount}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        {/* User Profile Row */}
        <TouchableOpacity
          style={styles.userRow}
          activeOpacity={0.85}
          onPress={() => navigation.getParent()?.navigate('Profil')}
        >
          {avatarUrl ? (
            <Image key={avatarUrl} source={{ uri: avatarUrl }} style={styles.avatarImage} />
          ) : (
            <View style={styles.avatarFallback}>
              <Text style={styles.avatarInitials}>{initials(user?.name)}</Text>
            </View>
          )}
          <View style={{ marginLeft: 12, flex: 1 }}>
            <Text style={styles.greetingSub}>Selamat Datang Kembali 👋</Text>
            <Text style={styles.greetingName} numberOfLines={1}>
              {user?.name || 'Client FND'}
            </Text>
          </View>
          <View style={styles.verifiedPill}>
            <Ionicons name="shield-checkmark" size={13} color="#F97316" />
            <Text style={styles.verifiedText}>Client</Text>
          </View>
        </TouchableOpacity>

        {/* Quick Summary Strip */}
        <View style={styles.summaryStrip}>
          <TouchableOpacity
            style={styles.summaryItem}
            onPress={() => handleNavigate('EventSaya')}
          >
            <Text style={styles.summaryValue}>{events.length}</Text>
            <Text style={styles.summaryLabel}>Total Booking</Text>
          </TouchableOpacity>
          <View style={styles.summaryDivider} />
          <TouchableOpacity
            style={styles.summaryItem}
            onPress={() => handleNavigate('EventSaya')}
          >
            <Text style={[styles.summaryValue, { color: '#F97316' }]}>{activeEventsCount}</Text>
            <Text style={styles.summaryLabel}>Event Aktif</Text>
          </TouchableOpacity>
          <View style={styles.summaryDivider} />
          <TouchableOpacity
            style={styles.summaryItem}
            onPress={() => handleNavigate('EventSaya')}
          >
            <Text style={[styles.summaryValue, { color: '#10B981' }]}>{completedEventsCount}</Text>
            <Text style={styles.summaryLabel}>Selesai</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Main Content Sheet */}
      <View style={styles.bodySheet}>
        <ScrollView
          style={{ flex: 1 }}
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
                  <View
                    key={item.id}
                    style={[styles.carouselSlide, { width: carouselWidth }]}
                  >
                    <Image
                      source={{ uri: item.image }}
                      style={styles.carouselImage}
                      resizeMode="cover"
                    />
                    <View style={styles.carouselOverlay} />

                    <View style={styles.carouselContent}>
                      <View style={styles.carouselTopRow}>
                        <View style={styles.carouselTagPill}>
                          <Text style={styles.carouselTagText}>{item.tag}</Text>
                        </View>
                        <Text style={styles.carouselPriceTag}>{item.priceTag}</Text>
                      </View>

                      <View style={{ marginVertical: 6 }}>
                        <Text style={styles.carouselTitle}>{item.title}</Text>
                        <Text style={styles.carouselSubtitle} numberOfLines={2}>
                          {item.subtitle}
                        </Text>
                      </View>

                      <View style={styles.carouselFooterRow}>
                        <TouchableOpacity
                          style={styles.carouselCtaBtn}
                          onPress={() => handleNavigate(item.action)}
                          activeOpacity={0.85}
                        >
                          <Text style={styles.carouselCtaText}>Pesan Paket</Text>
                          <Ionicons name="arrow-forward" size={14} color="#0F172A" />
                        </TouchableOpacity>

                        {/* Slide Navigation Arrows */}
                        <View style={styles.carouselArrows}>
                          <TouchableOpacity
                            style={styles.arrowBtn}
                            onPress={() => goToSlide(activeSlide - 1)}
                          >
                            <Ionicons name="chevron-back" size={16} color="#FFFFFF" />
                          </TouchableOpacity>
                          <TouchableOpacity
                            style={styles.arrowBtn}
                            onPress={() => goToSlide(activeSlide + 1)}
                          >
                            <Ionicons name="chevron-forward" size={16} color="#FFFFFF" />
                          </TouchableOpacity>
                        </View>
                      </View>
                    </View>
                  </View>
                ))}
              </ScrollView>
            </View>

            {/* Clickable Pagination Dots */}
            <View style={styles.dotsRow}>
              {CAROUSEL_ITEMS.map((item, index) => {
                const isActive = activeSlide === index;
                return (
                  <TouchableOpacity
                    key={item.id}
                    onPress={() => goToSlide(index)}
                    style={[styles.dot, isActive ? styles.dotActive : styles.dotIdle]}
                  />
                );
              })}
            </View>
          </View>

          {/* Quick Menu Grid */}
          <View style={styles.quickMenuRow}>
            {QUICK_MENU.map((item) => (
              <AnimatedButton
                key={item.label}
                style={styles.quickMenuItem}
                onPress={() => handleNavigate(item.key)}
              >
                <View style={[styles.quickMenuIconBox, { backgroundColor: item.bg }]}>
                  <Ionicons name={item.icon as any} size={24} color={item.color} />
                </View>
                <Text style={styles.quickMenuLabel}>{item.label}</Text>
              </AnimatedButton>
            ))}
          </View>

          {/* Event Saya Section */}
          <View style={styles.sectionHeader}>
            <View>
              <Text style={styles.sectionTitle}>Event Saya</Text>
              <Text style={styles.sectionSub}>Status produksi & jadwal pemesanan terbaru</Text>
            </View>
            <TouchableOpacity
              style={styles.seeAllBtn}
              onPress={() => handleNavigate('EventSaya')}
            >
              <Text style={styles.seeAllText}>Lihat Semua</Text>
              <Ionicons name="chevron-forward" size={13} color="#F97316" />
            </TouchableOpacity>
          </View>

          {loading ? (
            <View style={styles.eventCard}>
              <Skeleton style={{ width: 84, height: 84, borderRadius: 16, marginRight: 14 }} />
              <View style={{ flex: 1, justifyContent: 'center' }}>
                <Skeleton style={{ width: '80%', height: 16, borderRadius: 6, marginBottom: 10 }} />
                <Skeleton style={{ width: '55%', height: 12, borderRadius: 5, marginBottom: 8 }} />
                <Skeleton style={{ width: '65%', height: 12, borderRadius: 5 }} />
              </View>
            </View>
          ) : latestEvent && latestStatus && latestLocation ? (
            <AnimatedButton
              style={styles.eventCard}
              onPress={() =>
                navigation.getParent()?.navigate('EventSaya', {
                  screen: 'DetailEventClient',
                  params: { eventId: latestEvent.id },
                })
              }
            >
              <Image
                source={{ uri: latestImageUri }}
                style={styles.eventThumb}
                resizeMode="cover"
              />
              <View style={{ flex: 1 }}>
                <View style={styles.eventHeaderRow}>
                  <Text style={styles.eventTitle} numberOfLines={1}>
                    {latestEvent.name}
                  </Text>
                  <StatusBadge
                    label={latestStatus.clientLabel}
                    bg={latestStatus.bg}
                    text={latestStatus.text}
                  />
                </View>

                <View style={styles.eventMetaRow}>
                  <Ionicons name="calendar-outline" size={13} color="#64748B" />
                  <Text style={styles.eventMetaText}>{formatDate(latestEvent.event_date)}</Text>
                </View>

                <View style={[styles.eventMetaRow, { marginBottom: 10 }]}>
                  <Ionicons name="location-outline" size={13} color="#64748B" />
                  <Text style={styles.eventMetaText} numberOfLines={1}>
                    {latestLocation.venue}
                  </Text>
                </View>

                <View style={styles.progressRow}>
                  <View style={{ flex: 1 }}>
                    <ProgressBar progress={latestStatus.progress} color="#F97316" />
                  </View>
                  <Text style={styles.progressText}>{latestStatus.progress}%</Text>
                </View>
              </View>
            </AnimatedButton>
          ) : (
            <View style={{ marginBottom: 20 }}>
              <EmptyState
                icon="calendar-outline"
                title="Belum ada event aktif"
                description="Mulai pesan peralatan & paket produksi event pertama Anda."
              />
            </View>
          )}

          {/* Penawaran Spesial Section */}
          <View style={styles.sectionHeader}>
            <View>
              <Text style={styles.sectionTitle}>Penawaran Spesial</Text>
              <Text style={styles.sectionSub}>Diskon paket bundling & prioritas kunci jadwal</Text>
            </View>
            <TouchableOpacity style={styles.seeAllBtn} onPress={() => setShowPromoModal(true)}>
              <Text style={styles.seeAllText}>Lihat Semua</Text>
              <Ionicons name="chevron-forward" size={13} color="#F97316" />
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={styles.promoCard}
            activeOpacity={0.88}
            onPress={() => setShowPromoModal(true)}
          >
            <View style={styles.promoIconBox}>
              <Ionicons name="pricetag" size={22} color="#F97316" />
            </View>
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 3 }}>
                <Text style={styles.promoEyebrow}>VOUCHER AKTIF</Text>
                <View style={styles.promoDiscountPill}>
                  <Text style={styles.promoDiscountText}>Hemat Rp 500rb</Text>
                </View>
              </View>
              <Text style={styles.promoTitle}>Paket Lengkap Wedding & Gala</Text>
              <Text style={styles.promoDesc} numberOfLines={2}>
                Otomatis memotong Rp 500.000 untuk transaksi di atas Rp 10.000.000 dengan proteksi jadwal Pessimistic Locking.
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#F97316" />
          </TouchableOpacity>
        </ScrollView>
      </View>

      {/* ── Galeri Portofolio Modal ───────────────────────────────────────────── */}
      <PremiumModal
        visible={showGalleryModal}
        onClose={() => setShowGalleryModal(false)}
        title="Galeri Portofolio FND Production"
        maxHeight="85%"
      >
        <ScrollView
          style={{ paddingHorizontal: 20, paddingTop: 12 }}
          showsVerticalScrollIndicator={false}
        >
          <Text style={{ fontSize: 12.5, color: '#64748B', marginBottom: 14, lineHeight: 18 }}>
            Dokumentasi hasil instalasi panggung, tata cahaya, sound system, dan LED videotron tim PT Fortuna Nusa Dream.
          </Text>
          {GALLERY_ITEMS.map((g) => (
            <View key={g.id} style={styles.galleryCard}>
              <Image source={{ uri: g.image }} style={styles.galleryImage} resizeMode="cover" />
              <View style={{ padding: 14 }}>
                <View style={styles.galleryCategoryPill}>
                  <Text style={styles.galleryCategoryText}>{g.category}</Text>
                </View>
                <Text style={styles.galleryTitle}>{g.title}</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
                  <Ionicons name="location-outline" size={13} color="#64748B" />
                  <Text style={{ fontSize: 12, color: '#64748B', marginLeft: 4 }}>{g.venue}</Text>
                </View>
                <Text style={styles.gallerySpecs}>{g.specs}</Text>
                <TouchableOpacity
                  style={styles.galleryActionBtn}
                  onPress={() => {
                    setShowGalleryModal(false);
                    handleNavigate('Booking');
                  }}
                >
                  <Text style={styles.galleryActionText}>Pesan Setup Serupa</Text>
                  <Ionicons name="arrow-forward" size={14} color="#FFFFFF" />
                </TouchableOpacity>
              </View>
            </View>
          ))}
          <View style={{ height: 24 }} />
        </ScrollView>
      </PremiumModal>

      {/* ── Promo & Voucher Modal ─────────────────────────────────────────────── */}
      <PremiumModal
        visible={showPromoModal}
        onClose={() => setShowPromoModal(false)}
        title="Promo & Penawaran Spesial"
        maxHeight="82%"
      >
        <ScrollView
          style={{ paddingHorizontal: 20, paddingTop: 12 }}
          showsVerticalScrollIndicator={false}
        >
          {PROMO_ITEMS.map((p) => (
            <View key={p.id} style={styles.promoModalCard}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <View style={styles.promoDiscountPill}>
                  <Text style={styles.promoDiscountText}>{p.badge}</Text>
                </View>
                <View style={styles.promoCodeBox}>
                  <Ionicons name="ticket-outline" size={13} color="#0F172A" />
                  <Text style={styles.promoCodeText}>{p.code}</Text>
                </View>
              </View>
              <Text style={{ fontSize: 15, fontWeight: '800', color: '#0F172A', marginBottom: 4 }}>
                {p.title}
              </Text>
              <Text style={{ fontSize: 12.5, color: '#475569', lineHeight: 18, marginBottom: 10 }}>
                {p.desc}
              </Text>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 10, borderTopWidth: 1, borderTopColor: '#F1F5F9' }}>
                <Text style={{ fontSize: 11, color: '#94A3B8', fontWeight: '600' }}>{p.validUntil}</Text>
                <TouchableOpacity
                  style={styles.usePromoBtn}
                  onPress={() => {
                    setShowPromoModal(false);
                    Toast.show({
                      title: `Kode ${p.code} Diterapkan!`,
                      message: 'Silakan pilih peralatan dan tanggal event Anda.',
                      type: 'success',
                    });
                    handleNavigate('Booking');
                  }}
                >
                  <Text style={{ fontSize: 12, fontWeight: '800', color: '#FFFFFF' }}>Gunakan Promo</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}
          <View style={{ height: 24 }} />
        </ScrollView>
      </PremiumModal>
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
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  brandLogoImage: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(251, 191, 36, 0.35)',
  },
  brandLogoBadge: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: '#F97316',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandLogoText: {
    fontSize: 12,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: -0.5,
  },
  brandTitle: {
    fontSize: 13,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 1,
  },
  brandSubtitle: {
    fontSize: 9,
    fontWeight: '700',
    color: '#94A3B8',
    letterSpacing: 1.2,
    marginTop: 1,
  },
  notifBtn: {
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
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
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
  verifiedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(249,115,22,0.15)',
    borderWidth: 1,
    borderColor: 'rgba(249,115,22,0.35)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
  },
  verifiedText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#F97316',
  },
  summaryStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    borderRadius: 16,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  summaryItem: {
    flex: 1,
    alignItems: 'center',
  },
  summaryValue: {
    fontSize: 16,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  summaryLabel: {
    fontSize: 10.5,
    color: '#94A3B8',
    fontWeight: '600',
    marginTop: 2,
  },
  summaryDivider: {
    width: 1,
    height: 24,
    backgroundColor: 'rgba(255,255,255,0.12)',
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
    height: 188,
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
    justifyContent: 'space-between',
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
  carouselPriceTag: {
    fontSize: 11,
    fontWeight: '800',
    color: '#FDE68A',
  },
  carouselTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
  carouselSubtitle: {
    marginTop: 4,
    fontSize: 12,
    lineHeight: 17,
    color: 'rgba(255,255,255,0.9)',
    fontWeight: '500',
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
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 20,
  },
  carouselCtaText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0F172A',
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
    marginBottom: 22,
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
  eventCard: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 14,
    marginBottom: 22,
    elevation: 2,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
  },
  eventThumb: {
    width: 84,
    height: 84,
    borderRadius: 16,
    marginRight: 14,
    backgroundColor: '#E2E8F0',
  },
  eventHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  eventTitle: {
    flex: 1,
    marginRight: 8,
    fontSize: 14.5,
    fontWeight: '800',
    color: '#0F172A',
  },
  eventMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  eventMetaText: {
    marginLeft: 6,
    flex: 1,
    fontSize: 12,
    color: '#64748B',
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  progressText: {
    marginLeft: 8,
    fontSize: 11.5,
    fontWeight: '800',
    color: '#F97316',
  },
  promoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF7ED',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#FED7AA',
    padding: 16,
    marginBottom: 12,
  },
  promoIconBox: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: '#FFEDD5',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  promoEyebrow: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#EA580C',
    letterSpacing: 0.6,
  },
  promoDiscountPill: {
    backgroundColor: '#F97316',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  promoDiscountText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  promoTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0F172A',
  },
  promoDesc: {
    fontSize: 11.5,
    color: '#64748B',
    marginTop: 2,
    lineHeight: 16,
  },
  galleryCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
    marginBottom: 16,
  },
  galleryImage: {
    width: '100%',
    height: 170,
    backgroundColor: '#E2E8F0',
  },
  galleryCategoryPill: {
    alignSelf: 'flex-start',
    backgroundColor: '#FFF7ED',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    marginBottom: 6,
  },
  galleryCategoryText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#F97316',
  },
  galleryTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
  },
  gallerySpecs: {
    fontSize: 12,
    color: '#475569',
    marginTop: 8,
    backgroundColor: '#F8FAFC',
    padding: 10,
    borderRadius: 10,
  },
  galleryActionBtn: {
    marginTop: 12,
    backgroundColor: '#0F172A',
    borderRadius: 12,
    paddingVertical: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  galleryActionText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  promoModalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 16,
    marginBottom: 14,
  },
  promoCodeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  promoCodeText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: 0.5,
  },
  usePromoBtn: {
    backgroundColor: '#F97316',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
});
