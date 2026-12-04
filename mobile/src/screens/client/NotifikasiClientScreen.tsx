import React, { useMemo, useState, useCallback } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  StyleSheet,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { api, getAssetUrl } from '../../services/api';
import { EmptyState, FndHeader } from '../../components/FndUi';
import { formatDate, getEventImage, getEventStatusMeta } from '../../utils/fnd';
import { AnimatedButton } from '../../components/AnimatedButton';

const FILTERS = ['Semua', 'Belum Dibaca', 'Booking', 'Pembayaran'];

export const NotifikasiClientScreen = ({ navigation }: any) => {
  const [filter, setFilter] = useState('Semua');
  const [events, setEvents] = useState<any[]>([]);
  const [serverNotifs, setServerNotifs] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [readNotifs, setReadNotifs] = useState<string[]>([]);

  const fetchData = async () => {
    const [eventsRes, notifRes] = await Promise.all([
      api.get('/events').catch(() => ({ data: { success: false, data: [] } })),
      api.get('/notifications').catch(() => ({ data: { success: false, data: [] } })),
    ]);
    if (eventsRes.data?.success) setEvents(eventsRes.data.data || []);
    if (notifRes.data?.success && Array.isArray(notifRes.data.data)) {
      setServerNotifs(notifRes.data.data);
    }
  };

  const loadReadNotifs = async () => {
    try {
      const stored = await AsyncStorage.getItem('client_read_notifications');
      if (stored) setReadNotifs(JSON.parse(stored));
    } catch {}
  };

  const markAsRead = async (id: string, serverId?: number) => {
    if (!readNotifs.includes(id)) {
      const updated = [...readNotifs, id];
      setReadNotifs(updated);
      try {
        await AsyncStorage.setItem('client_read_notifications', JSON.stringify(updated));
      } catch {}
    }
    if (serverId) {
      api.patch(`/notifications/${serverId}/read`).catch(() => null);
    }
  };

  const markAllAsRead = async () => {
    const allIds = notifications.map((n) => n.id);
    setReadNotifs(allIds);
    try {
      await AsyncStorage.setItem('client_read_notifications', JSON.stringify(allIds));
    } catch {}
    api.patch('/notifications/read-all').catch(() => null);
  };

  useFocusEffect(
    useCallback(() => {
      fetchData().catch(() => null);
      loadReadNotifs();
    }, [])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchData().catch(() => null);
    await loadReadNotifs();
    setRefreshing(false);
  };

  const notifications = useMemo(() => {
    const booking = events.map((event) => {
      const status = getEventStatusMeta(event.status);
      const isNew = String(event.status).toLowerCase() === 'pending';
      const thumb = getAssetUrl(getEventImage(event)) || getEventImage(event);
      return {
        id: `event-${event.id}-${event.status}`,
        category: 'Booking',
        title: isNew ? 'Booking Event Berhasil Dibuat' : `Status Event: ${status.clientLabel}`,
        desc: `Pemesanan "${event.name}" pada ${formatDate(event.event_date)} saat ini berstatus ${status.clientLabel}.`,
        time: formatDate(event.updated_at || event.event_date),
        icon: isNew ? 'calendar-outline' : 'Build-outline',
        iconName: isNew ? 'calendar' : 'checkmark-circle',
        iconBg: isNew ? '#FFF7ED' : '#EFF6FF',
        iconColor: isNew ? '#F97316' : '#2563EB',
        eventId: event.id,
        thumb,
        dateObj: new Date(event.updated_at || event.event_date || Date.now()),
      };
    });

    const payment = events
      .filter((event) => Number(event.paid_amount || 0) > 0)
      .map((event) => ({
        id: `payment-${event.id}-${event.paid_amount}`,
        category: 'Pembayaran',
        title: 'Pembayaran Terverifikasi',
        desc: `Pembayaran sebesar Rp ${Number(event.paid_amount).toLocaleString('id-ID')} untuk event "${event.name}" telah tercatat di sistem.`,
        time: formatDate(event.updated_at || event.event_date),
        iconName: 'wallet',
        iconBg: '#ECFDF5',
        iconColor: '#059669',
        eventId: event.id,
        thumb: getAssetUrl(getEventImage(event)) || getEventImage(event),
        dateObj: new Date(event.updated_at || event.event_date || Date.now()),
      }));

    const fromServer = serverNotifs.map((sn) => ({
      id: `srv-${sn.id}`,
      serverId: sn.id,
      category: sn.type?.includes('pay') ? 'Pembayaran' : 'Booking',
      title: sn.title || 'Notifikasi Sistem',
      desc: sn.message || '',
      time: formatDate(sn.created_at),
      iconName: 'notifications',
      iconBg: '#F5F3FF',
      iconColor: '#7C3AED',
      eventId: sn.event_id,
      thumb: null,
      forceRead: Boolean(sn.is_read),
      dateObj: new Date(sn.created_at || Date.now()),
    }));

    return [...fromServer, ...booking, ...payment].sort(
      (a, b) => b.dateObj.getTime() - a.dateObj.getTime()
    );
  }, [events, serverNotifs]);

  const mappedNotifications = notifications.map((n: any) => ({
    ...n,
    isRead: Boolean(n.forceRead || readNotifs.includes(n.id)),
  }));

  const filtered = mappedNotifications.filter((item) => {
    if (filter === 'Semua') return true;
    if (filter === 'Belum Dibaca') return !item.isRead;
    return item.category === filter;
  });

  const unreadCount = mappedNotifications.filter((n) => !n.isRead).length;

  return (
    <View style={styles.root}>
      <FndHeader
        title="Pusat Notifikasi"
        subtitle={unreadCount > 0 ? `${unreadCount} pesan belum dibaca` : 'Semua pesan telah dibaca'}
        dark
        onBack={() => navigation.goBack()}
      />

      <View style={styles.filterBar}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {FILTERS.map((item) => {
            const active = filter === item;
            return (
              <TouchableOpacity
                key={item}
                style={[styles.filterChip, active && styles.filterChipActive]}
                onPress={() => setFilter(item)}
              >
                <Text style={[styles.filterChipText, active && styles.filterChipTextActive]}>
                  {item}
                  {item === 'Belum Dibaca' && unreadCount > 0 ? ` (${unreadCount})` : ''}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {unreadCount > 0 && (
          <TouchableOpacity onPress={markAllAsRead} style={styles.markAllBtn}>
            <Ionicons name="checkmark-done" size={14} color="#EA580C" />
            <Text style={styles.markAllText}>Baca Semua</Text>
          </TouchableOpacity>
        )}
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#F97316" />}
      >
        {filtered.length === 0 ? (
          <View style={{ paddingTop: 24 }}>
            <EmptyState
              icon="notifications-outline"
              title="Belum ada notifikasi"
              description="Pembaruan status booking dan konfirmasi pembayaran akan muncul di sini."
            />
          </View>
        ) : (
          filtered.map((notif: any) => (
            <AnimatedButton
              key={notif.id}
              style={[styles.notifCard, !notif.isRead && styles.notifCardUnread]}
              onPress={() => {
                markAsRead(notif.id, notif.serverId);
                if (notif.eventId) {
                  navigation.getParent()?.navigate('EventSaya', {
                    screen: 'DetailEventClient',
                    params: { eventId: notif.eventId },
                  });
                }
              }}
            >
              <View style={[styles.iconBox, { backgroundColor: notif.iconBg }]}>
                <Ionicons name={notif.iconName as any} size={20} color={notif.iconColor} />
              </View>

              <View style={{ flex: 1 }}>
                <View style={styles.cardTopRow}>
                  <View style={styles.categoryBadge}>
                    <Text style={[styles.categoryText, { color: notif.iconColor }]}>{notif.category}</Text>
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Text style={styles.timeText}>{notif.time}</Text>
                    {!notif.isRead && <View style={styles.unreadDot} />}
                  </View>
                </View>

                <Text style={styles.notifTitle} numberOfLines={1}>
                  {notif.title}
                </Text>
                <Text style={styles.notifDesc} numberOfLines={2}>
                  {notif.desc}
                </Text>
              </View>

              {notif.thumb ? (
                <Image source={{ uri: notif.thumb }} style={styles.notifThumb} resizeMode="cover" />
              ) : null}
            </AnimatedButton>
          ))
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  filterBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#F1F5F9',
  },
  filterChipActive: {
    backgroundColor: '#0F172A',
  },
  filterChipText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#64748B',
  },
  filterChipTextActive: {
    color: '#FFFFFF',
  },
  markAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginLeft: 10,
    backgroundColor: '#FFF7ED',
    borderWidth: 1,
    borderColor: '#FED7AA',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 16,
  },
  markAllText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#EA580C',
  },
  listContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 40,
  },
  notifCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 14,
    marginBottom: 12,
    shadowColor: '#0F172A',
    shadowOpacity: 0.03,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 1,
  },
  notifCardUnread: {
    backgroundColor: '#FFFBF7',
    borderColor: '#FED7AA',
    elevation: 2,
  },
  iconBox: {
    width: 46,
    height: 46,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  categoryBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: '#F8FAFC',
  },
  categoryText: {
    fontSize: 9.5,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  timeText: {
    fontSize: 10.5,
    fontWeight: '600',
    color: '#94A3B8',
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#F97316',
  },
  notifTitle: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#0F172A',
  },
  notifDesc: {
    marginTop: 2,
    fontSize: 12,
    lineHeight: 17,
    color: '#64748B',
  },
  notifThumb: {
    width: 48,
    height: 48,
    borderRadius: 12,
    marginLeft: 10,
    backgroundColor: '#E2E8F0',
  },
});
