/**
 * smartAllocation.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Evaluasi alokasi kapasitas peralatan berbasis tanggal & pencatatan sewa vendor:
 *   1. Alokasikan semaksimal mungkin dari sisa stok internal pada tanggal acara:
 *        internalQty = min(requestedQty, max(0, remainingInternal))
 *   2. Jika stok internal masih kurang dan mode pencatatan sewa vendor diaktifkan,
 *      catat kekurangan unit ke kolom `vendor_qty` agar stok gudang tetap >= 0
 *      (tanpa overbooking).
 */

/**
 * Mengevaluasi pemecahan alokasi antara gudang internal dan kebutuhan sewa vendor eksternal.
 *
 * @param {object} params
 * @param {{id:number|string, name:string}} params.equipment
 * @param {number} params.requestedQty
 * @param {number} params.remainingInternal
 * @returns {{equipmentId:number, equipmentName:string, requestedQty:number, internalQty:number, vendorQty:number, sourceType:'internal'|'vendor', note:string}}
 */
export function evaluateItemAllocation({
  equipment,
  requestedQty,
  remainingInternal,
}) {
  const safeRemaining = Math.max(0, Number(remainingInternal) || 0)
  const internalQty = Math.min(requestedQty, safeRemaining)
  const vendorQty = Math.max(0, requestedQty - internalQty)
  const sourceType = vendorQty > 0 ? 'vendor' : 'internal'

  let note = `Stok internal mencukupi (${internalQty} unit dari gudang).`
  if (vendorQty > 0) {
    const parts = []
    if (internalQty > 0) parts.push(`${internalQty} unit internal`)
    parts.push(`${vendorQty} unit perlu sewa vendor eksternal (vendor_qty = ${vendorQty})`)
    note = parts.join(' + ')
  }

  return {
    equipmentId: Number(equipment.id),
    equipmentName: equipment.name,
    requestedQty,
    internalQty,
    vendorQty,
    sourceType,
    note,
  }
}
