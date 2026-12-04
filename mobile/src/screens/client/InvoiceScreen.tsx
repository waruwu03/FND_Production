import { PremiumAlert as Alert } from '../../components/PremiumAlert';
import { Toast } from '../../components/PremiumToast';
import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  Modal,
  StyleSheet,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { api, uploadFormData } from '../../services/api';
import { EmptyState, FndHeader, StatusBadge } from '../../components/FndUi';
import { formatCurrency, formatDate } from '../../utils/fnd';

const TABS = ['Belum Lunas', 'Lunas'];

export const InvoiceScreen = ({ navigation }: any) => {
  const [activeTab, setActiveTab] = useState('Belum Lunas');
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const [selectedInvoiceToPay, setSelectedInvoiceToPay] = useState<any | null>(null);

  const fetchInvoices = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const response = await api.get('/events');
      if (response.data?.success) {
        const baseEvents = response.data.data || [];
        const details = await Promise.all(
          baseEvents.map((event: any) =>
            api
              .get(`/events/${event.id}`)
              .then((res) => res.data?.data || event)
              .catch(() => event)
          )
        );
        setEvents(details);
      }
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.error || error.message || 'Gagal memuat invoice');
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    fetchInvoices();
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchInvoices(true);
    setRefreshing(false);
  };

  const invoices = useMemo(() => {
    return events
      .map((event) => {
        const total = Number(event.total_amount || 0);
        const paid = Number(event.paid_amount || 0);
        const payment =
          (event.payments || []).find((item: any) => item.status !== 'paid') || event.payments?.[0];
        const isPaid = total > 0 && paid >= total;
        return {
          id: `INV-${String(event.id).padStart(5, '0')}`,
          eventId: event.id,
          eventName: event.name,
          date: event.event_date,
          amount: total,
          paid,
          remaining: Math.max(total - paid, 0),
          status: isPaid ? 'Lunas' : 'Belum Lunas',
          paymentId: payment?.id,
          paymentStatus: payment?.status,
        };
      })
      .filter((invoice) => invoice.status === activeTab);
  }, [events, activeTab]);

  const copyAccount = (bank: string, acc: string) => {
    if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(acc.replace(/\s+/g, '')).catch(() => {});
    }
    Toast.show({
      title: `Nomor Rekening ${bank} Disalin`,
      message: `${acc} a.n PT Fortuna Nusa Dream`,
      type: 'success',
    });
  };

  const uploadProof = async (invoice: any) => {
    if (!invoice.paymentId) {
      Alert.alert(
        'Menunggu Item Tagihan Admin',
        'Admin akan mengaktifkan item tagihan DP/Pelunasan setelah verifikasi jadwal selesai.'
      );
      return;
    }

    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Izin Ditolak', 'Aplikasi memerlukan akses galeri untuk memilih bukti pembayaran.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.75,
    });

    if (result.canceled || !result.assets[0]) return;

    const asset = result.assets[0];
    const formData = new FormData();
    const fileName = asset.fileName || `payment-proof-${invoice.paymentId}.jpg`;
    const mimeType = asset.mimeType || 'image/jpeg';

    setUploadingId(invoice.id);
    setSelectedInvoiceToPay(null);
    try {
      if (Platform.OS === 'web') {
        const fetchResp = await fetch(asset.uri);
        const blob = await fetchResp.blob();
        const file = new File([blob], fileName, { type: mimeType });
        formData.append('proof', file);
      } else {
        formData.append('proof', {
          uri: asset.uri,
          name: fileName,
          type: mimeType,
        } as any);
      }

      await uploadFormData(`/payments/${invoice.paymentId}/upload-proof`, formData);
      Alert.alert(
        'Bukti Pembayaran Terkirim',
        'Bukti transfer berhasil diunggah. Admin FND Production akan segera melakukan verifikasi.'
      );
      await fetchInvoices(true);
    } catch (error: any) {
      Alert.alert('Upload Gagal', error.message || 'Terjadi kesalahan saat mengunggah bukti transfer.');
    } finally {
      setUploadingId(null);
    }
  };

  if (loading) {
    return (
      <View style={styles.loaderContainer}>
        <ActivityIndicator size="large" color="#F97316" />
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <FndHeader
        title="Tagihan & Invoice"
        subtitle="Kelola pembayaran DP & pelunasan event"
        dark
        onBack={() => navigation.getParent()?.navigate('Beranda')}
      />

      {/* Tabs */}
      <View style={styles.tabsRow}>
        {TABS.map((tab) => {
          const active = activeTab === tab;
          return (
            <TouchableOpacity
              key={tab}
              onPress={() => setActiveTab(tab)}
              style={[styles.tabBtn, active && styles.tabBtnActive]}
            >
              <Text style={[styles.tabBtnText, active && styles.tabBtnTextActive]}>{tab}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#F97316" />}
      >
        {invoices.length === 0 ? (
          <EmptyState
            icon="receipt-outline"
            title={`Tidak ada invoice ${activeTab.toLowerCase()}`}
            description="Tagihan pembayaran event Anda akan tercatat otomatis di halaman ini."
          />
        ) : (
          invoices.map((invoice) => {
            const paid = invoice.status === 'Lunas';
            return (
              <View key={invoice.id} style={styles.invoiceCard}>
                <View style={styles.cardHeader}>
                  <View style={{ flex: 1, marginRight: 8 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Ionicons name="document-text-outline" size={15} color="#F97316" />
                      <Text style={styles.invoiceIdText}>#{invoice.id}</Text>
                    </View>
                    <Text style={styles.eventNameText} numberOfLines={1}>
                      {invoice.eventName}
                    </Text>
                    <Text style={styles.dateText}>Jadwal Event: {formatDate(invoice.date)}</Text>
                  </View>
                  <StatusBadge
                    label={invoice.status}
                    bg={paid ? 'bg-emerald-100' : 'bg-red-100'}
                    text={paid ? 'text-emerald-700' : 'text-red-600'}
                  />
                </View>

                <View style={styles.amountBox}>
                  <View>
                    <Text style={styles.amountLabel}>Total Tagihan</Text>
                    <Text style={styles.amountTotal}>{formatCurrency(invoice.amount)}</Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={styles.amountLabel}>Terbayar</Text>
                    <Text style={[styles.amountPaid, { color: paid ? '#059669' : '#0F172A' }]}>
                      {formatCurrency(invoice.paid)}
                    </Text>
                  </View>
                </View>

                <View style={styles.actionRow}>
                  <TouchableOpacity
                    style={styles.detailBtn}
                    onPress={() =>
                      navigation.navigate('EventSaya', {
                        screen: 'DetailEventClient',
                        params: { eventId: invoice.eventId },
                      })
                    }
                  >
                    <Ionicons name="eye-outline" size={16} color="#0F172A" />
                    <Text style={styles.detailBtnText}>Rincian</Text>
                  </TouchableOpacity>

                  {paid ? (
                    <View style={styles.paidStampBtn}>
                      <Ionicons name="checkmark-circle" size={16} color="#059669" />
                      <Text style={styles.paidStampText}>Lunas Terverifikasi</Text>
                    </View>
                  ) : (
                    <TouchableOpacity
                      style={styles.payBtn}
                      onPress={() => setSelectedInvoiceToPay(invoice)}
                      disabled={uploadingId === invoice.id}
                    >
                      <Ionicons name="wallet-outline" size={16} color="#FFFFFF" />
                      <Text style={styles.payBtnText}>
                        {uploadingId === invoice.id ? 'Mengunggah...' : 'Bayar Tagihan'}
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            );
          })
        )}
      </ScrollView>

      {/* Payment Modal */}
      <Modal
        visible={!!selectedInvoiceToPay}
        animationType="slide"
        transparent
        onRequestClose={() => setSelectedInvoiceToPay(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalTitle}>Pembayaran Invoice</Text>
                <Text style={styles.modalSubtitle} numberOfLines={1}>
                  {selectedInvoiceToPay?.eventName}
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => setSelectedInvoiceToPay(null)}
                style={styles.closeBtn}
              >
                <Ionicons name="close" size={20} color="#0F172A" />
              </TouchableOpacity>
            </View>

            <View style={styles.totalPayBanner}>
              <Text style={styles.totalPayLabel}>Sisa Tagihan yang Harus Dibayar</Text>
              <Text style={styles.totalPayValue}>
                {selectedInvoiceToPay
                  ? formatCurrency(selectedInvoiceToPay.amount - selectedInvoiceToPay.paid)
                  : 'Rp 0'}
              </Text>
            </View>

            <Text style={styles.bankSectionTitle}>Transfer ke Rekening Resmi PT Fortuna Nusa Dream</Text>

            <View style={styles.bankCard}>
              <View style={styles.bankBadge}>
                <Text style={[styles.bankBadgeText, { color: '#1E40AF' }]}>BCA</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.bankNumber}>8732 1928 22</Text>
                <Text style={styles.bankOwner}>a.n PT Fortuna Nusa Dream</Text>
              </View>
              <TouchableOpacity
                style={styles.copyBtn}
                onPress={() => copyAccount('BCA', '8732 1928 22')}
              >
                <Ionicons name="copy-outline" size={15} color="#0F172A" />
                <Text style={styles.copyText}>Salin</Text>
              </TouchableOpacity>
            </View>

            <View style={[styles.bankCard, { marginBottom: 20 }]}>
              <View style={styles.bankBadge}>
                <Text style={[styles.bankBadgeText, { color: '#B45309' }]}>MANDIRI</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.bankNumber}>1420 0012 9932</Text>
                <Text style={styles.bankOwner}>a.n PT Fortuna Nusa Dream</Text>
              </View>
              <TouchableOpacity
                style={styles.copyBtn}
                onPress={() => copyAccount('Mandiri', '1420 0012 9932')}
              >
                <Ionicons name="copy-outline" size={15} color="#0F172A" />
                <Text style={styles.copyText}>Salin</Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              onPress={() => uploadProof(selectedInvoiceToPay)}
              style={styles.uploadCtaBtn}
            >
              <Ionicons name="cloud-upload-outline" size={20} color="#FFFFFF" />
              <Text style={styles.uploadCtaText}>Unggah Bukti Transfer</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setSelectedInvoiceToPay(null)}
              style={{ alignItems: 'center', paddingVertical: 12, marginTop: 4 }}
            >
              <Text style={{ fontSize: 13, fontWeight: '700', color: '#64748B' }}>Bayar Nanti</Text>
            </TouchableOpacity>
          </View>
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
  loaderContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  tabsRow: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 14,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    gap: 10,
  },
  tabBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 11,
    borderRadius: 14,
    backgroundColor: '#F1F5F9',
  },
  tabBtnActive: {
    backgroundColor: '#0F172A',
  },
  tabBtnText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#64748B',
  },
  tabBtnTextActive: {
    color: '#FFFFFF',
  },
  listContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 32,
  },
  invoiceCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 16,
    marginBottom: 14,
    elevation: 2,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  invoiceIdText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#F97316',
  },
  eventNameText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
    marginTop: 3,
  },
  dateText: {
    fontSize: 11.5,
    color: '#64748B',
    marginTop: 2,
  },
  amountBox: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    padding: 12,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  amountLabel: {
    fontSize: 11,
    color: '#64748B',
    fontWeight: '600',
  },
  amountTotal: {
    fontSize: 15,
    fontWeight: '900',
    color: '#0F172A',
    marginTop: 2,
  },
  amountPaid: {
    fontSize: 14,
    fontWeight: '800',
    marginTop: 2,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 10,
  },
  detailBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#F1F5F9',
    borderRadius: 12,
    paddingVertical: 11,
  },
  detailBtnText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#0F172A',
  },
  payBtn: {
    flex: 1.2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#F97316',
    borderRadius: 12,
    paddingVertical: 11,
  },
  payBtnText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  paidStampBtn: {
    flex: 1.2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#ECFDF5',
    borderRadius: 12,
    paddingVertical: 11,
  },
  paidStampText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#059669',
  },
  modalBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(15,23,42,0.65)',
  },
  modalSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 22,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: '#0F172A',
  },
  modalSubtitle: {
    fontSize: 12.5,
    color: '#64748B',
    marginTop: 2,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  totalPayBanner: {
    alignItems: 'center',
    backgroundColor: '#FFF7ED',
    borderWidth: 1,
    borderColor: '#FED7AA',
    borderRadius: 18,
    paddingVertical: 16,
    paddingHorizontal: 14,
    marginBottom: 18,
  },
  totalPayLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#EA580C',
  },
  totalPayValue: {
    fontSize: 24,
    fontWeight: '900',
    color: '#0F172A',
    marginTop: 4,
  },
  bankSectionTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#475569',
    marginBottom: 10,
  },
  bankCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 16,
    padding: 12,
    marginBottom: 10,
  },
  bankBadge: {
    width: 68,
    height: 38,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  bankBadgeText: {
    fontSize: 11,
    fontWeight: '900',
  },
  bankNumber: {
    fontSize: 14.5,
    fontWeight: '800',
    color: '#0F172A',
  },
  bankOwner: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 1,
  },
  copyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#E2E8F0',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  copyText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#0F172A',
  },
  uploadCtaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#0F172A',
    borderRadius: 16,
    paddingVertical: 15,
  },
  uploadCtaText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#FFFFFF',
  },
});
