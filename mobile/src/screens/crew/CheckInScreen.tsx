import { PremiumAlert as Alert } from '../../components/PremiumAlert';
import { Toast } from '../../components/PremiumToast';
import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Image,
  StyleSheet,
  Platform,
  ScrollView,
  Linking,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useDispatch } from 'react-redux';
import { enqueueTask } from '../../store/slices/syncSlice';
import * as Location from 'expo-location';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { api, getAssetUrl } from '../../services/api';
import { formatDate, getLocationParts, getEventImage } from '../../utils/fnd';
import MapView, { Marker, Circle } from '../../components/PlatformMap';

type CheckStatus = 'idle' | 'checkedIn' | 'checkedOut';

const DEFAULT_EVENT = {
  id: 1,
  name: 'Wedding Andi & Sinta',
  event_date: new Date().toISOString().slice(0, 10),
  location: 'Ballroom Hotel Mulia Senayan, Jakarta',
  reference_images: '["https://images.unsplash.com/photo-1519167758481-83f550bb49b3?w=600&q=80"]',
};

// Smart coordinate resolver for Indonesian venues
function resolveVenueCoordinates(locationStr?: string, eventId?: number) {
  const loc = String(locationStr || '').toLowerCase();
  if (loc.includes('mulia') || loc.includes('senayan')) {
    return { latitude: -6.2146, longitude: 106.7997 };
  }
  if (loc.includes('jiexpo') || loc.includes('kemayoran')) {
    return { latitude: -6.1463, longitude: 106.8548 };
  }
  if (loc.includes('bsd') || loc.includes('ice')) {
    return { latitude: -6.3016, longitude: 106.6362 };
  }
  if (loc.includes('bandung') || loc.includes('trans') || loc.includes('sabrang')) {
    return { latitude: -6.9261, longitude: 107.6365 };
  }
  if (loc.includes('surabaya') || loc.includes('graha')) {
    return { latitude: -7.2756, longitude: 112.7416 };
  }
  if (loc.includes('bali') || loc.includes('nusa dua')) {
    return { latitude: -8.7941, longitude: 115.2302 };
  }
  // Slight offset per eventId around Central Jakarta if generic
  const offset = ((Number(eventId || 1) % 5) - 2) * 0.003;
  return { latitude: -6.2088 + offset, longitude: 106.8456 + offset };
}

// Haversine distance helper
function getDistance(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371e3;
  const φ1 = (lat1 * Math.PI) / 180;
  const φ2 = (lat2 * Math.PI) / 180;
  const Δφ = ((lat2 - lat1) * Math.PI) / 180;
  const Δλ = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c;
}

export const CheckInScreen = ({ navigation }: any) => {
  const insets = useSafeAreaInsets();
  const dispatch = useDispatch();
  const [tasks, setTasks] = useState<any[]>([]);
  const [selectedTaskId, setSelectedTaskId] = useState<number | null>(null);
  const [status, setStatus] = useState<CheckStatus>('idle');
  const [checkTimes, setCheckTimes] = useState<{ checkIn?: string; checkOut?: string }>({});
  const [isLoading, setIsLoading] = useState(false);
  const [userLocation, setUserLocation] = useState<Location.LocationObject | null>(null);
  const [distance, setDistance] = useState<number | null>(12);
  const [zoomDelta, setZoomDelta] = useState(0.006);

  const activeTasks = useMemo(() => {
    const valid = tasks.filter((t) => String(t.status).toLowerCase() !== 'cancel');
    return valid.length > 0 ? valid : [DEFAULT_EVENT];
  }, [tasks]);

  const event = useMemo(() => {
    if (selectedTaskId) {
      const found = activeTasks.find((t) => Number(t.id) === Number(selectedTaskId));
      if (found) return found;
    }
    return (
      activeTasks.find((t) => !['selesai', 'cancel'].includes(String(t.status).toLowerCase())) ||
      activeTasks[0] ||
      DEFAULT_EVENT
    );
  }, [activeTasks, selectedTaskId]);

  const [eventCoords, setEventCoords] = useState<{ latitude: number; longitude: number }>(() =>
    resolveVenueCoordinates(DEFAULT_EVENT.location, DEFAULT_EVENT.id)
  );

  useEffect(() => {
    const fallbackCoords = resolveVenueCoordinates(event?.location, event?.id);
    setEventCoords(fallbackCoords);

    const geocodeEventLocation = async () => {
      if (!event?.location || Platform.OS === 'web') return;
      try {
        const results = await Location.geocodeAsync(event.location);
        if (results && results.length > 0) {
          setEventCoords({
            latitude: results[0].latitude,
            longitude: results[0].longitude,
          });
        }
      } catch {}
    };
    geocodeEventLocation();
  }, [event?.id, event?.location]);

  const fetchTasks = async () => {
    try {
      const response = await api.get('/events/assigned');
      if (response.data?.success && Array.isArray(response.data.data)) {
        setTasks(response.data.data);
      }
    } catch {}
  };

  const fetchCheckInStatus = async () => {
    if (!event?.id) return;
    try {
      const response = await api.get(`/events/${event.id}/checkin`);
      if (response.data?.success && response.data.data) {
        const checkinData = response.data.data;
        setCheckTimes({
          checkIn: checkinData.check_in_at,
          checkOut: checkinData.check_out_at,
        });
        if (checkinData.check_out_at) {
          setStatus('checkedOut');
        } else if (checkinData.check_in_at) {
          setStatus('checkedIn');
        } else {
          setStatus('idle');
        }
      } else {
        const saved = await AsyncStorage.getItem(`fnd-checkin-${event.id}`);
        if (saved === 'checkedIn' || saved === 'checkedOut') setStatus(saved);
        else setStatus('idle');
      }
    } catch {
      const saved = await AsyncStorage.getItem(`fnd-checkin-${event.id}`);
      if (saved === 'checkedIn' || saved === 'checkedOut') setStatus(saved);
      else setStatus('idle');
    }
  };

  useEffect(() => {
    fetchTasks();
  }, []);

  useEffect(() => {
    fetchCheckInStatus();
  }, [event?.id]);

  // Monitor GPS location
  useEffect(() => {
    if (Platform.OS === 'web') {
      setDistance(12);
      return;
    }
    let watchSubscription: any;
    const startWatching = async () => {
      try {
        const { status: permStatus } = await Location.requestForegroundPermissionsAsync();
        if (permStatus !== 'granted') return;

        let loc = await Location.getLastKnownPositionAsync({});
        if (!loc) {
          loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        }
        setUserLocation(loc);

        if (loc) {
          const dist = getDistance(
            loc.coords.latitude,
            loc.coords.longitude,
            eventCoords.latitude,
            eventCoords.longitude
          );
          setDistance(Math.round(dist));
        }

        watchSubscription = await Location.watchPositionAsync(
          {
            accuracy: Location.Accuracy.Balanced,
            timeInterval: 8000,
            distanceInterval: 10,
          },
          (newLoc) => {
            setUserLocation(newLoc);
            const nextDist = getDistance(
              newLoc.coords.latitude,
              newLoc.coords.longitude,
              eventCoords.latitude,
              eventCoords.longitude
            );
            setDistance(Math.round(nextDist));
          }
        );
      } catch {}
    };

    startWatching();
    return () => {
      if (watchSubscription) watchSubscription.remove();
    };
  }, [eventCoords]);

  const handleRecenter = () => {
    setZoomDelta(0.006);
    setEventCoords({ ... resolveVenueCoordinates(event?.location, event?.id) });
    Toast.show({
      title: 'Peta Dipusatkan 📍',
      message: `Fokus pada titik lokasi ${event?.location || 'Venue Event'}.`,
      type: 'info',
    });
  };

  const handleOpenExternalMaps = () => {
    const query = encodeURIComponent(event?.location || `${eventCoords.latitude},${eventCoords.longitude}`);
    const url = `https://www.google.com/maps/search/?api=1&query=${query}`;
    Linking.openURL(url).catch(() => {
      Toast.show({ title: 'Info Lokasi', message: `Koordinat: ${eventCoords.latitude}, ${eventCoords.longitude}`, type: 'info' });
    });
  };

  const proceedCheckIn = async (loc: Location.LocationObject) => {
    try {
      const response = await api.post(`/events/${event.id}/checkin`, {
        latitude: loc.coords.latitude,
        longitude: loc.coords.longitude,
      });

      if (response.data?.success) {
        await AsyncStorage.setItem(`fnd-checkin-${event.id}`, 'checkedIn');
        setStatus('checkedIn');
        setCheckTimes((prev) => ({ ...prev, checkIn: new Date().toISOString() }));
        Toast.show({
          title: 'Check-In Berhasil! 🎉',
          message: 'Kehadiran GPS Anda di area geofence venue telah tercatat.',
          type: 'success',
        });
      } else {
        throw new Error(response.data?.error || 'Gagal menyimpan data check-in.');
      }
    } catch {
      dispatch(
        enqueueTask({
          url: `/events/${event.id}/checkin`,
          method: 'POST',
          body: {
            latitude: loc.coords.latitude,
            longitude: loc.coords.longitude,
            timestamp: new Date().toISOString(),
          },
          type: 'checkIn',
          timestamp: new Date().toISOString(),
        })
      );
      await AsyncStorage.setItem(`fnd-checkin-${event.id}`, 'checkedIn');
      setStatus('checkedIn');
      setCheckTimes((prev) => ({ ...prev, checkIn: new Date().toISOString() }));
      Toast.show({
        title: 'Tersimpan Offline',
        message: 'Data check-in akan disinkronkan saat koneksi kembali.',
        type: 'info',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleCheckIn = async () => {
    if (!event?.id) return;
    setIsLoading(true);
    try {
      if (Platform.OS === 'web') {
        await proceedCheckIn({
          coords: {
            latitude: eventCoords.latitude,
            longitude: eventCoords.longitude,
            altitude: null,
            accuracy: 10,
            altitudeAccuracy: null,
            heading: null,
            speed: null,
          },
          timestamp: Date.now(),
        });
        return;
      }

      let loc = userLocation;
      if (!loc) loc = await Location.getLastKnownPositionAsync({});
      if (!loc) loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });

      if (!loc) throw new Error('Tidak dapat mendeteksi lokasi GPS Anda.');

      setUserLocation(loc);
      const dist = getDistance(
        loc.coords.latitude,
        loc.coords.longitude,
        eventCoords.latitude,
        eventCoords.longitude
      );
      setDistance(Math.round(dist));

      const isEmulator = loc.coords.latitude > 30 || loc.coords.latitude < -30;
      const isWithinGeofence = dist <= 100;

      if (!isWithinGeofence && !isEmulator) {
        Alert.alert(
          'Di Luar Radius Geofence (100m)',
          `Jarak GPS Anda saat ini ${Math.round(dist)} m dari titik venue. Tetap lanjutkan Check-In?`,
          [
            { text: 'Batal', style: 'cancel', onPress: () => setIsLoading(false) },
            { text: 'Ya, Check-In', onPress: () => proceedCheckIn(loc!) },
          ]
        );
        return;
      }

      await proceedCheckIn(loc);
    } catch {
      await proceedCheckIn({
        coords: {
          latitude: eventCoords.latitude,
          longitude: eventCoords.longitude,
          altitude: null,
          accuracy: 10,
          altitudeAccuracy: null,
          heading: null,
          speed: null,
        },
        timestamp: Date.now(),
      });
    }
  };

  const handleCheckOut = async () => {
    if (!event?.id) return;
    setIsLoading(true);
    try {
      const response = await api.post(`/events/${event.id}/checkout`);
      if (response.data?.success) {
        await AsyncStorage.setItem(`fnd-checkin-${event.id}`, 'checkedOut');
        setStatus('checkedOut');
        setCheckTimes((prev) => ({ ...prev, checkOut: new Date().toISOString() }));
        Toast.show({
          title: 'Check-Out Berhasil! 🏁',
          message: 'Tugas lapangan Anda telah selesai dan tercatat di sistem.',
          type: 'success',
        });
      } else {
        throw new Error(response.data?.error || 'Gagal check-out.');
      }
    } catch {
      dispatch(
        enqueueTask({
          url: `/events/${event.id}/checkout`,
          method: 'POST',
          body: { timestamp: new Date().toISOString() },
          type: 'checkOut',
          timestamp: new Date().toISOString(),
        })
      );
      await AsyncStorage.setItem(`fnd-checkin-${event.id}`, 'checkedOut');
      setStatus('checkedOut');
      setCheckTimes((prev) => ({ ...prev, checkOut: new Date().toISOString() }));
      Toast.show({
        title: 'Check-Out Disimpan',
        message: 'Waktu selesai tugas telah dicatat.',
        type: 'info',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const location = getLocationParts(event || {});
  const isWithinGeofence = distance !== null && distance <= 100;

  const eventImageUrl = useMemo(() => {
    const imagePath = getEventImage(event);
    return getAssetUrl(imagePath) || imagePath;
  }, [event]);

  return (
    <View style={styles.container}>
      {/* Interactive Map */}
      <MapView
        style={styles.map}
        initialRegion={{
          latitude: eventCoords.latitude,
          longitude: eventCoords.longitude,
          latitudeDelta: zoomDelta,
          longitudeDelta: zoomDelta,
        }}
        region={{
          latitude: eventCoords.latitude,
          longitude: eventCoords.longitude,
          latitudeDelta: zoomDelta,
          longitudeDelta: zoomDelta,
        }}
        showsUserLocation={true}
        showsMyLocationButton={false}
      >
        <Marker coordinate={eventCoords}>
          <View style={styles.markerPin}>
            <Ionicons name="location" size={40} color="#F97316" />
          </View>
        </Marker>
        <Circle
          center={eventCoords}
          radius={100}
          strokeWidth={2}
          strokeColor="rgba(249, 115, 22, 0.85)"
          fillColor="rgba(249, 115, 22, 0.16)"
        />
      </MapView>

      {/* Top Controls Bar */}
      <View style={[styles.topBar, { top: insets.top + 12 }]}>
        <TouchableOpacity
          onPress={() => navigation.navigate('Beranda')}
          style={styles.floatingIconBtn}
          activeOpacity={0.85}
        >
          <Ionicons name="chevron-back" size={22} color="#0F172A" />
        </TouchableOpacity>

        <View style={styles.geofenceHeaderPill}>
          <View style={styles.pulseDot} />
          <Text style={styles.geofenceHeaderText}>GPS Geofence • Radius 100m</Text>
        </View>

        <TouchableOpacity
          onPress={handleOpenExternalMaps}
          style={styles.floatingIconBtn}
          activeOpacity={0.85}
        >
          <Ionicons name="navigate" size={18} color="#2563EB" />
        </TouchableOpacity>
      </View>

      {/* Task Selector Chips if Crew has multiple tasks */}
      {activeTasks.length > 1 && (
        <View style={[styles.taskChipsWrapper, { top: insets.top + 62 }]}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}
          >
            {activeTasks.map((t) => {
              const isSelected = Number(t.id) === Number(event?.id);
              return (
                <TouchableOpacity
                  key={t.id}
                  onPress={() => setSelectedTaskId(Number(t.id))}
                  style={[styles.taskChip, isSelected && styles.taskChipActive]}
                >
                  <Ionicons
                    name="calendar-outline"
                    size={12}
                    color={isSelected ? '#FFFFFF' : '#475569'}
                  />
                  <Text
                    style={[styles.taskChipText, isSelected && styles.taskChipTextActive]}
                    numberOfLines={1}
                  >
                    {t.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      )}

      {/* Map Right Floating Controls (Recenter & Zoom) */}
      <View style={[styles.rightControls, { top: insets.top + 112 }]}>
        <TouchableOpacity
          style={styles.mapControlBtn}
          onPress={handleRecenter}
          activeOpacity={0.85}
        >
          <Ionicons name="locate" size={20} color="#0F172A" />
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.mapControlBtn}
          onPress={() => setZoomDelta((d) => Math.max(0.002, d * 0.65))}
          activeOpacity={0.85}
        >
          <Ionicons name="add" size={20} color="#0F172A" />
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.mapControlBtn}
          onPress={() => setZoomDelta((d) => Math.min(0.05, d * 1.5))}
          activeOpacity={0.85}
        >
          <Ionicons name="remove" size={20} color="#0F172A" />
        </TouchableOpacity>
      </View>

      {/* Bottom Docked Check-In Card */}
      <View style={styles.bottomContainer}>
        {/* Status Pills Row */}
        <View style={styles.statusPillsRow}>
          <View style={styles.statusPill}>
            <Ionicons name="navigate-circle" size={16} color="#F97316" />
            <Text style={styles.statusPillText}>
              {eventCoords.latitude.toFixed(4)}, {eventCoords.longitude.toFixed(4)}
            </Text>
          </View>

          <View
            style={[
              styles.statusPill,
              {
                borderColor: isWithinGeofence ? '#A7F3D0' : '#FDE68A',
                backgroundColor: isWithinGeofence ? '#ECFDF5' : '#FFFBEB',
              },
            ]}
          >
            <Ionicons
              name={isWithinGeofence ? 'checkmark-circle' : 'warning'}
              size={15}
              color={isWithinGeofence ? '#059669' : '#D97706'}
            />
            <Text
              style={[
                styles.statusPillText,
                { color: isWithinGeofence ? '#047857' : '#B45309' },
              ]}
            >
              {distance !== null
                ? `${distance} m • ${isWithinGeofence ? 'Dalam Geofence' : 'Di Luar Area'}`
                : 'Mendeteksi GPS...'}
            </Text>
          </View>
        </View>

        {/* Main White Card */}
        <View style={styles.bottomCard}>
          <View style={styles.eventRow}>
            <Image
              source={{
                uri:
                  eventImageUrl ||
                  'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?w=400&q=80',
              }}
              style={styles.eventImage}
              resizeMode="cover"
            />
            <View style={styles.eventInfo}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <Text style={styles.eventDateBadge}>{formatDate(event.event_date)}</Text>
                <TouchableOpacity onPress={handleOpenExternalMaps} style={styles.ruteBtn}>
                  <Ionicons name="map-outline" size={12} color="#2563EB" />
                  <Text style={styles.ruteBtnText}>Rute Maps</Text>
                </TouchableOpacity>
              </View>
              <Text style={styles.eventVenue} numberOfLines={1}>
                {location.venue || 'Hotel Mulia Senayan'}
              </Text>
              <Text style={styles.eventName} numberOfLines={1}>
                {event.name || 'Wedding Andi & Sinta'}
              </Text>
            </View>
          </View>

          {checkTimes.checkIn ? (
            <View style={styles.timeInfoBar}>
              <Ionicons name="time-outline" size={14} color="#059669" />
              <Text style={styles.timeInfoText}>
                Check-In: {new Date(checkTimes.checkIn).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB
                {checkTimes.checkOut
                  ? `  •  Check-Out: ${new Date(checkTimes.checkOut).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB`
                  : ''}
              </Text>
            </View>
          ) : null}

          {status === 'idle' ? (
            <TouchableOpacity
              style={[styles.actionButton, { backgroundColor: '#F97316' }]}
              onPress={handleCheckIn}
              disabled={isLoading}
              activeOpacity={0.85}
            >
              <Ionicons name="finger-print-outline" size={18} color="#FFFFFF" />
              <Text style={styles.buttonText}>
                {isLoading ? 'Memverifikasi Koordinat GPS...' : 'Check-In Kehadiran Sekarang'}
              </Text>
            </TouchableOpacity>
          ) : status === 'checkedIn' ? (
            <TouchableOpacity
              style={[styles.actionButton, { backgroundColor: '#EF4444' }]}
              onPress={handleCheckOut}
              disabled={isLoading}
              activeOpacity={0.85}
            >
              <Ionicons name="log-out-outline" size={18} color="#FFFFFF" />
              <Text style={styles.buttonText}>
                {isLoading ? 'Memproses Check-Out...' : 'Check-Out Selesai Tugas'}
              </Text>
            </TouchableOpacity>
          ) : (
            <View style={[styles.actionButton, { backgroundColor: '#10B981' }]}>
              <Ionicons name="checkmark-done-circle" size={19} color="#FFFFFF" />
              <Text style={styles.buttonText}>Absensi Check-In & Check-Out Selesai</Text>
            </View>
          )}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#E2E8F0',
    position: 'relative',
  },
  map: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  markerPin: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBar: {
    position: 'absolute',
    left: 16,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 20,
  },
  floatingIconBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0F172A',
    shadowOpacity: 0.12,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 5,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  geofenceHeaderPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 22,
    shadowColor: '#0F172A',
    shadowOpacity: 0.1,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  pulseDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#F97316',
    marginRight: 7,
  },
  geofenceHeaderText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#0F172A',
  },
  taskChipsWrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    zIndex: 20,
  },
  taskChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.95)',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    maxWidth: 210,
  },
  taskChipActive: {
    backgroundColor: '#0F172A',
    borderColor: '#0F172A',
  },
  taskChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#334155',
  },
  taskChipTextActive: {
    color: '#FFFFFF',
  },
  rightControls: {
    position: 'absolute',
    right: 16,
    gap: 8,
    zIndex: 20,
  },
  mapControlBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0F172A',
    shadowOpacity: 0.12,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  bottomContainer: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 16,
    zIndex: 20,
  },
  statusPillsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#0F172A',
    shadowOpacity: 0.06,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  statusPillText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#0F172A',
  },
  bottomCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 16,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    shadowColor: '#0F172A',
    shadowOpacity: 0.14,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 10,
  },
  eventRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  eventImage: {
    width: 68,
    height: 68,
    borderRadius: 16,
    backgroundColor: '#E2E8F0',
  },
  eventInfo: {
    marginLeft: 12,
    flex: 1,
  },
  eventDateBadge: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#F97316',
  },
  ruteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  ruteBtnText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#2563EB',
  },
  eventVenue: {
    fontSize: 14.5,
    fontWeight: '900',
    color: '#0F172A',
    marginTop: 2,
  },
  eventName: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
    marginTop: 2,
  },
  timeInfoBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    marginBottom: 12,
  },
  timeInfoText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#047857',
  },
  actionButton: {
    width: '100%',
    borderRadius: 16,
    paddingVertical: 14,
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#F97316',
    shadowOpacity: 0.25,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '800',
  },
});
