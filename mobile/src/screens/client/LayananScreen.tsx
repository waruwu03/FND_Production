import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  TextInput,
  ActivityIndicator,
  RefreshControl,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { api, getAssetUrl } from '../../services/api';
import { EmptyState, FndHeader } from '../../components/FndUi';
import {
  buildServicesFromEquipment,
  formatCurrency,
  serviceCategories,
  ServiceItem,
} from '../../utils/fnd';

export const LayananScreen = ({ navigation }: any) => {
  const [activeCategory, setActiveCategory] = useState('Semua');
  const [search, setSearch] = useState('');
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchServices = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const response = await api.get('/equipment');
      setServices(buildServicesFromEquipment(response.data?.data || []));
    } catch {
      setServices(buildServicesFromEquipment([]));
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    fetchServices();
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchServices(true);
    setRefreshing(false);
  };

  const categories = useMemo(() => {
    const fromServices = Array.from(new Set(services.map((service) => service.category)));
    return serviceCategories.filter(
      (category) => category === 'Semua' || fromServices.includes(category)
    );
  }, [services]);

  const filtered = services.filter((service) => {
    const matchCategory = activeCategory === 'Semua' || service.category === activeCategory;
    const matchSearch =
      service.name.toLowerCase().includes(search.toLowerCase()) ||
      service.category.toLowerCase().includes(search.toLowerCase());
    return matchCategory && matchSearch;
  });

  const selectService = (service: ServiceItem) => {
    navigation.getParent()?.navigate('Booking', {
      screen: 'BookingHome',
      params: { selectedService: service },
    });
  };

  return (
    <View style={styles.root}>
      <FndHeader
        title="Katalog Peralatan & Layanan"
        subtitle="Pilih peralatan event berkualitas tinggi"
        dark
        onBack={() => navigation.goBack()}
      />

      {/* Search & Category Filter Header */}
      <View style={styles.topControls}>
        <View style={styles.searchBar}>
          <Ionicons name="search-outline" size={18} color="#64748B" />
          <TextInput
            style={styles.searchInput}
            placeholder="Cari sound system, lighting, videotron..."
            placeholderTextColor="#94A3B8"
            value={search}
            onChangeText={setSearch}
          />
          {search ? (
            <TouchableOpacity onPress={() => setSearch('')}>
              <Ionicons name="close-circle" size={18} color="#94A3B8" />
            </TouchableOpacity>
          ) : null}
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8, paddingTop: 12 }}
        >
          {categories.map((category) => {
            const active = activeCategory === category;
            return (
              <TouchableOpacity
                key={category}
                onPress={() => setActiveCategory(category)}
                style={[styles.categoryChip, active && styles.categoryChipActive]}
              >
                <Text style={[styles.categoryChipText, active && styles.categoryChipTextActive]}>
                  {category}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {loading ? (
        <View style={styles.loaderContainer}>
          <ActivityIndicator size="large" color="#F97316" />
        </View>
      ) : (
        <ScrollView
          style={{ flex: 1 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#F97316" />}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.gridContent}
        >
          {filtered.length === 0 ? (
            <EmptyState
              icon="construct-outline"
              title="Peralatan tidak ditemukan"
              description="Coba gunakan kata kunci pencarian atau kategori lain."
            />
          ) : (
            <View style={styles.gridWrap}>
              {filtered.map((service) => {
                const avail = Number(service.available ?? service.stock ?? 5);
                const imgUri = getAssetUrl(service.image) || service.image;
                return (
                  <TouchableOpacity
                    key={service.id}
                    style={styles.card}
                    activeOpacity={0.88}
                    onPress={() => selectService(service)}
                  >
                    <View style={styles.imageWrapper}>
                      <Image
                        source={{ uri: imgUri }}
                        style={styles.cardImage}
                        resizeMode="cover"
                      />
                      <View style={styles.categoryBadgeOverlay}>
                        <Text style={styles.categoryBadgeText}>{service.category}</Text>
                      </View>
                      <View
                        style={[
                          styles.stockBadgeOverlay,
                          { backgroundColor: avail > 0 ? 'rgba(16,185,129,0.92)' : 'rgba(239,68,68,0.92)' },
                        ]}
                      >
                        <Text style={styles.stockBadgeText}>
                          {avail > 0 ? `Stok: ${avail} unit` : 'Habis'}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.cardBody}>
                      <Text style={styles.cardTitle} numberOfLines={2}>
                        {service.name}
                      </Text>
                      <Text style={styles.cardDesc} numberOfLines={1}>
                        {service.description}
                      </Text>
                      <Text style={styles.cardPrice}>{formatCurrency(service.price)}</Text>

                      <View style={styles.bookBtn}>
                        <Text style={styles.bookBtnText}>Pilih & Booking</Text>
                        <Ionicons name="arrow-forward" size={13} color="#FFFFFF" />
                      </View>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}
        </ScrollView>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  topControls: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 44,
  },
  searchInput: {
    flex: 1,
    marginLeft: 8,
    fontSize: 13,
    color: '#0F172A',
  },
  categoryChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#F1F5F9',
  },
  categoryChipActive: {
    backgroundColor: '#0F172A',
  },
  categoryChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#475569',
  },
  categoryChipTextActive: {
    color: '#FFFFFF',
  },
  loaderContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gridContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 40,
  },
  gridWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  card: {
    width: '48.2%',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
    marginBottom: 14,
    elevation: 2,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
  },
  imageWrapper: {
    width: '100%',
    height: 132,
    backgroundColor: '#E2E8F0',
    position: 'relative',
  },
  cardImage: {
    width: '100%',
    height: '100%',
  },
  categoryBadgeOverlay: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: 'rgba(15, 23, 42, 0.8)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  categoryBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  stockBadgeOverlay: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  stockBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  cardBody: {
    padding: 12,
  },
  cardTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0F172A',
    minHeight: 34,
  },
  cardDesc: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  cardPrice: {
    fontSize: 13.5,
    fontWeight: '900',
    color: '#F97316',
    marginTop: 6,
    marginBottom: 10,
  },
  bookBtn: {
    backgroundColor: '#0F172A',
    borderRadius: 10,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  bookBtnText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#FFFFFF',
  },
});
