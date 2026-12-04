/**
 * smartAllocation.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Decision engine untuk kondisi abnormal pada penjadwalan event & inventaris:
 *   1. Prediksi Jarak (Haversine Formula) dari alamat/koordinat venue.
 *   2. Prediksi Waktu Tempuh & Bongkar-Pasang (mempertimbangkan jarak, luas venue, jumlah unit).
 *   3. Interval Scheduling (Spatio-Temporal Feasibility) untuk menentukan apakah
 *      peralatan dari event sebelumnya bisa di-estafet (dilempar) ke event berikutnya.
 *   4. Graceful Degradation (Pinjam/Sub-sewa Vendor) bila stok internal tidak mencukupi
 *      dan estafet tidak memungkinkan, agar pesanan tetap diterima dengan catatan.
 */

const LOCATION_COORDINATES = [
  { keywords: ['senayan', 'mulia', 'gbk', 'jakarta pusat', 'sudirman', 'thamrin', 'monas', 'gambir'], lat: -6.2185, lng: 106.8026, label: 'Jakarta Pusat / Senayan' },
  { keywords: ['kemayoran', 'jiexpo', 'sunter', 'kelapa gading', 'jakarta utara', 'ancol', 'pluit'], lat: -6.1487, lng: 106.8466, label: 'Jakarta Utara / Kemayoran' },
  { keywords: ['kuningan', 'kemang', 'pondok indah', 'scbd', 'jakarta selatan', 'tebet', 'blok m', 'cilandak'], lat: -6.2615, lng: 106.8106, label: 'Jakarta Selatan' },
  { keywords: ['puri', 'kebon jeruk', 'grogol', 'jakarta barat', 'slipi', 'cengkareng'], lat: -6.1674, lng: 106.7637, label: 'Jakarta Barat' },
  { keywords: ['cawang', 'rawamangun', 'jakarta timur', 'tmii', 'halim', 'cakung'], lat: -6.2250, lng: 106.9004, label: 'Jakarta Timur' },
  { keywords: ['bsd', 'serpong', 'ice bsd', 'alam sutera', 'tangerang selatan', 'bintaro'], lat: -6.3006, lng: 106.6366, label: 'BSD / Tangerang Selatan' },
  { keywords: ['tangerang', 'karawaci', 'cikokol'], lat: -6.1783, lng: 106.6319, label: 'Tangerang' },
  { keywords: ['bekasi', 'summarecon bekasi', 'cikarang'], lat: -6.2383, lng: 106.9756, label: 'Bekasi' },
  { keywords: ['depok', 'margonda', 'ui'], lat: -6.4025, lng: 106.7942, label: 'Depok' },
  { keywords: ['bogor', 'sentul', 'cibinong'], lat: -6.5971, lng: 106.8060, label: 'Bogor / Sentul' },
  { keywords: ['bandung', 'trans luxury', 'dago', 'pasteur'], lat: -6.9175, lng: 107.6191, label: 'Bandung' },
  { keywords: ['jakarta'], lat: -6.2088, lng: 106.8456, label: 'Jakarta' },
]

export const MAX_RELAY_DISTANCE_KM = 15

/**
 * Mengembalikan koordinat (latitude, longitude) eksplisit jika tersedia,
 * atau memprediksi koordinat dari teks alamat/lokasi.
 */
export function resolveCoordinates(locationText = '', explicitLat = null, explicitLng = null) {
  const latNum = explicitLat !== null && explicitLat !== '' && explicitLat !== undefined ? Number(explicitLat) : NaN
  const lngNum = explicitLng !== null && explicitLng !== '' && explicitLng !== undefined ? Number(explicitLng) : NaN

  if (Number.isFinite(latNum) && Number.isFinite(lngNum) && (latNum !== 0 || lngNum !== 0)) {
    return { lat: latNum, lng: lngNum, source: 'explicit' }
  }

  const normalized = String(locationText || '').toLowerCase()
  for (const entry of LOCATION_COORDINATES) {
    if (entry.keywords.some((kw) => normalized.includes(kw))) {
      return { lat: entry.lat, lng: entry.lng, source: 'predicted', matchedArea: entry.label }
    }
  }
  return null
}

/**
 * Menghitung jarak great-circle (km) antara dua koordinat menggunakan Haversine Formula.
 */
export function haversineDistanceKm(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180
  const R = 6371
  const dLat = toRad(lat2 - lat1)
  const dLng = toRad(lng2 - lng1)
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return Math.round(R * c * 100) / 100
}

/**
 * Mengubah string 'HH:MM' menjadi menit sejak 00:00. Mengembalikan null jika tidak valid.
 */
export function timeToMinutes(timeStr) {
  if (!timeStr || typeof timeStr !== 'string') return null
  const match = timeStr.trim().match(/^(\d{1,2}):(\d{2})/)
  if (!match) return null
  const hours = Number(match[1])
  const mins = Number(match[2])
  if (hours < 0 || hours > 23 || mins < 0 || mins > 59) return null
  return hours * 60 + mins
}

/**
 * Memprediksi durasi bongkar, perjalanan, dan pasang ulang antar-event.
 * Mempertimbangkan jarak (km), jumlah unit alat, dan luas venue (m2).
 */
export function estimateLogisticsAndTurnaround({ distanceKm = 0, unitCount = 1, venueAreaM2 = 200 }) {
  const area = Number(venueAreaM2) > 0 ? Number(venueAreaM2) : 200
  const units = Math.max(1, Number(unitCount) || 1)

  // Kecepatan rata-rata mobil boks di perkotaan 25 km/jam, faktor kepadatan 1.3x, buffer parkir/loading 15 menit
  const rawDriveMinutes = (distanceKm / 25) * 60 * 1.3
  const travelMinutes = Math.round(rawDriveMinutes + 15)

  // Faktor luas venue: <=200m2 (+10 mnt), 201-500m2 (+15 mnt), >500m2 (+25 mnt)
  const areaFactor = area > 500 ? 25 : area > 200 ? 15 : 10
  const teardownMinutes = Math.max(15, units * 4 + areaFactor)
  const setupMinutes = Math.max(15, units * 4 + areaFactor)
  const requiredGapMinutes = teardownMinutes + travelMinutes + setupMinutes

  return {
    distanceKm,
    travelMinutes,
    teardownMinutes,
    setupMinutes,
    requiredGapMinutes,
  }
}

/**
 * Mengevaluasi strategi alokasi cerdas untuk satu item peralatan ketika stok internal tidak mencukupi.
 * Urutan prioritas:
 *   1. Ambil stok internal yang masih tersisa pada tanggal tersebut.
 *   2. Jika masih kurang, cek event lain di tanggal yang sama apakah alatnya bisa di-estafet
 *      (jarak <= MAX_RELAY_DISTANCE_KM & selisih waktu >= requiredGapMinutes).
 *   3. Jika masih ada kekurangan, catat sebagai kebutuhan Pinjam / Sub-sewa Vendor Eksternal.
 */
export function evaluateItemAllocation({
  equipment,
  requestedQty,
  remainingInternal,
  sameDateAllocations = [],
  targetEvent = {},
}) {
  const safeRemaining = Math.max(0, Number(remainingInternal) || 0)
  const internalQty = Math.min(requestedQty, safeRemaining)
  let deficit = requestedQty - internalQty

  if (deficit <= 0) {
    return {
      equipmentId: Number(equipment.id),
      equipmentName: equipment.name,
      requestedQty,
      internalQty,
      relayQty: 0,
      vendorQty: 0,
      sourceType: 'internal',
      relayFromEventId: null,
      relayDetails: null,
      note: `Stok internal mencukupi (${internalQty} unit dari gudang).`,
    }
  }

  const targetCoords = resolveCoordinates(targetEvent.location, targetEvent.latitude, targetEvent.longitude)
  const targetStartMin = timeToMinutes(targetEvent.startTime)

  let relayQty = 0
  let relayFromEventId = null
  let relayDetails = null

  if (targetCoords && targetStartMin !== null) {
    for (const candidate of sameDateAllocations) {
      if (deficit <= 0) break
      const candidateEndMin = timeToMinutes(candidate.end_time)
      if (candidateEndMin === null) continue

      const candidateCoords = resolveCoordinates(candidate.location, candidate.latitude, candidate.longitude)
      if (!candidateCoords) continue

      const distanceKm = haversineDistanceKm(
        candidateCoords.lat,
        candidateCoords.lng,
        targetCoords.lat,
        targetCoords.lng
      )

      const transferableQty = Math.min(deficit, Number(candidate.quantity) || 0)
      if (transferableQty <= 0) continue

      const logistics = estimateLogisticsAndTurnaround({
        distanceKm,
        unitCount: transferableQty,
        venueAreaM2: Math.max(Number(candidate.venue_area_m2) || 200, Number(targetEvent.venueAreaM2) || 200),
      })

      const availableGapMinutes = targetStartMin - candidateEndMin
      if (distanceKm <= MAX_RELAY_DISTANCE_KM && availableGapMinutes >= logistics.requiredGapMinutes) {
        relayQty += transferableQty
        deficit -= transferableQty
        relayFromEventId = Number(candidate.event_id)
        relayDetails = {
          fromEventId: Number(candidate.event_id),
          fromEventName: candidate.event_name,
          fromEndTime: candidate.end_time,
          toStartTime: targetEvent.startTime,
          distanceKm,
          availableGapMinutes,
          ...logistics,
        }
        break
      }
    }
  }

  const vendorQty = deficit
  const parts = []
  if (internalQty > 0) parts.push(`${internalQty} unit internal`)
  if (relayQty > 0 && relayDetails) {
    parts.push(
      `${relayQty} unit estafet dari "${relayDetails.fromEventName}" (jarak ${relayDetails.distanceKm} km, jeda ${relayDetails.availableGapMinutes} mnt >= butuh ${relayDetails.requiredGapMinutes} mnt)`
    )
  }
  if (vendorQty > 0) {
    parts.push(`${vendorQty} unit pinjam/sub-sewa vendor`)
  }

  const sourceType = vendorQty > 0 ? 'vendor' : relayQty > 0 ? 'relay' : 'internal'

  return {
    equipmentId: Number(equipment.id),
    equipmentName: equipment.name,
    requestedQty,
    internalQty,
    relayQty,
    vendorQty,
    sourceType,
    relayFromEventId,
    relayDetails,
    note: parts.join(' + '),
  }
}
