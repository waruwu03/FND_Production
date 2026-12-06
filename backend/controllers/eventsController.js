import { pool } from '../config/db.js'
import { createEventWithLocking, updateEventWithLocking, writeBookingLog } from '../utils/bookingTransaction.js'
import { evaluateItemAllocation, resolveCoordinates } from '../utils/smartAllocation.js'
import { toPublicUploadUrl } from '../middlewares/upload.js'

// Bug Fix #1: Dideklarasikan di awal agar bisa dipakai oleh semua fungsi di bawah
const statusOrder = ['pending', 'survey', 'deal', 'running', 'selesai', 'cancel']

// Bug Fix #2: Added try/catch to fetchEvents
export async function fetchEvents(req, res) {
  const { status, clientId } = req.query
  let query = 'SELECT e.*, u.name AS client_name, u.phone AS client_phone FROM events e LEFT JOIN users u ON e.client_id = u.id'
  const params = []
  const conditions = []

  if (req.user.role === 'client') {
    conditions.push('e.client_id = ?')
    params.push(req.user.id)
  }

  if (status) {
    conditions.push('e.status = ?')
    params.push(status)
  }

  if (clientId && req.user.role === 'admin') {
    conditions.push('e.client_id = ?')
    params.push(clientId)
  }

  if (conditions.length) {
    query += ' WHERE ' + conditions.join(' AND ')
  }

  query += ' ORDER BY e.event_date DESC LIMIT 100'
  try {
    const [events] = await pool.query(query, params)
    console.log(`fetchEvents called by user ${req.user.id} (${req.user.role}). Returning ${events.length} events.`)
    res.json({ success: true, data: events })
  } catch (error) {
    console.error('fetchEvents error:', error)
    res.status(500).json({ success: false, error: 'Gagal mengambil data event' })
  }
}

// Bug Fix #2: Added try/catch to getEvent
export async function getEvent(req, res) {
  try {
    const eventId = Number(req.params.id)
    const [rows] = await pool.query(
      `SELECT e.*, u.name AS client_name, u.email AS client_email, u.phone AS client_phone
       FROM events e
       LEFT JOIN users u ON e.client_id = u.id
       WHERE e.id = ?`,
      [eventId],
    )
    const event = rows[0]
    if (!event) {
      return res.status(404).json({ success: false, error: 'Event not found' })
    }

    if (req.user.role === 'client' && event.client_id !== req.user.id) {
      return res.status(403).json({ success: false, error: 'Forbidden' })
    }

    const [equipment] = await pool.query(
      `SELECT eq.id, eq.name, ee.quantity, ee.source_type, ee.relay_from_event_id, ee.vendor_qty, ee.allocation_note
       FROM event_equipment ee
       JOIN equipment eq ON ee.equipment_id = eq.id
       WHERE ee.event_id = ?`,
      [eventId],
    )

    const [crewMembers] = await pool.query(
      `SELECT c.id, COALESCE(u.name, c.name) AS name, c.role, c.status, ec.task, u.avatar_url
       FROM event_crew ec
       JOIN crew c ON ec.crew_id = c.id
       LEFT JOIN users u ON c.user_id = u.id
       WHERE ec.event_id = ?`,
      [eventId],
    )

    const [payments] = await pool.query(
      `SELECT * FROM payments WHERE event_id = ? ORDER BY created_at DESC`,
      [eventId],
    )

    const [checkins] = await pool.query(
      `SELECT ci.*, u.name AS crew_name, u.email AS crew_email
       FROM event_checkins ci
       JOIN users u ON ci.crew_user_id = u.id
       WHERE ci.event_id = ?
       ORDER BY ci.updated_at DESC`,
      [eventId],
    )

    res.json({ success: true, data: { ...event, equipment, crew: crewMembers, payments, checkins } })
  } catch (error) {
    console.error('getEvent error:', error)
    res.status(500).json({ success: false, error: 'Gagal mengambil detail event' })
  }
}

export async function createEvent(req, res) {
  const {
    name,
    type,
    eventDate,
    startTime = null,
    endTime = null,
    location,
    latitude = null,
    longitude = null,
    venueAreaM2 = null,
    allowSmartFallback = false,
    notes,
    totalAmount,
    dpAmount,
    discountPrice = 0,
    logisticsPrice = 0,
    referenceImages = [],
    equipment = [],
    crew = [],
  } = req.body

  if (!name || !type || !eventDate || !location) {
    return res.status(400).json({ success: false, error: 'Required fields are missing' })
  }

  const clientId = req.user.role === 'client' ? req.user.id : req.body.clientId || req.user.id

  try {
    // Delegasikan seluruh proses booking ke utility yang mengimplementasikan
    // Pessimistic Locking (SELECT ... FOR UPDATE) dan Database Transaction.
    const result = await createEventWithLocking(pool, {
      clientId,
      name,
      type,
      eventDate,
      startTime,
      endTime,
      location,
      latitude,
      longitude,
      venueAreaM2,
      allowSmartFallback,
      notes,
      totalAmount: totalAmount || 0,
      dpAmount: dpAmount || 0,
      discountPrice: discountPrice || 0,
      logisticsPrice: logisticsPrice || 0,
      referenceImages,
      equipment,
      crew,
    })

    if (!result.success) {
      // ROLLBACK sudah dilakukan di dalam utility.
      // Tentukan HTTP status berdasarkan tipe error.
      const statusCode = result.type === 'EQUIPMENT_NOT_FOUND' ? 404 : 409
      console.warn(`createEvent: Booking ditolak [${result.type}] — ${result.error}`)

      // Catat percobaan yang ditolak ke booking_logs
      writeBookingLog(pool, {
        eventId: null,
        userId: req.user.id,
        action: 'create',
        result: 'conflict',
        conflictType: result.type,
        errorMessage: result.error,
        requestPayload: { name, eventDate, equipmentCount: equipment.length, crewCount: crew.length },
      })

      return res.status(statusCode).json({
        success: false,
        type: result.type,
        error: result.error,
      })
    }

    console.log(`createEvent: Event ${result.eventId} berhasil dibuat untuk client ${clientId}`)

    // Catat booking berhasil ke booking_logs
    writeBookingLog(pool, {
      eventId: result.eventId,
      userId: req.user.id,
      action: 'create',
      result: 'success',
      requestPayload: { name, eventDate, equipmentCount: equipment.length, crewCount: crew.length },
    })

    res.status(201).json({
      success: true,
      data: {
        eventId: result.eventId,
        allocationPlans: result.allocationPlans || [],
        allocationNotes: result.allocationNotes || null,
      },
      message: result.allocationNotes
        ? 'Event berhasil dibuat dengan catatan solusi alokasi (Estafet / Pinjam Vendor)'
        : 'Event berhasil dibuat',
    })
  } catch (error) {
    console.error('createEvent error:', error)
    writeBookingLog(pool, {
      eventId: null,
      userId: req.user.id,
      action: 'create',
      result: 'error',
      errorMessage: error.message,
    })
    res.status(500).json({ success: false, error: 'Gagal membuat event. Silakan coba kembali.' })
  }
}

export async function updateEvent(req, res) {
  const eventId = Number(req.params.id)
  const {
    name, type, eventDate, startTime, endTime, location, latitude, longitude, venueAreaM2, allowSmartFallback, notes, status,
    totalAmount, dpAmount, discountPrice, logisticsPrice, referenceImages,
    // equipment & crew bersifat opsional:
    // - undefined/tidak dikirim → tidak diubah (null diteruskan ke utility)
    // - [] → hapus semua
    // - [...] → ganti seluruhnya
    equipment: newEquipment,
    crew: newCrew,
  } = req.body

  try {
    // Cek kepemilikan dulu (tanpa lock) sebelum memulai transaksi
    const [preCheck] = await pool.query('SELECT client_id, status FROM events WHERE id = ?', [eventId])
    if (!preCheck[0]) {
      return res.status(404).json({ success: false, error: 'Event tidak ditemukan' })
    }
    if (req.user.role === 'client' && preCheck[0].client_id !== req.user.id) {
      return res.status(403).json({ success: false, error: 'Forbidden' })
    }

    // Gunakan updateEventWithLocking — menangani locking, swap resource, dan UPDATE
    // dalam satu transaksi atomik.
    const result = await updateEventWithLocking(
      pool,
      eventId,
      {
        name,
        type,
        eventDate,
        startTime,
        endTime,
        location,
        latitude,
        longitude,
        venueAreaM2,
        allowSmartFallback,
        notes,
        status,
        totalAmount,
        dpAmount,
        discountPrice,
        logisticsPrice,
        referenceImages,
      },
      // Kirim null jika field tidak disertakan dalam body (tidak mau diubah)
      newEquipment !== undefined ? newEquipment : null,
      newCrew      !== undefined ? newCrew      : null,
    )

    if (!result.success) {
      const statusCode = result.type === 'NOT_FOUND' ? 404 : 409
      console.warn(`updateEvent: Ditolak [${result.type}] — ${result.error}`)

      writeBookingLog(pool, {
        eventId,
        userId: req.user.id,
        action: 'update',
        result: 'conflict',
        conflictType: result.type,
        errorMessage: result.error,
        requestPayload: { eventDate, equipmentChanged: newEquipment !== undefined, crewChanged: newCrew !== undefined },
      })

      return res.status(statusCode).json({ success: false, type: result.type, error: result.error })
    }

    // Jika status berubah menjadi selesai/cancel, kembalikan resource
    // (updateEventWithLocking sudah handle equipment swap; ini handle status-only change)
    if ((status === 'selesai' || status === 'cancel') && !['selesai','cancel'].includes(preCheck[0].status)) {
      if (newEquipment === undefined && newCrew === undefined) {
        // Hanya kembalikan jika tidak ada rewrite equipment/crew dalam request ini
        await returnEquipmentAndCrew(eventId)
      }
    }

    writeBookingLog(pool, {
      eventId,
      userId: req.user.id,
      action: 'update',
      result: 'success',
      requestPayload: { eventDate, status, equipmentChanged: newEquipment !== undefined, crewChanged: newCrew !== undefined },
    })

    res.json({ success: true, message: 'Event berhasil diperbarui' })
  } catch (error) {
    console.error('updateEvent error:', error)
    writeBookingLog(pool, {
      eventId,
      userId: req.user.id,
      action: 'update',
      result: 'error',
      errorMessage: error.message,
    })
    res.status(500).json({ success: false, error: 'Gagal memperbarui event' })
  }
}

export async function deleteEvent(req, res) {
  try {
    const eventId = Number(req.params.id)
    const [rows] = await pool.query('SELECT status, client_id FROM events WHERE id = ?', [eventId])
    const event = rows[0]
    
    if (!event) {
      return res.status(404).json({ success: false, error: 'Event not found' })
    }

    if (req.user.role === 'client') {
      if (Number(event.client_id) !== Number(req.user.id)) {
        return res.status(403).json({ success: false, error: 'Forbidden: Ini bukan event Anda' })
      }
      if (event.status === 'cancel') {
        return res.json({ success: true, message: 'Event sudah dibatalkan' })
      }
      if (event.status !== 'pending' && event.status !== 'survey') {
        return res.status(400).json({ success: false, error: 'Booking yang sudah diproses tidak dapat dibatalkan, silakan hubungi admin.' })
      }
      
      // Client hanya bisa membatalkan (soft delete / status cancel)
      await pool.query('UPDATE events SET status = ? WHERE id = ?', ['cancel', eventId])
      if (!['cancel', 'selesai'].includes(rows[0].status)) {
        await returnEquipmentAndCrew(eventId)
      }
      return res.json({ success: true, message: 'Event cancelled' })
    }

    // Jika ADMIN, lakukan HARD DELETE (hapus permanen dari database)
    // 1. Kembalikan stok equipment & crew jika belum selesai/cancel
    if (!['cancel', 'selesai'].includes(event.status)) {
      await returnEquipmentAndCrew(eventId)
    }
    
    // 2. Hapus data terkait terlebih dahulu (mencegah foreign key error)
    await pool.query('DELETE FROM event_equipment WHERE event_id = ?', [eventId]);
    await pool.query('DELETE FROM event_crew WHERE event_id = ?', [eventId]);
    await pool.query('DELETE FROM payments WHERE event_id = ?', [eventId]);
    await pool.query('DELETE FROM event_checkins WHERE event_id = ?', [eventId]);
    
    // 3. Hapus event utama
    await pool.query('DELETE FROM events WHERE id = ?', [eventId]);
    
    res.json({ success: true, message: 'Event berhasil dihapus secara permanen' })
  } catch (error) {
    console.error('deleteEvent error:', error)
    res.status(500).json({ success: false, error: 'Gagal membatalkan/menghapus event' })
  }
}

async function returnEquipmentAndCrew(eventId) {
  const [equipRows] = await pool.query('SELECT equipment_id, quantity, vendor_qty FROM event_equipment WHERE event_id = ?', [eventId])
  for (const item of equipRows) {
    const internalQty = Math.max(0, Number(item.quantity) - Number(item.vendor_qty || 0))
    if (internalQty > 0) {
      await pool.query('UPDATE equipment SET available_stock = LEAST(total_stock, available_stock + ?) WHERE id = ?', [internalQty, item.equipment_id])
    }
  }

  const [crewRows] = await pool.query('SELECT crew_id FROM event_crew WHERE event_id = ?', [eventId])
  for (const row of crewRows) {
    await pool.query('UPDATE crew SET status = ? WHERE id = ?', ['available', row.crew_id])
  }
}

export async function updateStatus(req, res) {
  try {
    const eventId = Number(req.params.id)
    const { status } = req.body
    if (!statusOrder.includes(status)) {
      return res.status(400).json({ success: false, error: 'Invalid status: ' + status })
    }

    const [rows] = await pool.query('SELECT status FROM events WHERE id = ?', [eventId])
    if (!rows[0]) {
      return res.status(404).json({ success: false, error: 'Event not found' })
    }

    await pool.query('UPDATE events SET status = ? WHERE id = ?', [status, eventId])
    if (['selesai', 'cancel'].includes(status) && !['selesai', 'cancel'].includes(rows[0].status)) {
      await returnEquipmentAndCrew(eventId)
    }
    res.json({ success: true, message: 'Event status updated', data: { status } })
  } catch (error) {
    console.error('Update status error:', error)
    res.status(500).json({ success: false, error: 'Internal server error' })
  }
}

// Bug Fix #3: Hanya gunakan c.user_id, bukan OR c.name (mencegah konflik nama duplikat)
export async function getAssignedEvents(req, res) {
  if (req.user.role !== 'crew') {
    return res.status(403).json({ success: false, error: 'Only crew can fetch assigned events' })
  }

  try {
    const query = `
      SELECT e.*, ec.task
      FROM events e
      JOIN event_crew ec ON e.id = ec.event_id
      JOIN crew c ON ec.crew_id = c.id
      WHERE c.user_id = ?
      ORDER BY e.event_date ASC
    `
    const [rows] = await pool.query(query, [req.user.id])
    res.json({ success: true, data: rows })
  } catch (error) {
    console.error('getAssignedEvents error:', error)
    res.status(500).json({ success: false, error: 'Gagal mengambil event yang ditugaskan' })
  }
}

function parseReferenceImages(value) {
  if (!value) return []
  if (Array.isArray(value)) return value
  try {
    const parsed = JSON.parse(value)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export async function uploadEventDocumentation(req, res) {
  try {
    const eventId = Number(req.params.id)
    const files = req.files || []

    if (!files.length) {
      return res.status(400).json({ success: false, error: 'Tidak ada file yang diunggah' })
    }

    const [eventRows] = await pool.query('SELECT id, reference_images FROM events WHERE id = ? LIMIT 1', [eventId])
    const event = eventRows[0]

    if (!event) {
      return res.status(404).json({ success: false, error: 'Event not found' })
    }

    if (req.user.role === 'crew') {
      const [assignmentRows] = await pool.query(
        `SELECT ec.id
         FROM event_crew ec
         JOIN crew c ON ec.crew_id = c.id
         WHERE ec.event_id = ? AND c.user_id = ?
         LIMIT 1`,
        [eventId, req.user.id],
      )

      if (!assignmentRows[0]) {
        return res.status(403).json({ success: false, error: 'Crew tidak ditugaskan pada event ini' })
      }
    }

    const uploadedUrls = files.map(toPublicUploadUrl)
    const existingImages = parseReferenceImages(event.reference_images)
    const nextImages = [...existingImages, ...uploadedUrls].slice(-40)

    await pool.query('UPDATE events SET reference_images = ? WHERE id = ?', [JSON.stringify(nextImages), eventId])

    res.status(201).json({
      success: true,
      data: uploadedUrls.map((url) => ({ url })),
      message: 'Dokumentasi berhasil diunggah',
    })
  } catch (error) {
    console.error('Upload event documentation error:', error)
    res.status(500).json({ success: false, error: 'Internal server error' })
  }
}

async function ensureCrewAssigned(eventId, user) {
  const [assignmentRows] = await pool.query(
    `SELECT ec.id
     FROM event_crew ec
     JOIN crew c ON ec.crew_id = c.id
     WHERE ec.event_id = ? AND c.user_id = ?
     LIMIT 1`,
    [eventId, user.id],
  )

  return Boolean(assignmentRows[0])
}

export async function getCheckInStatus(req, res) {
  try {
    const eventId = Number(req.params.id)
    if (!(await ensureCrewAssigned(eventId, req.user))) {
      return res.status(403).json({ success: false, error: 'Crew tidak ditugaskan pada event ini' })
    }

    const [rows] = await pool.query(
      'SELECT * FROM event_checkins WHERE event_id = ? AND crew_user_id = ? LIMIT 1',
      [eventId, req.user.id],
    )

    res.json({ success: true, data: rows[0] || null })
  } catch (error) {
    console.error('Get check-in status error:', error)
    res.status(500).json({ success: false, error: 'Internal server error' })
  }
}

export async function checkInEvent(req, res) {
  try {
    const eventId = Number(req.params.id)
    const latitude = req.body?.latitude ?? null
    const longitude = req.body?.longitude ?? null

    if (!(await ensureCrewAssigned(eventId, req.user))) {
      return res.status(403).json({ success: false, error: 'Crew tidak ditugaskan pada event ini' })
    }

    await pool.query(
      `INSERT INTO event_checkins (event_id, crew_user_id, check_in_at, latitude, longitude)
       VALUES (?, ?, NOW(), ?, ?)
       ON DUPLICATE KEY UPDATE
         check_in_at = COALESCE(check_in_at, NOW()),
         latitude = VALUES(latitude),
         longitude = VALUES(longitude),
         updated_at = CURRENT_TIMESTAMP`,
      [eventId, req.user.id, latitude, longitude],
    )

    const [rows] = await pool.query(
      'SELECT * FROM event_checkins WHERE event_id = ? AND crew_user_id = ? LIMIT 1',
      [eventId, req.user.id],
    )
    res.status(201).json({ success: true, data: rows[0], message: 'Check-in berhasil dicatat' })
  } catch (error) {
    console.error('Check-in error:', error)
    res.status(500).json({ success: false, error: 'Internal server error' })
  }
}

export async function checkOutEvent(req, res) {
  try {
    const eventId = Number(req.params.id)

    if (!(await ensureCrewAssigned(eventId, req.user))) {
      return res.status(403).json({ success: false, error: 'Crew tidak ditugaskan pada event ini' })
    }

    await pool.query(
      `INSERT INTO event_checkins (event_id, crew_user_id, check_in_at, check_out_at)
       VALUES (?, ?, NOW(), NOW())
       ON DUPLICATE KEY UPDATE
         check_out_at = NOW(),
         updated_at = CURRENT_TIMESTAMP`,
      [eventId, req.user.id],
    )

    const [rows] = await pool.query(
      'SELECT * FROM event_checkins WHERE event_id = ? AND crew_user_id = ? LIMIT 1',
      [eventId, req.user.id],
    )
    res.json({ success: true, data: rows[0], message: 'Check-out berhasil dicatat' })
  } catch (error) {
    console.error('Check-out error:', error)
    res.status(500).json({ success: false, error: 'Internal server error' })
  }
}

/**
 * GET /api/events/booking-logs
 * Mengambil riwayat audit transaksi booking_logs (COMMIT vs ROLLBACK)
 * untuk kebutuhan evaluasi & pemeliharaan sistem (LUA-05).
 */
export async function getBookingLogs(req, res) {
  try {
    const limit = Math.min(Number(req.query.limit || 50), 200)
    const [logs] = await pool.query(
      `SELECT bl.*, u.name AS user_name, u.role AS user_role, e.name AS event_name
       FROM booking_logs bl
       LEFT JOIN users u ON bl.user_id = u.id
       LEFT JOIN events e ON bl.event_id = e.id
       ORDER BY bl.created_at DESC, bl.id DESC
       LIMIT ${limit}`
    )

    const parsedLogs = logs.map((row) => {
      let payload = row.request_payload
      if (typeof payload === 'string') {
        try {
          payload = JSON.parse(payload)
        } catch (_) {}
      }
      return {
        ...row,
        request_payload: payload,
      }
    })

    const summary = {
      total: parsedLogs.length,
      successCount: parsedLogs.filter((l) => l.result === 'success').length,
      conflictCount: parsedLogs.filter((l) => l.result === 'conflict').length,
      errorCount: parsedLogs.filter((l) => l.result === 'error').length,
      equipmentConflictCount: parsedLogs.filter((l) => l.conflict_type === 'EQUIPMENT_SCHEDULE_CONFLICT').length,
      crewConflictCount: parsedLogs.filter((l) => l.conflict_type === 'CREW_SCHEDULE_CONFLICT').length,
      insufficientStockCount: parsedLogs.filter((l) => l.conflict_type === 'INSUFFICIENT_STOCK').length,
    }

    res.json({ success: true, data: parsedLogs, summary })
  } catch (error) {
    console.error('getBookingLogs error:', error)
    res.status(500).json({ success: false, error: 'Gagal mengambil log transaksi booking' })
  }
}

/**
 * POST /api/events/simulate-concurrency
 * Menjalankan simulasi permintaan pemesanan paralel (concurrent booking)
 * secara real-time untuk mendemonstrasikan mekanisme Pessimistic Locking
 * (SELECT ... FOR UPDATE) dalam mencegah race condition dan overbooking.
 */
export async function simulateConcurrency(req, res) {
  try {
    const concurrentRequests = Math.min(Math.max(Number(req.body.concurrentRequests || 5), 2), 20)
    const equipmentId = Number(req.body.equipmentId || 1)
    const quantityPerRequest = Math.max(Number(req.body.quantityPerRequest || 3), 1)
    const eventDate = String(req.body.eventDate || '2026-08-17').slice(0, 10)
    const mode = req.body.mode === 'nolock' ? 'nolock' : 'pessimistic'
    const cleanupAfter = req.body.cleanupAfter !== false

    // 1. Ambil informasi peralatan & kapasitas awal pada tanggal target
    const [eqRows] = await pool.query('SELECT * FROM equipment WHERE id = ?', [equipmentId])
    const eq = eqRows[0]
    if (!eq) {
      return res.status(404).json({ success: false, error: `Peralatan ID ${equipmentId} tidak ditemukan` })
    }

    const totalCapacity = Number(eq.total_stock) > 0 ? Number(eq.total_stock) : Number(eq.available_stock)
    const [bookedBeforeRows] = await pool.query(
      `SELECT COALESCE(SUM(GREATEST(ee.quantity - COALESCE(ee.vendor_qty, 0), 0)), 0) AS total_booked
       FROM event_equipment ee
       JOIN events e ON ee.event_id = e.id
       WHERE ee.equipment_id = ?
         AND e.event_date = ?
         AND e.status NOT IN ('cancel', 'selesai')`,
      [equipmentId, eventDate]
    )
    const alreadyBookedBefore = Number(bookedBeforeRows[0]?.total_booked ?? 0)
    const initialRemainingOnDate = Math.max(0, totalCapacity - alreadyBookedBefore)
    const expectedMaxAccepted = Math.floor(initialRemainingOnDate / quantityPerRequest)

    const { createEventWithoutLocking } = await import('../utils/bookingNoLock.js')
    const startBatchTime = Date.now()

    // 2. Eksekusi N permintaan secara paralel serentak dengan Promise.all
    const tasks = Array.from({ length: concurrentRequests }, async (_, idx) => {
      const reqStart = Date.now()
      const simName = `[Simulasi #${idx + 1}] Concurrent Booking (${mode === 'pessimistic' ? 'FOR UPDATE' : 'No-Lock'})`
      const payload = {
        clientId: req.user.id,
        name: simName,
        type: 'Corporate Event',
        eventDate,
        location: 'Jakarta Convention Center (Simulasi Konkurensi)',
        notes: `Uji konkurensi paralel ke-${idx + 1} (${quantityPerRequest} unit ${eq.name})`,
        totalAmount: 5000000,
        dpAmount: 2500000,
        equipment: [{ equipmentId, quantity: quantityPerRequest }],
        crew: [],
      }

      try {
        const result =
          mode === 'pessimistic'
            ? await createEventWithLocking(pool, payload)
            : await createEventWithoutLocking(pool, payload)

        const durationMs = Date.now() - reqStart

        if (result.success) {
          await writeBookingLog(pool, {
            eventId: result.eventId,
            userId: req.user.id,
            action: 'create',
            result: 'success',
            requestPayload: {
              simulation: true,
              mode,
              thread: idx + 1,
              name: simName,
              eventDate,
              equipmentId,
              quantity: quantityPerRequest,
            },
          })
          return {
            requestIndex: idx + 1,
            status: 201,
            decision: 'COMMIT',
            eventId: result.eventId,
            conflictType: null,
            message: `Transaksi #${idx + 1} BERHASIL (COMMIT) — Dialokasikan ${quantityPerRequest} unit "${eq.name}"`,
            durationMs,
          }
        } else {
          await writeBookingLog(pool, {
            eventId: null,
            userId: req.user.id,
            action: 'create',
            result: 'conflict',
            conflictType: result.type,
            errorMessage: result.error,
            requestPayload: {
              simulation: true,
              mode,
              thread: idx + 1,
              name: simName,
              eventDate,
              equipmentId,
              quantity: quantityPerRequest,
            },
          })
          return {
            requestIndex: idx + 1,
            status: 409,
            decision: 'ROLLBACK',
            eventId: null,
            conflictType: result.type,
            message: result.error,
            durationMs,
          }
        }
      } catch (err) {
        const durationMs = Date.now() - reqStart
        return {
          requestIndex: idx + 1,
          status: 500,
          decision: 'ROLLBACK',
          eventId: null,
          conflictType: 'TRANSACTION_ERROR',
          message: err.message,
          durationMs,
        }
      }
    })

    const results = await Promise.all(tasks)
    const elapsedMs = Date.now() - startBatchTime

    const createdEventIds = results.filter((r) => r.status === 201 && r.eventId).map((r) => r.eventId)
    const acceptedCount = createdEventIds.length
    const rejectedCount = results.length - acceptedCount
    const totalAllocatedUnits = acceptedCount * quantityPerRequest
    const overbookingOccurred = totalAllocatedUnits > initialRemainingOnDate

    // 3. Bersihkan data event simulasi jika cleanupAfter = true agar tidak mengotori jadwal produksi
    if (cleanupAfter && createdEventIds.length > 0) {
      for (const evId of createdEventIds) {
        await pool.query('DELETE FROM event_equipment WHERE event_id = ?', [evId])
        await pool.query('DELETE FROM events WHERE id = ?', [evId])
      }
      await pool.query('UPDATE equipment SET available_stock = ? WHERE id = ?', [eq.available_stock, equipmentId])
    }

    res.json({
      success: true,
      data: {
        mode,
        equipmentId,
        equipmentName: eq.name,
        eventDate,
        totalCapacity,
        alreadyBookedBefore,
        initialRemainingOnDate,
        concurrentRequests,
        quantityPerRequest,
        expectedMaxAccepted,
        acceptedCount,
        rejectedCount,
        totalAllocatedUnits,
        finalRemainingOnDate: initialRemainingOnDate - totalAllocatedUnits,
        overbookingOccurred,
        cleanupAfter,
        elapsedMs,
        results,
      },
    })
  } catch (error) {
    console.error('simulateConcurrency error:', error)
    res.status(500).json({ success: false, error: 'Gagal menjalankan simulasi konkurensi' })
  }
}

/**
 * POST /api/events/analyze-allocation
 * Memprediksi koordinat lokasi, jarak antar-event (Haversine), estimasi waktu tempuh
 * & bongkar-pasang, peluang estafet alat, serta kebutuhan pinjam vendor.
 */
export async function analyzeAllocation(req, res) {
  try {
    const {
      eventDate,
      startTime = null,
      endTime = null,
      location = '',
      latitude = null,
      longitude = null,
      venueAreaM2 = null,
      excludeEventId = null,
      equipment = [],
    } = req.body

    if (!eventDate) {
      return res.status(400).json({ success: false, error: 'Tanggal event wajib diisi untuk analisis' })
    }

    const resolvedCoords = resolveCoordinates(location, latitude, longitude)
    const plans = []
    const excludeIdNum = excludeEventId ? Number(excludeEventId) : null

    for (const item of equipment) {
      const eqId = Number(item.equipmentId)
      const requestedQty = Math.max(1, Number(item.quantity) || 0)
      if (!eqId || !requestedQty) continue

      const [eqRows] = await pool.query('SELECT id, name, total_stock, available_stock FROM equipment WHERE id = ?', [eqId])
      const eq = eqRows[0]
      if (!eq) continue

      const totalCapacity = Number(eq.total_stock) > 0 ? Number(eq.total_stock) : Number(eq.available_stock)
      const excludeClause = excludeIdNum ? ' AND e.id != ?' : ''
      const bookedParams = excludeIdNum ? [eqId, eventDate, excludeIdNum] : [eqId, eventDate]
      const [bookedRows] = await pool.query(
        `SELECT COALESCE(SUM(GREATEST(ee.quantity - COALESCE(ee.vendor_qty, 0), 0)), 0) AS total_booked
         FROM event_equipment ee
         JOIN events e ON ee.event_id = e.id
         WHERE ee.equipment_id = ?
           AND e.event_date = ?
           AND e.status NOT IN ('cancel', 'selesai')${excludeClause}`,
        bookedParams
      )
      const remainingInternal = totalCapacity - Number(bookedRows[0]?.total_booked ?? 0)

      const [sameDateRows] = await pool.query(
        `SELECT e.id AS event_id, e.name AS event_name, e.location, e.start_time, e.end_time,
                e.latitude, e.longitude, e.venue_area_m2,
                GREATEST(ee.quantity - COALESCE(ee.vendor_qty, 0), 0) AS quantity
         FROM event_equipment ee
         JOIN events e ON ee.event_id = e.id
         WHERE ee.equipment_id = ?
           AND e.event_date = ?
           AND e.status NOT IN ('cancel', 'selesai')${excludeClause}
           AND GREATEST(ee.quantity - COALESCE(ee.vendor_qty, 0), 0) > 0
         ORDER BY e.end_time ASC`,
        bookedParams
      )

      const plan = evaluateItemAllocation({
        equipment: eq,
        requestedQty,
        remainingInternal,
        sameDateAllocations: sameDateRows,
        targetEvent: { location, latitude, longitude, startTime, endTime, venueAreaM2 },
      })
      plans.push(plan)
    }

    res.json({
      success: true,
      data: {
        coordinates: resolvedCoords,
        plans,
        hasAbnormalCondition: plans.some((p) => p.sourceType !== 'internal'),
      },
    })
  } catch (error) {
    console.error('analyzeAllocation error:', error)
    res.status(500).json({ success: false, error: 'Gagal menganalisis prediksi alokasi' })
  }
}
