/**
 * bookingTransaction.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Implementasi Pessimistic Locking & Database Transaction untuk mencegah
 * overbooking pada sistem manajemen produksi event berbasis tanggal.
 *
 * Alur (sesuai Persamaan (2.1) dan Tabel 3.2 Pseudocode Laporan TA):
 *   BEGIN TRANSACTION
 *   → Urutkan ID peralatan & kru secara menaik (sorted IDs ascending)
 *   → SELECT ... FOR UPDATE  (kunci baris induk equipment & crew)
 *   → Hitung sisa kapasitas berbasis tanggal:
 *       sisa(a, t) = S_total(a) - SUM_{e in E_aktif(t)} q(a, e)
 *   → Periksa konflik jadwal peralatan & kru pada tanggal event_date
 *   → Jika konflik → ROLLBACK + kembalikan pesan error (HTTP 409)
 *   → Jika aman   → INSERT event + alokasi alat & kru → COMMIT (HTTP 201)
 * ─────────────────────────────────────────────────────────────────────────────
 */

/**
 * Jalankan booking event dalam satu transaksi dengan pessimistic locking.
 *
 * @param {import('mysql2/promise').Pool} pool - Koneksi pool MySQL
 * @param {object} params
 * @param {number}   params.clientId
 * @param {string}   params.name
 * @param {string}   params.type
 * @param {string}   params.eventDate        - format 'YYYY-MM-DD'
 * @param {string}   params.location
 * @param {string}   [params.notes]
 * @param {number}   [params.totalAmount]
 * @param {number}   [params.dpAmount]
 * @param {number}   [params.discountPrice]
 * @param {number}   [params.logisticsPrice]
 * @param {string[]} [params.referenceImages]
 * @param {Array<{equipmentId:number, quantity:number}>} [params.equipment]
 * @param {Array<{crewId:number, task?:string}>}         [params.crew]
 * @param {boolean}  [params.simulateFaultAfterInsert]   - untuk uji skenario S6 (atomisitas ROLLBACK)
 *
 * @returns {Promise<{success:boolean, eventId?:number, error?:string, type?:string}>}
 */
export async function createEventWithLocking(pool, params) {
  const {
    clientId,
    name,
    type,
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
    simulateFaultAfterInsert = false,
  } = params

  const connection = await pool.getConnection()

  try {
    // ── 1. Mulai transaksi ──────────────────────────────────────────────────
    await connection.beginTransaction()

    // ── 2. PESSIMISTIC LOCKING: kunci baris induk equipment ────────────────
    //    SELECT ... FOR UPDATE mengunci baris di tabel `equipment` menurut
    //    urutan ID menaik (sorted IDs ascending) untuk mencegah circular-wait
    //    deadlock dan memastikan transaksi lain menunggu hingga COMMIT/ROLLBACK.
    const lockedEquipMap = new Map()
    if (equipment.length > 0) {
      const equipmentIds = equipment.map((e) => Number(e.equipmentId)).filter(Boolean)
      if (equipmentIds.length > 0) {
        const sortedIds = [...new Set(equipmentIds)].sort((a, b) => a - b)
        const placeholders = sortedIds.map(() => '?').join(',')
        const [lockedRows] = await connection.query(
          `SELECT id, name, total_stock, available_stock
           FROM equipment
           WHERE id IN (${placeholders})
           FOR UPDATE`,
          sortedIds
        )
        for (const row of lockedRows) {
          lockedEquipMap.set(Number(row.id), row)
        }
      }
    }

    // ── 3. PESSIMISTIC LOCKING: kunci baris induk crew ─────────────────────
    if (crew.length > 0) {
      const crewIds = crew.map((c) => Number(c.crewId)).filter(Boolean)
      if (crewIds.length > 0) {
        const sortedCrewIds = [...new Set(crewIds)].sort((a, b) => a - b)
        const placeholders = sortedCrewIds.map(() => '?').join(',')
        await connection.query(
          `SELECT id, name, status FROM crew WHERE id IN (${placeholders}) FOR UPDATE`,
          sortedCrewIds
        )
      }
    }

    // ── 4. Validasi kapasitas fisik & ketersediaan berbasis tanggal (Persamaan 2.1)
    for (const item of equipment) {
      if (!item.equipmentId || !item.quantity) continue

      const eq = lockedEquipMap.get(Number(item.equipmentId))
      if (!eq) {
        await connection.rollback()
        return {
          success: false,
          type: 'EQUIPMENT_NOT_FOUND',
          error: `Peralatan dengan ID ${item.equipmentId} tidak ditemukan.`,
        }
      }

      // Gunakan total_stock sebagai S_total(a) sesuai Persamaan (2.1)
      const totalCapacity = Number(eq.total_stock) > 0 ? Number(eq.total_stock) : Number(eq.available_stock)

      if (totalCapacity < Number(item.quantity)) {
        await connection.rollback()
        return {
          success: false,
          type: 'INSUFFICIENT_STOCK',
          error: `Stok Tidak Cukup: "${eq.name}" memiliki kapasitas total ${totalCapacity} unit, diminta ${item.quantity} unit.`,
        }
      }

      // Hitung akumulasi pemakaian pada tanggal eventDate di seluruh event aktif
      // Persamaan (2.1): sisa(a, t) = S_total(a) - SUM_{e in E_aktif(t)} q(a, e)
      const [bookedRows] = await connection.query(
        `SELECT COALESCE(SUM(ee.quantity), 0) AS total_booked,
                GROUP_CONCAT(DISTINCT e.name SEPARATOR ', ') AS event_names
         FROM event_equipment ee
         JOIN events e ON ee.event_id = e.id
         WHERE ee.equipment_id = ?
           AND e.event_date = ?
           AND e.status NOT IN ('cancel', 'selesai')`,
        [item.equipmentId, eventDate]
      )

      const totalBookedOnDate = Number(bookedRows[0]?.total_booked ?? 0)
      const remainingOnDate = totalCapacity - totalBookedOnDate

      if (remainingOnDate < Number(item.quantity)) {
        await connection.rollback()
        const conflictEventInfo = bookedRows[0]?.event_names
          ? ` (digunakan pada event: "${bookedRows[0].event_names}")`
          : ''
        return {
          success: false,
          type: 'EQUIPMENT_SCHEDULE_CONFLICT',
          error: `Konflik Jadwal Peralatan: "${eq.name}" pada tanggal ${eventDate} tidak mencukupi${conflictEventInfo}. Sisa unit tersedia: ${Math.max(0, remainingOnDate)}, diminta: ${item.quantity}.`,
        }
      }
    }

    // ── 5. Validasi konflik jadwal crew pada tanggal yang sama ──────────────
    if (crew.length > 0) {
      const crewIds = crew.map((c) => Number(c.crewId)).filter(Boolean)
      if (crewIds.length > 0) {
        const placeholders = crewIds.map(() => '?').join(',')
        const [busyCrew] = await connection.query(
          `SELECT c.id, c.name AS crew_name, e.name AS event_name, e.event_date
           FROM event_crew ec
           JOIN crew c ON ec.crew_id = c.id
           JOIN events e ON ec.event_id = e.id
           WHERE ec.crew_id IN (${placeholders})
             AND e.event_date = ?
             AND e.status NOT IN ('cancel', 'selesai')`,
          [...crewIds, eventDate]
        )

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

    // ── 6. Simpan event induk ───────────────────────────────────────────────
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

    // Simulasi injeksi galat setelah INSERT events (untuk uji S6 Atomicity ROLLBACK)
    if (simulateFaultAfterInsert) {
      throw new Error('SIMULATED_MID_TRANSACTION_FAULT: Kegagalan disisipkan setelah INSERT events untuk verifikasi ROLLBACK atomik.')
    }

    // ── 7. Alokasi equipment ke event_equipment + sinkronisasi available_stock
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

    // ── 8. Alokasi crew + ubah status ────────────────────────────────────────
    for (const member of crew) {
      if (!member.crewId) continue
      await connection.query(
        'INSERT INTO event_crew (event_id, crew_id, task) VALUES (?, ?, ?)',
        [eventId, member.crewId, member.task || 'Support']
      )
      await connection.query(
        "UPDATE crew SET status = 'on_job' WHERE id = ?",
        [member.crewId]
      )
    }

    // ── 9. COMMIT ────────────────────────────────────────────────────────────
    await connection.commit()

    return { success: true, eventId }
  } catch (error) {
    try {
      await connection.rollback()
    } catch (_rollbackErr) {
      // Abaikan error rollback
    }
    throw error
  } finally {
    connection.release()
  }
}

/**
 * Update event dengan Pessimistic Locking jika equipment, crew, atau tanggal berubah.
 *
 * @param {import('mysql2/promise').Pool} pool
 * @param {number} eventId
 * @param {object} updates
 * @param {Array<{equipmentId:number, quantity:number}>|null} newEquipment
 * @param {Array<{crewId:number, task?:string}>|null} newCrew
 * @returns {Promise<{success:boolean, error?:string, type?:string}>}
 */
export async function updateEventWithLocking(pool, eventId, updates, newEquipment, newCrew) {
  const connection = await pool.getConnection()

  try {
    await connection.beginTransaction()

    // ── 1. Kunci baris event induk (pessimistic) ───────────────────────────
    const [eventRows] = await connection.query(
      'SELECT * FROM events WHERE id = ? FOR UPDATE',
      [eventId]
    )
    const existing = eventRows[0]
    if (!existing) {
      await connection.rollback()
      return { success: false, type: 'NOT_FOUND', error: 'Event tidak ditemukan.' }
    }

    const effectiveDate = updates.eventDate || existing.event_date

    // ── 2. Proses perubahan EQUIPMENT atau perubahan tanggal ───────────────
    if (newEquipment !== null && newEquipment !== undefined) {
      const [oldEquipRows] = await connection.query(
        'SELECT equipment_id, quantity FROM event_equipment WHERE event_id = ?',
        [eventId]
      )

      const oldEquipIds = oldEquipRows.map((r) => Number(r.equipment_id))
      const newEquipIds = newEquipment.map((e) => Number(e.equipmentId)).filter(Boolean)
      const allEquipIds = [...new Set([...oldEquipIds, ...newEquipIds])].sort((a, b) => a - b)

      const lockedEquipMap = new Map()
      if (allEquipIds.length > 0) {
        const ph = allEquipIds.map(() => '?').join(',')
        const [lockedRows] = await connection.query(
          `SELECT id, name, total_stock, available_stock FROM equipment WHERE id IN (${ph}) FOR UPDATE`,
          allEquipIds
        )
        for (const row of lockedRows) {
          lockedEquipMap.set(Number(row.id), row)
        }
      }

      // Kembalikan stok equipment lama sebelum menghitung alokasi baru
      for (const old of oldEquipRows) {
        await connection.query(
          'UPDATE equipment SET available_stock = LEAST(total_stock, available_stock + ?) WHERE id = ?',
          [old.quantity, old.equipment_id]
        )
      }
      await connection.query('DELETE FROM event_equipment WHERE event_id = ?', [eventId])

      // Validasi kapasitas fisik & ketersediaan berbasis tanggal (Persamaan 2.1)
      for (const item of newEquipment) {
        if (!item.equipmentId || !item.quantity) continue

        const eq = lockedEquipMap.get(Number(item.equipmentId))
        if (!eq) {
          await connection.rollback()
          return {
            success: false,
            type: 'EQUIPMENT_NOT_FOUND',
            error: `Peralatan ID ${item.equipmentId} tidak ditemukan.`,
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

        const [conflictRows] = await connection.query(
          `SELECT COALESCE(SUM(ee.quantity), 0) AS total_booked
           FROM event_equipment ee
           JOIN events e ON ee.event_id = e.id
           WHERE ee.equipment_id = ?
             AND e.event_date = ?
             AND e.id != ?
             AND e.status NOT IN ('cancel', 'selesai')`,
          [item.equipmentId, effectiveDate, eventId]
        )
        const alreadyBooked = Number(conflictRows[0]?.total_booked ?? 0)
        const remainingOnDate = totalCapacity - alreadyBooked

        if (remainingOnDate < Number(item.quantity)) {
          await connection.rollback()
          return {
            success: false,
            type: 'EQUIPMENT_SCHEDULE_CONFLICT',
            error: `Konflik Jadwal Peralatan: "${eq.name}" tidak cukup tersedia pada ${effectiveDate} (tersedia: ${Math.max(0, remainingOnDate)}, diminta: ${item.quantity}).`,
          }
        }
      }

      // Alokasi equipment baru
      for (const item of newEquipment) {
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
    }

    // ── 3. Proses perubahan CREW ───────────────────────────────────────────
    if (newCrew !== null && newCrew !== undefined) {
      const [oldCrewRows] = await connection.query(
        'SELECT crew_id FROM event_crew WHERE event_id = ?',
        [eventId]
      )

      const oldCrewIds = oldCrewRows.map((r) => Number(r.crew_id))
      const newCrewIds = newCrew.map((c) => Number(c.crewId)).filter(Boolean)
      const allCrewIds = [...new Set([...oldCrewIds, ...newCrewIds])].sort((a, b) => a - b)

      if (allCrewIds.length > 0) {
        const ph = allCrewIds.map(() => '?').join(',')
        await connection.query(
          `SELECT id FROM crew WHERE id IN (${ph}) FOR UPDATE`,
          allCrewIds
        )
      }

      const newCrewIdSet = new Set(newCrewIds)
      for (const old of oldCrewRows) {
        if (!newCrewIdSet.has(Number(old.crew_id))) {
          await connection.query("UPDATE crew SET status = 'available' WHERE id = ?", [old.crew_id])
        }
      }
      await connection.query('DELETE FROM event_crew WHERE event_id = ?', [eventId])

      if (newCrewIds.length > 0) {
        const ph = newCrewIds.map(() => '?').join(',')
        const [busyCrew] = await connection.query(
          `SELECT c.id, c.name AS crew_name, e.name AS event_name
           FROM event_crew ec
           JOIN crew c ON ec.crew_id = c.id
           JOIN events e ON ec.event_id = e.id
           WHERE ec.crew_id IN (${ph})
             AND e.event_date = ?
             AND e.id != ?
             AND e.status NOT IN ('cancel', 'selesai')`,
          [...newCrewIds, effectiveDate, eventId]
        )
        if (busyCrew.length > 0) {
          await connection.rollback()
          return {
            success: false,
            type: 'CREW_SCHEDULE_CONFLICT',
            error: `Konflik Jadwal Kru: "${busyCrew[0].crew_name}" sudah bertugas di event "${busyCrew[0].event_name}" pada tanggal ${effectiveDate}.`,
          }
        }
      }

      for (const member of newCrew) {
        if (!member.crewId) continue
        await connection.query(
          'INSERT INTO event_crew (event_id, crew_id, task) VALUES (?, ?, ?)',
          [eventId, member.crewId, member.task || 'Support']
        )
        await connection.query("UPDATE crew SET status = 'on_job' WHERE id = ?", [member.crewId])
      }
    }

    // ── 4. Update field event ──────────────────────────────────────────────
    const {
      name, type, location, notes, status,
      totalAmount, dpAmount, discountPrice, logisticsPrice, referenceImages,
    } = updates

    const statusOrder = ['pending', 'survey', 'deal', 'running', 'selesai', 'cancel']
    const updatedStatus = status && statusOrder.includes(status) ? status : existing.status
    const updatedImages = referenceImages != null
      ? JSON.stringify(referenceImages)
      : (typeof existing.reference_images === 'string'
          ? existing.reference_images
          : JSON.stringify(existing.reference_images ?? []))

    await connection.query(
      `UPDATE events
       SET name = ?, type = ?, event_date = ?, location = ?, notes = ?,
           status = ?, total_amount = ?, dp_amount = ?,
           discount_price = ?, logistics_price = ?, reference_images = ?
       WHERE id = ?`,
      [
        name           ?? existing.name,
        type           ?? existing.type,
        effectiveDate,
        location       ?? existing.location,
        notes          ?? existing.notes,
        updatedStatus,
        totalAmount    !== undefined ? totalAmount    : existing.total_amount,
        dpAmount       !== undefined ? dpAmount       : existing.dp_amount,
        discountPrice  !== undefined ? discountPrice  : existing.discount_price,
        logisticsPrice !== undefined ? logisticsPrice : existing.logistics_price,
        updatedImages,
        eventId,
      ]
    )

    // ── 5. COMMIT ──────────────────────────────────────────────────────────
    await connection.commit()
    return { success: true }
  } catch (error) {
    try { await connection.rollback() } catch (_) {}
    throw error
  } finally {
    connection.release()
  }
}

/**
 * Catat setiap percobaan booking ke tabel booking_logs (jika ada).
 * Fire-and-forget: tidak memblokir respons ke client.
 *
 * @param {import('mysql2/promise').Pool} pool
 * @param {object} entry
 */
export async function writeBookingLog(pool, {
  eventId = null,
  userId,
  action,
  result,
  conflictType = null,
  errorMessage = null,
  requestPayload = null,
}) {
  try {
    await pool.query(
      `INSERT INTO booking_logs
         (event_id, user_id, action, result, conflict_type, error_message, request_payload)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [eventId, userId, action, result, conflictType, errorMessage,
       requestPayload ? JSON.stringify(requestPayload) : null]
    )
  } catch (_err) {
    console.warn('writeBookingLog: gagal mencatat log →', _err.message)
  }
}
