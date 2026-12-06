/**
 * Booking Transaction Service — Varian A (Tanpa Pessimistic Locking / Baseline)
 *
 * File ini mengimplementasikan baseline alokasi inventaris TANPA klausa
 * SELECT ... FOR UPDATE pada transaksi database. Digunakan sebagai
 * pembanding (Varian A) pada pengujian konkurensi Skenario S1-S7 untuk
 * membuktikan kemunculan fenomena race condition (Read-Modify-Write)
 * dan overbooking ketika request paralel membaca sisa stok secara bersamaan.
 */

export async function createEventWithoutLocking(pool, params = {}) {
  const {
    clientId = 2,
    name,
    type = 'Corporate Event',
    eventDate,
    location,
    notes = null,
    totalAmount = 0,
    dpAmount = 0,
    discountPrice = 0,
    logisticsPrice = 0,
    referenceImages = [],
    equipment = [],
    crew = [],
    interleavingDelayMs = 15,
  } = params

  // Gunakan skipLock: true jika mockPool agar tidak diserialisasi oleh mutex Pessimistic Lock
  const connection = await pool.getConnection({ skipLock: true })

  try {
    await connection.beginTransaction()

    // 1. SELECT biasa TANPA klausa FOR UPDATE (Varian A)
    const equipMap = new Map()
    if (equipment.length > 0) {
      const equipmentIds = equipment.map((e) => Number(e.equipmentId)).filter(Boolean)
      if (equipmentIds.length > 0) {
        const sortedIds = [...new Set(equipmentIds)].sort((a, b) => a - b)
        const placeholders = sortedIds.map(() => '?').join(',')
        const [rows] = await connection.query(
          `SELECT id, name, total_stock, available_stock FROM equipment WHERE id IN (${placeholders})`,
          sortedIds
        )
        for (const r of rows) {
          equipMap.set(Number(r.id), r)
        }
      }
    }

    // 2. Hitung sisa kapasitas berbasis tanggal TANPA kunci eksklusif baris
    for (const item of equipment) {
      if (!item.equipmentId || !item.quantity) continue
      const eq = equipMap.get(Number(item.equipmentId))
      if (!eq) {
        await connection.rollback()
        return {
          success: false,
          type: 'EQUIPMENT_NOT_FOUND',
          error: `Peralatan dengan ID ${item.equipmentId} tidak ditemukan.`,
        }
      }

      const totalCapacity = Number(eq.total_stock) > 0 ? Number(eq.total_stock) : Number(eq.available_stock)
      if (totalCapacity < Number(item.quantity)) {
        await connection.rollback()
        return {
          success: false,
          type: 'INSUFFICIENT_STOCK',
          error: `Stok Tidak Cukup: "${eq.name}" memiliki kapasitas total ${totalCapacity} unit, diminta ${item.quantity} unit.`,
        }
      }

      const [bookedRows] = await connection.query(
        `SELECT COALESCE(SUM(ee.quantity), 0) AS total_booked
         FROM event_equipment ee
         JOIN events e ON ee.event_id = e.id
         WHERE ee.equipment_id = ?
           AND e.event_date = ?
           AND e.status NOT IN ('cancel', 'selesai')`,
        [item.equipmentId, eventDate]
      )
      const totalBookedOnDate = Number(bookedRows[0]?.total_booked ?? 0)
      const remainingOnDate = totalCapacity - totalBookedOnDate

      if (interleavingDelayMs > 0) {
        await new Promise((r) => setTimeout(r, interleavingDelayMs))
      }

      if (remainingOnDate < Number(item.quantity)) {
        await connection.rollback()
        return {
          success: false,
          type: 'EQUIPMENT_SCHEDULE_CONFLICT',
          error: `Konflik Jadwal Peralatan: "${eq.name}" pada tanggal ${eventDate} tidak mencukupi. Sisa unit tersedia: ${Math.max(0, remainingOnDate)}, diminta: ${item.quantity}.`,
        }
      }
    }

    // 2b. Cek jadwal crew TANPA kunci eksklusif baris (Varian A)
    if (crew.length > 0) {
      const crewIds = crew.map((c) => Number(c.crewId)).filter(Boolean)
      if (crewIds.length > 0) {
        const placeholders = crewIds.map(() => '?').join(',')
        const [busyCrew] = await connection.query(
          `SELECT c.id, c.name AS crew_name, e.name AS event_name
           FROM event_crew ec
           JOIN crew c ON ec.crew_id = c.id
           JOIN events e ON ec.event_id = e.id
           WHERE ec.crew_id IN (${placeholders})
             AND e.event_date = ?
             AND e.status NOT IN ('cancel', 'selesai')`,
          [...crewIds, eventDate]
        )

        if (interleavingDelayMs > 0) {
          await new Promise((r) => setTimeout(r, interleavingDelayMs))
        }

        if (busyCrew.length > 0) {
          await connection.rollback()
          return {
            success: false,
            type: 'CREW_SCHEDULE_CONFLICT',
            error: `Konflik Jadwal Kru: "${busyCrew[0].crew_name}" sudah bertugas di event "${busyCrew[0].event_name}" pada tanggal ${eventDate}.`,
          }
        }
      }
    }

    // 3. Simpan event & alokasi
    const [eventResult] = await connection.query(
      `INSERT INTO events
         (name, type, event_date, location, notes, client_id,
          total_amount, dp_amount, paid_amount, discount_price, logistics_price, reference_images)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        name,
        type,
        eventDate,
        location,
        notes,
        clientId,
        totalAmount,
        dpAmount,
        dpAmount,
        discountPrice,
        logisticsPrice,
        JSON.stringify(referenceImages),
      ]
    )
    const eventId = eventResult.insertId

    for (const item of equipment) {
      if (!item.equipmentId || !item.quantity) continue
      await connection.query(
        'INSERT INTO event_equipment (event_id, equipment_id, quantity) VALUES (?, ?, ?)',
        [eventId, item.equipmentId, item.quantity]
      )
      await connection.query(
        'UPDATE equipment SET available_stock = GREATEST(available_stock - ?, 0) WHERE id = ?',
        [item.quantity, item.equipmentId]
      )
    }

    for (const member of crew) {
      if (!member.crewId) continue
      await connection.query(
        'INSERT INTO event_crew (event_id, crew_id, task) VALUES (?, ?, ?)',
        [eventId, member.crewId, member.task || 'Support']
      )
    }

    await connection.commit()
    return { success: true, eventId }
  } catch (error) {
    try {
      await connection.rollback()
    } catch (_) {}
    throw error
  } finally {
    connection.release()
  }
}

export default { createEventWithoutLocking }
