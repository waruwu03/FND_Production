import React, { useMemo, useState, useCallback } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  TextInput,
  StyleSheet,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { api, getAssetUrl } from '../../services/api';
import { EmptyState } from '../../components/FndUi';
import { formatDate, getEventImage, getEventStatusMeta } from '../../utils/fnd';
import { AnimatedButton } from '../../components/AnimatedButton';

const FILTERS = ['Semua', 'Belum Dibaca'];

export const NotifikasiCrewScreen = ({ navigation }: any) => {
  const insets = useSafeAreaInsets();
  const [filter, setFilter] = useState('Semua');
  const [tasks, setTasks] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [readNotifs, setReadNotifs] = useState<string[]>([]);

  const fetchTasks = async () => {
    const response = await api.get('/events/assigned');
    if (response.data?.success) setTasks(response.data.data || []);
  };

  const loadReadNotifs = async () => {
    try {
      const stored = await AsyncStorage.getItem('crew_read_notifications');
      if (stored) setReadNotifs(JSON.parse(stored));
    } catch {}
  };

  const markAsRead = async (id: string) => {
    if (readNotifs.includes(id)) return;
    const updated = [...readNotifs, id];
    setReadNotifs(updated);
    try {
      await AsyncStorage.setItem('crew_read_notifications', JSON.stringify(updated));
    } catch {}
  };

  const markAllAsRead = async () => {
    const allIds = notifications.map((n) => n.id);
    setReadNotifs(allIds);
    try {
      await AsyncStorage.setItem('crew_read_notifications', JSON.stringify(allIds));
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

  const notifications = useMemo(() => {
    return tasks
      .map((task) => {
        const status = getEventStatusMeta(task.status);
        const sLower = String(task.status).toLowerCase();
        const isNew = sLower === 'pending' || sLower === 'survey' || sLower === 'deal';
        const isDone = sLower === 'selesai';
        const isCancel = sLower === 'cancel';

        let title = 'Update Status Tugas';
        let icon = 'calendar';
        let priorityColor = '#2563EB';
        let iconBg = '#EFF6FF';

        if (isNew) {
          title = 'Tugas Baru Ditugaskan';
          icon = 'briefcase';
          priorityColor = '#F97316';
          iconBg = '#FFF7ED';
        } else if (isDone) {
          title = 'Tugas Selesai Diverifikasi';
          icon = 'checkmark-circle';
          priorityColor = '#059669';
          iconBg = '#ECFDF5';
        } else if (isCancel) {
          title = 'Tugas Dibatalkan';
          icon = 'close-circle';
          priorityColor = '#DC2626';
          iconBg = '#FEF2F2';
        }

        const thumb = getAssetUrl(getEventImage(task)) || getEventImage(task);

        return {
          id: `task-${task.id}-${task.status}`,
          title,
          desc: `Event "${task.name}" (${formatDate(task.event_date)}) saat ini berstatus ${status.label}. Ketuk untuk melihat detail SOP & lokasi.`,
          time: formatDate(task.updated_at || task.event_date),
          icon,
          iconBg,
          iconColor: priorityColor,
          thumb,
          event: task,
        };
      })
      .sort(
        (a, b) =>
          new Date(b.event.updated_at || b.event.event_date || Date.now()).getTime() -
          new Date(a.event.updated_at || a.event.event_date || Date.now()).getTime()
      );
  }, [tasks]);

  const mappedNotifications = notifications.map((n) => ({
    ...n,
    isRead: readNotifs.includes(n.id),
  }));

  const filtered = mappedNotifications.filter((item) => {
    const matchesSearch =
      item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.desc.toLowerCase().includes(searchQuery.toLowerCase());
    if (!matchesSearch) return false;
    if (filter === 'Belum Dibaca') return !item.isRead;
    return true;
  });

  const unreadCount = mappedNotifications.filter((n) => !n.isRead).length;

  return (
    <View style={styles.root}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <View style={styles.headerTopRow}>
          <TouchableOpacity
            onPress={() => navigation.getParent()?.openDrawer?.()}
            style={styles.iconBtn}
          >
            <Ionicons name="menu-outline" size={22} color="#FFFFFF" />
          </TouchableOpacity>
          <View style={{ alignItems: 'center' }}>
            <Text style={styles.headerTitle}>Notifikasi Kru</Text>
            <Text style={styles.headerSub}>
              {unreadCount > 0 ? `${unreadCount} pemberitahuan baru` : 'Semua telah dibaca'}
            </Text>
          </View>
          <View style={styles.iconBtn}>
            <Ionicons name="notifications" size={18} color="#F97316" />
            {unreadCount > 0 && <View style={styles.headerDot} />}
          </View>
        </View>

        {/* Search Input */}
        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={16} color="#94A3B8" />
          <TextInput
            placeholder="Cari nama event atau tugas..."
            placeholderTextColor="#94A3B8"
            style={styles.searchInput}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery ? (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={16} color="#94A3B8" />
            </TouchableOpacity>
          ) : null}
        </View>

        {/* Filter & Mark All Row */}
        <View style={styles.filterRow}>
          <View style={styles.segmentedControl}>
            {FILTERS.map((tab) => {
              const active = filter === tab;
              return (
                <TouchableOpacity
                  key={tab}
                  onPress={() => setFilter(tab)}
                  style={[styles.segmentBtn, active && styles.segmentBtnActive]}
                >
                  <Text style={[styles.segmentText, active && styles.segmentTextActive]}>
                    {tab}
                    {tab === 'Belum Dibaca' && unreadCount > 0 ? ` (${unreadCount})` : ''}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
          {unreadCount > 0 && (
            <TouchableOpacity onPress={markAllAsRead} style={styles.markAllBtn}>
              <Text style={styles.markAllText}>Tandai Dibaca</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Notification List */}
      <ScrollView
        style={{ flex: 1 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#F97316" />}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      >
        {filtered.length === 0 ? (
          <EmptyState
            icon="notifications-outline"
            title="Tidak ada notifikasi"
            description="Pemberitahuan penugasan baru dari Admin Operasional akan tampil di sini."
          />
        ) : (
          filtered.map((notif: any) => (
            <AnimatedButton
              key={notif.id}
              style={[styles.notifCard, !notif.isRead && styles.notifCardUnread]}
              onPress={() => {
                markAsRead(notif.id);
                if (notif.event) {
                  navigation.navigate('DetailTugas', { taskId: notif.event.id, event: notif.event });
                }
              }}
            >
              <View style={[styles.notifIconBox, { backgroundColor: notif.iconBg }]}>
                <Ionicons name={notif.icon as any} size={20} color={notif.iconColor} />
              </View>
              <View style={{ flex: 1 }}>
                <View style={styles.notifHeaderRow}>
                  <Text style={styles.notifTitle} numberOfLines={1}>
                    {notif.title}
                  </Text>
                  {!notif.isRead && <View style={styles.unreadDot} />}
                </View>
                <Text style={styles.notifDesc} numberOfLines={2}>
                  {notif.desc}
                </Text>
                <Text style={styles.notifTime}>{notif.time}</Text>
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
  header: {
    backgroundColor: '#0F172A',
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  headerDot: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#EF4444',
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  headerSub: {
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 1,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 42,
    marginBottom: 12,
  },
  searchInput: {
    flex: 1,
    marginLeft: 8,
    color: '#FFFFFF',
    fontSize: 12.5,
  },
  filterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  segmentedControl: {
    flexDirection: 'row',
    backgroundColor: 'rgba(0,0,0,0.25)',
    borderRadius: 12,
    padding: 3,
    flex: 1,
    maxWidth: 240,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 10,
    alignItems: 'center',
  },
  segmentBtnActive: {
    backgroundColor: '#FFFFFF',
  },
  segmentText: {
    fontSize: 11,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.65)',
  },
  segmentTextActive: {
    color: '#0F172A',
  },
  markAllBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  markAllText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#F97316',
  },
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 32,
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
  },
  notifCardUnread: {
    backgroundColor: '#FFFBF7',
    borderColor: '#FED7AA',
  },
  notifIconBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  notifHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  notifTitle: {
    flex: 1,
    marginRight: 8,
    fontSize: 13.5,
    fontWeight: '800',
    color: '#0F172A',
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#F97316',
  },
  notifDesc: {
    marginTop: 3,
    fontSize: 12,
    lineHeight: 17,
    color: '#64748B',
  },
  notifTime: {
    marginTop: 6,
    fontSize: 10.5,
    fontWeight: '700',
    color: '#94A3B8',
  },
  notifThumb: {
    width: 48,
    height: 48,
    borderRadius: 12,
    marginLeft: 10,
    backgroundColor: '#E2E8F0',
  },
});
