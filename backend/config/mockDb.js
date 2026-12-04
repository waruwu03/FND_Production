import bcrypt from 'bcryptjs'
import fs from 'fs'

const now = () => new Date()

function logQuery(sql, params, result, error) {
  try {
    const timestamp = new Date().toISOString()
    const logMsg = `[${timestamp}] SQL: ${sql.replace(/\s+/g, ' ')}\nParams: ${JSON.stringify(params)}\nResult: ${JSON.stringify(result)}\nError: ${error ? error.stack || error.message || error : 'None'}\n-----------------------------------\n`
    fs.appendFileSync('./query_log.txt', logMsg)
  } catch (_err) {
    // Ignore logging errors
  }
}

function normalizeDateStr(val) {
  if (!val) return ''
  if (val instanceof Date) return val.toISOString().slice(0, 10)
  return String(val).slice(0, 10)
}

const defaultPasswordHash = bcrypt.hashSync('password123', 8)
const crewPasswordHash = bcrypt.hashSync('crew123', 8)

const mockUsers = [
  {
    id: 1,
    name: 'Admin User',
    email: 'admin@fnd.com',
    password: defaultPasswordHash,
    role: 'admin',
    phone: '081234567890',
    avatar_url: null,
    created_at: now(),
  },
  {
    id: 2,
    name: 'Client One',
    email: 'client@fnd.com',
    password: defaultPasswordHash,
    role: 'client',
    phone: '081234567891',
    avatar_url: null,
    created_at: now(),
  },
  {
    id: 3,
    name: 'Rian Setiawan',
    email: 'crew@fnd.com',
    password: defaultPasswordHash,
    role: 'crew',
    phone: '082222222222',
    avatar_url: null,
    created_at: now(),
  },
  {
    id: 4,
    name: 'Maya Putri',
    email: 'maya@fnd.com',
    password: crewPasswordHash,
    role: 'crew',
    phone: '083333333333',
    avatar_url: null,
    created_at: now(),
  },
  {
    id: 5,
    name: 'Anton Pratama',
    email: 'anton@fnd.com',
    password: crewPasswordHash,
    role: 'crew',
    phone: '084444444444',
    avatar_url: null,
    created_at: now(),
  },
]

const mockRefreshTokens = []

const mockEvents = [
  {
    id: 1,
    name: 'Wedding Andi & Sinta',
    type: 'Wedding',
    event_date: '2026-06-15',
    location: 'Ballroom Hotel Mulia, Senayan, Jakarta',
    notes: 'Paket Full Ambience & Warm Lighting Rig',
    status: 'deal',
    client_id: 2,
    client_name: 'Client One',
    client_phone: '081234567891',
    total_amount: 15000000,
    dp_amount: 7500000,
    paid_amount: 7500000,
    discount_price: 0,
    logistics_price: 500000,
    reference_images: [
      'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?w=800&q=80',
    ],
    created_at: now(),
  },
  {
    id: 2,
    name: 'Corporate Summit PT Nusantara',
    type: 'Corporate Event',
    event_date: '2026-06-20',
    location: 'Trans Luxury Convention Center, Bandung',
    notes: 'Stage lighting, FOH Sound System, dan LED Wall P2.9',
    status: 'running',
    client_id: 2,
    client_name: 'Client One',
    client_phone: '081234567891',
    total_amount: 25000000,
    dp_amount: 12500000,
    paid_amount: 12500000,
    discount_price: 500000,
    logistics_price: 1000000,
    reference_images: [
      'https://images.unsplash.com/photo-1511578314322-379afb476865?w=800&q=80',
    ],
    created_at: now(),
  },
  {
    id: 3,
    name: 'Gala Dinner & Awarding Night',
    type: 'Corporate Event',
    event_date: '2026-07-10',
    location: 'Ritz-Carlton Mega Kuningan, Jakarta',
    notes: 'Menunggu konfirmasi jadwal survey teknis',
    status: 'pending',
    client_id: 2,
    client_name: 'Client One',
    client_phone: '081234567891',
    total_amount: 18500000,
    dp_amount: 9250000,
    paid_amount: 0,
    discount_price: 0,
    logistics_price: 500000,
    reference_images: [],
    created_at: now(),
  },
]

const mockEquipment = [
  { id: 1, name: 'Lighting Rig Moving Head Beam 230W', description: 'Main stage moving head rig package', category: 'Lighting', total_stock: 10, available_stock: 7, image_url: null, created_at: now() },
  { id: 2, name: 'Sound System Line Array FOH 10KVA', description: 'FOH and stage monitor audio package', category: 'Audio', total_stock: 5, available_stock: 3, image_url: null, created_at: now() },
  { id: 3, name: 'LED Screen Videotron Indoor P2.9', description: 'High-refresh indoor LED cabinet module', category: 'Display', total_stock: 4, available_stock: 3, image_url: null, created_at: now() },
  { id: 4, name: 'Digital Mixing Console 32-Channel', description: 'Professional digital audio mixer + stagebox', category: 'Audio', total_stock: 3, available_stock: 3, image_url: null, created_at: now() },
  { id: 5, name: 'Rigging Truss System Aluminium 12x8m', description: 'Heavy duty aluminium box truss structure', category: 'Stage & Rigging', total_stock: 2, available_stock: 2, image_url: null, created_at: now() },
]

const mockCrew = [
  { id: 1, user_id: 3, name: 'Rian Setiawan', role: 'Lighting Engineer', phone: '082222222222', status: 'on_job', created_at: now() },
  { id: 2, user_id: 4, name: 'Maya Putri', role: 'Sound Operator', phone: '083333333333', status: 'on_job', created_at: now() },
  { id: 3, user_id: 5, name: 'Anton Pratama', role: 'Visual & LED Technician', phone: '084444444444', status: 'available', created_at: now() },
]

const mockPayments = [
  { id: 1, event_id: 1, amount: 7500000, payment_type: 'dp', status: 'paid', proof_url: null, created_at: now(), event_name: 'Wedding Andi & Sinta', event_status: 'deal', client_name: 'Client One' },
  { id: 2, event_id: 2, amount: 12500000, payment_type: 'dp', status: 'paid', proof_url: null, created_at: now(), event_name: 'Corporate Summit PT Nusantara', event_status: 'running', client_name: 'Client One' },
]

const mockEventEquipment = [
  { id: 1, event_id: 1, equipment_id: 1, quantity: 3 },
  { id: 2, event_id: 2, equipment_id: 2, quantity: 2 },
  { id: 3, event_id: 2, equipment_id: 3, quantity: 1 },
]

const mockEventCrew = [
  { id: 1, event_id: 1, crew_id: 1, task: 'Lead Lighting Designer & Setup' },
  { id: 2, event_id: 2, crew_id: 2, task: 'FOH Sound Engineer' },
]

const mockEventCheckins = [
  {
    id: 1,
    event_id: 2,
    crew_user_id: 4,
    check_in_at: new Date(Date.now() - 3600 * 1000 * 2),
    check_out_at: null,
    latitude: -6.9261,
    longitude: 107.6365,
    updated_at: new Date(Date.now() - 3600 * 1000 * 2),
  },
]

const mockBookingLogs = [
  {
    id: 1,
    event_id: 1,
    user_id: 1,
    action: 'create',
    result: 'success',
    conflict_type: null,
    error_message: null,
    request_payload: JSON.stringify({ name: 'Wedding Andi & Sinta', eventDate: '2026-06-15', equipmentCount: 1, crewCount: 1 }),
    created_at: new Date(Date.now() - 3600 * 1000 * 24),
  },
  {
    id: 2,
    event_id: 2,
    user_id: 1,
    action: 'create',
    result: 'success',
    conflict_type: null,
    error_message: null,
    request_payload: JSON.stringify({ name: 'Corporate Summit PT Nusantara', eventDate: '2026-06-20', equipmentCount: 2, crewCount: 1 }),
    created_at: new Date(Date.now() - 3600 * 1000 * 12),
  },
  {
    id: 3,
    event_id: null,
    user_id: 2,
    action: 'create',
    result: 'conflict',
    conflict_type: 'EQUIPMENT_SCHEDULE_CONFLICT',
    error_message: 'Konflik Jadwal Peralatan: "Lighting Rig Moving Head Beam 230W" pada tanggal 2026-06-15 tidak mencukupi (digunakan pada event: "Wedding Andi & Sinta"). Sisa unit tersedia: 7, diminta: 8.',
    request_payload: JSON.stringify({ name: 'Festival Musik Kampus', eventDate: '2026-06-15', equipmentCount: 1, crewCount: 0 }),
    created_at: new Date(Date.now() - 3600 * 1000 * 5),
  },
  {
    id: 4,
    event_id: null,
    user_id: 2,
    action: 'create',
    result: 'conflict',
    conflict_type: 'CREW_SCHEDULE_CONFLICT',
    error_message: 'Konflik Jadwal Kru: "Rian Setiawan" sudah bertugas di event "Wedding Andi & Sinta" pada tanggal 2026-06-15.',
    request_payload: JSON.stringify({ name: 'Resepsi Gedung Serbaguna', eventDate: '2026-06-15', equipmentCount: 1, crewCount: 1 }),
    created_at: new Date(Date.now() - 3600 * 1000 * 2),
  },
]

const mockNotifications = [
  {
    id: 1,
    title: 'Booking Baru Menunggu Konfirmasi',
    message: 'Gala Dinner & Awarding Night pada 2026-07-10 membutuhkan verifikasi jadwal survey.',
    type: 'booking',
    is_read: false,
    created_at: new Date(Date.now() - 3600 * 1000 * 3),
  },
  {
    id: 2,
    title: 'Pencegahan Overbooking Aktif (Pessimistic Lock)',
    message: 'Sistem menolak 2 permintaan konflik jadwal pada tanggal 2026-06-15 melalui mekanisme SELECT ... FOR UPDATE.',
    type: 'system',
    is_read: false,
    created_at: new Date(Date.now() - 3600 * 1000 * 1),
  },
]

let nextId = 200

// ── Mutex Lock Antrean Transaksi untuk Meniru Pessimistic Locking InnoDB ──
let txLockChain = Promise.resolve()
function acquireTxLock() {
  let releaseFn
  const nextLock = new Promise((resolve) => {
    releaseFn = resolve
  })
  const waitPromise = txLockChain
  txLockChain = txLockChain.then(() => nextLock)
  return waitPromise.then(() => releaseFn)
}

function createStateSnapshot() {
  return {
    events: JSON.parse(JSON.stringify(mockEvents)),
    equipment: JSON.parse(JSON.stringify(mockEquipment)),
    crew: JSON.parse(JSON.stringify(mockCrew)),
    eventEquipment: JSON.parse(JSON.stringify(mockEventEquipment)),
    eventCrew: JSON.parse(JSON.stringify(mockEventCrew)),
    payments: JSON.parse(JSON.stringify(mockPayments)),
    checkins: JSON.parse(JSON.stringify(mockEventCheckins)),
    nextId,
  }
}

function restoreStateSnapshot(snap) {
  if (!snap) return
  mockEvents.splice(0, mockEvents.length, ...snap.events)
  mockEquipment.splice(0, mockEquipment.length, ...snap.equipment)
  mockCrew.splice(0, mockCrew.length, ...snap.crew)
  mockEventEquipment.splice(0, mockEventEquipment.length, ...snap.eventEquipment)
  mockEventCrew.splice(0, mockEventCrew.length, ...snap.eventCrew)
  mockPayments.splice(0, mockPayments.length, ...snap.payments)
  mockEventCheckins.splice(0, mockEventCheckins.length, ...snap.checkins)
  nextId = snap.nextId
}

function selectUsers(sql, params) {
  if (sql.includes('LIKE ?')) {
    const term = String(params[0] || '').replace(/%/g, '').toLowerCase()
    return mockUsers
      .filter((u) => u.role === 'client' && (u.name.toLowerCase().includes(term) || u.email.toLowerCase().includes(term)))
      .slice(0, 5)
      .map((u) => ({ id: u.id, name: u.name, email: u.email, role: u.role }))
  }
  if (sql.includes('WHERE email = ?')) {
    return mockUsers.filter((user) => user.email === params[0])
  }
  if (sql.includes('WHERE id = ?')) {
    return mockUsers.filter((user) => user.id === Number(params[0]))
  }
  if (sql.includes('role = ?')) {
    return mockUsers.filter((user) => user.role === params[0]).map((user) => ({
      ...user,
      full_name: user.name,
      password: undefined,
    }))
  }
  return mockUsers.map((user) => ({ ...user, full_name: user.name, password: undefined }))
}

function selectRefreshTokens(params) {
  const tokenHash = params[0]
  const session = mockRefreshTokens.find((entry) => entry.token_hash === tokenHash && !entry.revoked_at && entry.expires_at > now())
  if (!session) return []
  const user = mockUsers.find((entry) => entry.id === session.user_id)
  return user ? [{ ...session, ...user }] : []
}

function insertByTable(sql, params) {
  if (sql.includes('INTO booking_logs')) {
    const row = {
      id: nextId++,
      event_id: params[0] ?? null,
      user_id: params[1] ?? null,
      action: params[2] || 'create',
      result: params[3] || 'success',
      conflict_type: params[4] ?? null,
      error_message: params[5] ?? null,
      request_payload: params[6] ?? null,
      created_at: now(),
    }
    mockBookingLogs.unshift(row)
    return { insertId: row.id }
  }

  if (sql.includes('INTO refresh_tokens')) {
    mockRefreshTokens.push({
      id: nextId++,
      user_id: params[0],
      token_hash: params[1],
      user_agent: params[2],
      ip_address: params[3],
      expires_at: params[4],
      revoked_at: null,
      created_at: now(),
    })
    return { insertId: nextId - 1 }
  }

  // --- Junction tables FIRST (before base tables to avoid substring match) ---
  if (sql.includes('INTO event_equipment')) {
    const row = { id: nextId++, event_id: Number(params[0]), equipment_id: Number(params[1]), quantity: Number(params[2]) }
    mockEventEquipment.push(row)
    return { insertId: row.id }
  }

  if (sql.includes('INTO event_crew')) {
    const row = { id: nextId++, event_id: Number(params[0]), crew_id: Number(params[1]), task: params[2] || 'Support' }
    mockEventCrew.push(row)
    const crew = mockCrew.find((c) => c.id === Number(params[1]))
    if (crew) crew.status = 'on_job'
    return { insertId: row.id }
  }

  if (sql.includes('INTO event_checkins')) {
    const eventId = Number(params[0])
    const crewUserId = Number(params[1])
    const existing = mockEventCheckins.find((ci) => ci.event_id === eventId && ci.crew_user_id === crewUserId)
    if (existing) {
      if (sql.includes('check_out_at')) {
        existing.check_out_at = now()
      } else {
        existing.check_in_at = existing.check_in_at || now()
      }
      existing.latitude = params[2] ?? existing.latitude
      existing.longitude = params[3] ?? existing.longitude
      existing.updated_at = now()
      return { insertId: existing.id, affectedRows: 2 }
    }
    const row = {
      id: nextId++,
      event_id: eventId,
      crew_user_id: crewUserId,
      check_in_at: now(),
      check_out_at: sql.includes('check_out_at') ? now() : null,
      latitude: params[2] ?? null,
      longitude: params[3] ?? null,
      updated_at: now(),
    }
    mockEventCheckins.push(row)
    return { insertId: row.id }
  }

  if (sql.includes('INTO payments')) {
    const eventId = Number(params[0])
    const ev = mockEvents.find((e) => e.id === eventId)
    const client = mockUsers.find((u) => u.id === ev?.client_id)
    const row = {
      id: nextId++,
      event_id: eventId,
      amount: Number(params[1]),
      payment_type: params[2] || 'dp',
      status: params[3] || 'unpaid',
      proof_url: params[4] || null,
      created_at: now(),
      event_name: ev?.name || 'Event',
      event_status: ev?.status || 'pending',
      client_name: client?.name || ev?.client_name || 'Client',
    }
    mockPayments.unshift(row)
    return { insertId: row.id }
  }

  if (sql.includes('INTO users')) {
    const row = { id: nextId++, name: params[0], email: params[1], password: params[2], role: params[3], phone: params[4] ?? null, avatar_url: null, created_at: now() }
    mockUsers.push(row)
    return { insertId: row.id }
  }

  if (sql.includes('INTO crew')) {
    const hasUserId = sql.includes('(user_id')
    const row = hasUserId
      ? { id: nextId++, user_id: params[0], name: params[1], role: params[2], phone: params[3] ?? null, status: 'available', created_at: now() }
      : { id: nextId++, user_id: null, name: params[0], role: params[1], phone: params[2] ?? null, status: 'available', created_at: now() }
    mockCrew.push(row)
    return { insertId: row.id }
  }

  if (sql.includes('INTO equipment')) {
    const row = {
      id: nextId++,
      name: params[0],
      total_stock: Number(params[1]),
      available_stock: Number(params[2]),
      category: params[3] ?? null,
      description: params[4] ?? null,
      image_url: null,
      created_at: now(),
    }
    mockEquipment.push(row)
    return { insertId: row.id }
  }

  if (sql.includes('INTO events')) {
    let parsedImages = []
    const rawImages = sql.includes('discount_price') ? params[11] : params[9]
    if (rawImages) {
      try {
        parsedImages = typeof rawImages === 'string' ? JSON.parse(rawImages) : rawImages
      } catch (_) {
        parsedImages = []
      }
    }
    const row = {
      id: nextId++,
      name: params[0],
      type: params[1],
      event_date: normalizeDateStr(params[2]),
      location: params[3],
      notes: params[4] ?? null,
      client_id: Number(params[5]),
      total_amount: Number(params[6] ?? 0),
      dp_amount: Number(params[7] ?? 0),
      paid_amount: Number(params[8] ?? 0),
      discount_price: sql.includes('discount_price') ? Number(params[9] ?? 0) : 0,
      logistics_price: sql.includes('logistics_price') ? Number(params[10] ?? 0) : 0,
      reference_images: parsedImages,
      status: 'pending',
      created_at: now(),
    }
    const client = mockUsers.find((user) => user.id === row.client_id)
    row.client_name = client?.name || 'Client'
    row.client_phone = client?.phone || ''
    mockEvents.push(row)
    return { insertId: row.id }
  }

  return { insertId: nextId++ }
}

function applyUpdate(sql, params) {
  // --- DELETE statements ---
  if (sql.includes('DELETE FROM event_equipment')) {
    const eventId = Number(params[0])
    for (let i = mockEventEquipment.length - 1; i >= 0; i--) {
      if (mockEventEquipment[i].event_id === eventId) {
        mockEventEquipment.splice(i, 1)
      }
    }
    return { affectedRows: 1 }
  }

  if (sql.includes('DELETE FROM event_crew')) {
    const eventId = Number(params[0])
    if (params.length >= 2) {
      const crewId = Number(params[1])
      const idx = mockEventCrew.findIndex((ec) => ec.event_id === eventId && ec.crew_id === crewId)
      if (idx !== -1) mockEventCrew.splice(idx, 1)
      const crew = mockCrew.find((c) => c.id === crewId)
      if (crew) crew.status = 'available'
    } else {
      for (let i = mockEventCrew.length - 1; i >= 0; i--) {
        if (mockEventCrew[i].event_id === eventId) {
          mockEventCrew.splice(i, 1)
        }
      }
    }
    return { affectedRows: 1 }
  }

  if (sql.includes('DELETE FROM payments')) {
    const eventId = Number(params[0])
    for (let i = mockPayments.length - 1; i >= 0; i--) {
      if (mockPayments[i].event_id === eventId) {
        mockPayments.splice(i, 1)
      }
    }
    return { affectedRows: 1 }
  }

  if (sql.includes('DELETE FROM event_checkins')) {
    const eventId = Number(params[0])
    for (let i = mockEventCheckins.length - 1; i >= 0; i--) {
      if (mockEventCheckins[i].event_id === eventId) {
        mockEventCheckins.splice(i, 1)
      }
    }
    return { affectedRows: 1 }
  }

  if (sql.includes('DELETE FROM events')) {
    const eventId = Number(params[0])
    const idx = mockEvents.findIndex((e) => e.id === eventId)
    if (idx !== -1) mockEvents.splice(idx, 1)
    return { affectedRows: 1 }
  }

  if (sql.includes('DELETE FROM equipment')) {
    const eqId = Number(params[0])
    const idx = mockEquipment.findIndex((e) => e.id === eqId)
    if (idx !== -1) mockEquipment.splice(idx, 1)
    return { affectedRows: 1 }
  }

  if (sql.includes('DELETE FROM crew')) {
    const crewId = Number(params[0])
    const idx = mockCrew.findIndex((c) => c.id === crewId)
    if (idx !== -1) mockCrew.splice(idx, 1)
    return { affectedRows: 1 }
  }

  if (sql.includes('DELETE FROM users')) {
    const userId = Number(params[0])
    const idx = mockUsers.findIndex((u) => u.id === userId)
    if (idx !== -1) mockUsers.splice(idx, 1)
    return { affectedRows: 1 }
  }

  // --- UPDATE equipment ---
  if (sql.includes('UPDATE equipment')) {
    if (sql.includes('GREATEST(available_stock - ?')) {
      const qty = Number(params[0])
      const eqId = Number(params[1])
      const eq = mockEquipment.find((e) => e.id === eqId)
      if (eq) eq.available_stock = Math.max(0, Number(eq.available_stock) - qty)
      return { affectedRows: 1 }
    }
    if (sql.includes('available_stock = available_stock - ?')) {
      const qty = Number(params[0])
      const eqId = Number(params[1])
      const eq = mockEquipment.find((e) => e.id === eqId)
      if (eq) eq.available_stock = Number(eq.available_stock) - qty
      return { affectedRows: 1 }
    }
    if (sql.includes('LEAST(total_stock, available_stock + ?)')) {
      const qty = Number(params[0])
      const eqId = Number(params[1])
      const eq = mockEquipment.find((e) => e.id === eqId)
      if (eq) eq.available_stock = Math.min(Number(eq.total_stock), Number(eq.available_stock) + qty)
      return { affectedRows: 1 }
    }
    if (sql.includes('available_stock = available_stock + ?')) {
      const qty = Number(params[0])
      const eqId = Number(params[1])
      const eq = mockEquipment.find((e) => e.id === eqId)
      if (eq) eq.available_stock = Math.min(Number(eq.total_stock), Number(eq.available_stock) + qty)
      return { affectedRows: 1 }
    }
    if (sql.includes('SET image_url = ?')) {
      const eq = mockEquipment.find((e) => e.id === Number(params[1]))
      if (eq) eq.image_url = params[0]
      return { affectedRows: 1 }
    }
    if (sql.includes('SET name = ?')) {
      const eq = mockEquipment.find((e) => e.id === Number(params[5]))
      if (eq) {
        eq.name = params[0]
        eq.total_stock = Number(params[1])
        eq.available_stock = Number(params[2])
        eq.category = params[3]
        eq.description = params[4]
      }
      return { affectedRows: 1 }
    }
  }

  // --- UPDATE notifications ---
  if (sql.includes('UPDATE notifications')) {
    if (sql.includes('WHERE id = ?')) {
      const n = mockNotifications.find((item) => item.id === Number(params[0]))
      if (n) n.is_read = true
    } else {
      mockNotifications.forEach((item) => {
        item.is_read = true
      })
    }
    return { affectedRows: 1 }
  }

  // --- UPDATE payments ---
  if (sql.includes('UPDATE payments')) {
    if (sql.includes('SET proof_url = ? WHERE id = ?')) {
      const p = mockPayments.find((item) => item.id === Number(params[1]))
      if (p) p.proof_url = params[0]
      return { affectedRows: 1 }
    }
    if (sql.includes('SET amount = ?, status = ?, proof_url = ? WHERE id = ?')) {
      const p = mockPayments.find((item) => item.id === Number(params[3]))
      if (p) {
        p.amount = Number(params[0])
        p.status = params[1]
        p.proof_url = params[2]
      }
      return { affectedRows: 1 }
    }
  }

  // --- UPDATE refresh_tokens ---
  if (sql.includes('refresh_tokens SET revoked_at')) {
    mockRefreshTokens
      .filter((entry) => entry.token_hash === params[0] || entry.user_id === params[0])
      .forEach((entry) => {
        entry.revoked_at = now()
      })
    return { affectedRows: 1 }
  }

  // --- UPDATE events ---
  if (sql.includes('UPDATE events SET status = ? WHERE id = ?')) {
    const status = params[0]
    const eventId = Number(params[1])
    const event = mockEvents.find((e) => e.id === eventId)
    if (event) event.status = status
    return { affectedRows: 1 }
  }

  if (sql.includes('UPDATE events SET reference_images = ? WHERE id = ?')) {
    const eventId = Number(params[1])
    const event = mockEvents.find((e) => e.id === eventId)
    if (event) {
      try {
        event.reference_images = typeof params[0] === 'string' ? JSON.parse(params[0]) : params[0]
      } catch (_) {}
    }
    return { affectedRows: 1 }
  }

  if (sql.includes('UPDATE events SET paid_amount')) {
    const eventId = Number(params[params.length - 1])
    const event = mockEvents.find((e) => e.id === eventId)
    if (event) {
      if (sql.includes('paid_amount + ?') && !sql.includes('paid_amount - ?')) {
        event.paid_amount = Number(event.paid_amount || 0) + Number(params[0])
      } else if (sql.includes('paid_amount - ? + ?')) {
        event.paid_amount = Math.max(0, Number(event.paid_amount || 0) - Number(params[0]) + Number(params[1]))
      } else if (sql.includes('paid_amount - ?')) {
        event.paid_amount = Math.max(0, Number(event.paid_amount || 0) - Number(params[0]))
      }
    }
    return { affectedRows: 1 }
  }

  if (sql.includes('UPDATE events SET dp_amount')) {
    const eventId = Number(params[params.length - 1])
    const event = mockEvents.find((e) => e.id === eventId)
    if (event) {
      if (sql.includes('dp_amount + ?') && !sql.includes('dp_amount - ?')) {
        event.dp_amount = Number(event.dp_amount || 0) + Number(params[0])
      } else if (sql.includes('dp_amount - ? + ?')) {
        event.dp_amount = Math.max(0, Number(event.dp_amount || 0) - Number(params[0]) + Number(params[1]))
      }
    }
    return { affectedRows: 1 }
  }

  if (sql.includes('UPDATE events')) {
    const eventId = Number(params[params.length - 1])
    const event = mockEvents.find((e) => e.id === eventId)
    if (event) {
      event.name = params[0] ?? event.name
      event.type = params[1] ?? event.type
      event.event_date = params[2] ? normalizeDateStr(params[2]) : event.event_date
      event.location = params[3] ?? event.location
      event.notes = params[4] !== undefined ? params[4] : event.notes
      event.status = params[5] ?? event.status
      event.total_amount = params[6] !== undefined ? Number(params[6]) : event.total_amount
      event.dp_amount = params[7] !== undefined ? Number(params[7]) : event.dp_amount
      if (sql.includes('discount_price = ?')) {
        event.discount_price = params[8] !== undefined ? Number(params[8]) : event.discount_price
        event.logistics_price = params[9] !== undefined ? Number(params[9]) : event.logistics_price
        if (params[10] !== undefined) {
          try {
            event.reference_images = typeof params[10] === 'string' ? JSON.parse(params[10]) : params[10]
          } catch (_) {}
        }
      } else if (sql.includes('reference_images = ?')) {
        try {
          event.reference_images = typeof params[8] === 'string' ? JSON.parse(params[8]) : params[8]
        } catch (_) {}
      }
    }
    return { affectedRows: 1 }
  }

  if (sql.includes('users SET avatar_url = NULL')) {
    const user = mockUsers.find((entry) => entry.id === Number(params[0]))
    if (user) user.avatar_url = null
  } else if (sql.includes('users SET avatar_url = ?')) {
    const user = mockUsers.find((entry) => entry.id === Number(params[1]))
    if (user) user.avatar_url = params[0]
  } else if (sql.includes('users SET name')) {
    const user = mockUsers.find((entry) => entry.id === Number(params[params.length - 1]))
    if (user) {
      if (params[0]) user.name = params[0]
      if (params.length >= 3) user.phone = params[1]
    }
  } else if (sql.includes('users SET password')) {
    const user = mockUsers.find((entry) => entry.id === Number(params[1]))
    if (user) user.password = params[0]
  }

  if (sql.includes("UPDATE crew SET status = 'on_job' WHERE id = ?")) {
    const crew = mockCrew.find((c) => c.id === Number(params[0]))
    if (crew) crew.status = 'on_job'
  } else if (sql.includes("UPDATE crew SET status = 'available' WHERE id = ?")) {
    const crew = mockCrew.find((c) => c.id === Number(params[0]))
    if (crew) crew.status = 'available'
  } else if (sql.includes('UPDATE crew SET status = ?')) {
    const status = params[0]
    const crewId = Number(params[1])
    const crew = mockCrew.find((c) => c.id === crewId)
    if (crew) crew.status = status === 'tersedia' ? 'available' : status
  } else if (sql.includes('UPDATE crew SET')) {
    const crewId = Number(params[params.length - 1])
    const crew = mockCrew.find((c) => c.id === crewId)
    if (crew) {
      if (params[0] != null) crew.name = params[0]
      if (params[1] != null) crew.role = params[1]
      if (params[2] != null) crew.phone = params[2]
      if (params[3] != null) crew.status = params[3] === 'tersedia' ? 'available' : params[3]
    }
  }

  return { affectedRows: 1 }
}

export const mockPool = {
  isMock: true,

  queryInternal: async (sql, params = []) => {
    // --- 0. Ping / DB status ---
    if (sql.includes('SELECT 1')) {
      return [[{ 1: 1 }], []]
    }
    if (sql.includes('SELECT DATABASE()')) {
      return [[{ db: null, user: 'mock@localhost' }], []]
    }

    // --- 1. booking_logs ---
    if (sql.includes('SELECT') && sql.includes('booking_logs')) {
      const limitMatch = sql.match(/LIMIT\s+(\d+)/i)
      const limit = limitMatch ? Number(limitMatch[1]) : 100
      const rows = mockBookingLogs.slice(0, limit).map((log) => {
        const u = mockUsers.find((user) => user.id === Number(log.user_id))
        const ev = log.event_id ? mockEvents.find((e) => e.id === Number(log.event_id)) : null
        return {
          ...log,
          user_name: u?.name || 'System / User',
          user_role: u?.role || 'client',
          event_name: ev?.name || null,
        }
      })
      return [rows, []]
    }

    // --- 2. notifications ---
    if (sql.includes('SELECT') && sql.includes('FROM notifications')) {
      if (sql.includes('COUNT(*)')) {
        const unread = mockNotifications.filter((n) => !n.is_read).length
        return [[{ unread }], []]
      }
      return [mockNotifications, []]
    }

    // --- 3. event_checkins ---
    if (sql.includes('SELECT') && sql.includes('event_checkins')) {
      if (sql.includes('WHERE') && params.length >= 1) {
        const eventId = Number(params[0])
        if (sql.includes('crew_user_id = ?')) {
          const userId = Number(params[1])
          return [mockEventCheckins.filter((ci) => ci.event_id === eventId && ci.crew_user_id === userId), []]
        }
        const rows = mockEventCheckins
          .filter((ci) => ci.event_id === eventId)
          .map((ci) => {
            const u = mockUsers.find((user) => user.id === Number(ci.crew_user_id))
            return {
              ...ci,
              crew_name: u?.name || 'Crew Member',
              crew_email: u?.email || '',
            }
          })
        return [rows, []]
      }
      return [mockEventCheckins, []]
    }

    // --- 4. event_equipment (termasuk agregasi SUM(ee.quantity) berbasis tanggal!) ---
    if (sql.includes('SELECT') && sql.includes('event_equipment')) {
      // Kueri Persamaan (2.1): COALESCE(SUM(ee.quantity), 0) AS total_booked
      if (sql.includes('SUM(ee.quantity)')) {
        // Bentuk 1: GROUP BY ee.equipment_id (untuk daftar semua peralatan pada tanggal tertentu)
        if (sql.includes('GROUP BY ee.equipment_id')) {
          const targetDate = normalizeDateStr(params[0])
          const excludeEventId = params.length >= 2 ? Number(params[1]) : null
          const grouped = new Map()

          for (const ee of mockEventEquipment) {
            const ev = mockEvents.find((e) => e.id === Number(ee.event_id))
            if (!ev) continue
            if (['cancel', 'selesai'].includes(String(ev.status).toLowerCase())) continue
            if (normalizeDateStr(ev.event_date) !== targetDate) continue
            if (excludeEventId && Number(ev.id) === excludeEventId) continue

            const eqId = Number(ee.equipment_id)
            const cur = grouped.get(eqId) || { equipment_id: eqId, total_booked: 0, eventSet: new Set() }
            cur.total_booked += Number(ee.quantity)
            if (ev.name) cur.eventSet.add(ev.name)
            grouped.set(eqId, cur)
          }

          const rows = Array.from(grouped.values()).map((g) => ({
            equipment_id: g.equipment_id,
            total_booked: g.total_booked,
            event_names: Array.from(g.eventSet).join(', '),
          }))
          return [rows, []]
        }

        // Bentuk 2: WHERE ee.equipment_id = ? AND e.event_date = ? [AND e.id != ?]
        const eqId = Number(params[0])
        const targetDate = normalizeDateStr(params[1])
        const excludeEventId = sql.includes('e.id != ?') && params.length >= 3 ? Number(params[2]) : null

        let totalBooked = 0
        const eventNames = new Set()

        for (const ee of mockEventEquipment) {
          if (Number(ee.equipment_id) !== eqId) continue
          const ev = mockEvents.find((e) => e.id === Number(ee.event_id))
          if (!ev) continue
          if (['cancel', 'selesai'].includes(String(ev.status).toLowerCase())) continue
          if (normalizeDateStr(ev.event_date) !== targetDate) continue
          if (excludeEventId && Number(ev.id) === excludeEventId) continue

          totalBooked += Number(ee.quantity)
          if (ev.name) eventNames.add(ev.name)
        }

        return [
          [
            {
              total_booked: totalBooked,
              event_names: eventNames.size > 0 ? Array.from(eventNames).join(', ') : null,
            },
          ],
          [],
        ]
      }

      if (sql.includes('WHERE') && params.length >= 1) {
        const eventId = Number(params[0])
        const rows = mockEventEquipment
          .filter((ee) => ee.event_id === eventId)
          .map((ee) => {
            const eq = mockEquipment.find((e) => e.id === ee.equipment_id)
            return {
              id: eq?.id || ee.equipment_id,
              equipment_id: ee.equipment_id,
              name: eq?.name || 'Unknown',
              category: eq?.category || 'General',
              quantity: ee.quantity,
            }
          })
        return [rows, []]
      }
      return [mockEventEquipment, []]
    }

    // --- 5. event_crew (termasuk pengecekan konflik jadwal kru pada tanggal yang sama!) ---
    if (sql.includes('SELECT') && sql.includes('event_crew')) {
      // Kueri konflik jadwal kru pada tanggal tertentu: e.event_date = ?
      if (sql.includes('e.event_date = ?')) {
        // Bentuk 1: Semua kru yang sibuk pada tanggal tertentu (untuk GET /api/crew?date=...)
        if (!sql.includes('ec.crew_id IN') && !sql.includes('ec.crew_id =')) {
          const targetDate = normalizeDateStr(params[0])
          const excludeEventId = params.length >= 2 ? Number(params[1]) : null
          const rows = []
          for (const ec of mockEventCrew) {
            const ev = mockEvents.find((e) => e.id === Number(ec.event_id))
            if (!ev) continue
            if (['cancel', 'selesai'].includes(String(ev.status).toLowerCase())) continue
            if (normalizeDateStr(ev.event_date) !== targetDate) continue
            if (excludeEventId && Number(ev.id) === excludeEventId) continue
            const cr = mockCrew.find((c) => c.id === Number(ec.crew_id))
            rows.push({
              crew_id: Number(ec.crew_id),
              id: Number(ec.crew_id),
              crew_name: cr?.name || 'Crew',
              name: cr?.name || 'Crew',
              event_name: ev.name,
              event_date: ev.event_date,
            })
          }
          return [rows, []]
        }

        // Bentuk 2: WHERE ec.crew_id IN (...) AND e.event_date = ? [AND e.id != ?]
        // atau WHERE ec.crew_id = ? AND e.event_date = ? AND ... AND ec.event_id != ?
        const hasExclude = sql.includes('e.id != ?') || sql.includes('ec.event_id != ?')
        const excludeEventId = hasExclude ? Number(params[params.length - 1]) : null
        const dateParamIdx = hasExclude ? params.length - 2 : params.length - 1
        const targetDate = normalizeDateStr(params[dateParamIdx])
        const crewIds = params.slice(0, dateParamIdx).map(Number)

        const busyRows = []
        for (const ec of mockEventCrew) {
          if (!crewIds.includes(Number(ec.crew_id))) continue
          const ev = mockEvents.find((e) => e.id === Number(ec.event_id))
          if (!ev) continue
          if (['cancel', 'selesai'].includes(String(ev.status).toLowerCase())) continue
          if (normalizeDateStr(ev.event_date) !== targetDate) continue
          if (excludeEventId && Number(ev.id) === excludeEventId) continue

          const cr = mockCrew.find((c) => c.id === Number(ec.crew_id))
          busyRows.push({
            id: cr?.id || ec.crew_id,
            name: cr?.name || 'Crew',
            crew_name: cr?.name || 'Crew',
            event_name: ev.name,
            event_date: ev.event_date,
          })
        }
        return [busyRows, []]
      }

      if (sql.includes('WHERE') && params.length >= 1) {
        if (sql.includes('c.user_id') && !sql.includes('ec.event_id = ?')) {
          const userId = Number(params[0])
          const rows = mockEventCrew
            .filter((ec) => {
              const crew = mockCrew.find((c) => c.id === ec.crew_id)
              return crew && crew.user_id === userId
            })
            .map((ec) => {
              const event = mockEvents.find((e) => e.id === ec.event_id)
              return { ...(event || {}), task: ec.task }
            })
          return [rows, []]
        }
        if (sql.includes('ec.event_id = ?') && sql.includes('c.user_id = ?') && params.length >= 2) {
          const eventId = Number(params[0])
          const userId = Number(params[1])
          const rows = mockEventCrew.filter((ec) => {
            if (ec.event_id !== eventId) return false
            const crew = mockCrew.find((c) => c.id === ec.crew_id)
            return crew && crew.user_id === userId
          })
          return [rows, []]
        }
        if (sql.includes('ec.crew_id = ?') && params.length >= 1) {
          const crewId = Number(params[0])
          const rows = mockEventCrew.filter((ec) => {
            if (ec.crew_id !== crewId) return false
            const ev = mockEvents.find((e) => e.id === ec.event_id)
            return ev && !['selesai', 'cancel'].includes(String(ev.status).toLowerCase())
          })
          return [rows, []]
        }
        // Lookup by event_id only (getEvent / updateEventWithLocking)
        const eventId = Number(params[0])
        const rows = mockEventCrew
          .filter((ec) => ec.event_id === eventId)
          .map((ec) => {
            const c = mockCrew.find((cr) => cr.id === ec.crew_id)
            return {
              id: c?.id || ec.crew_id,
              crew_id: ec.crew_id,
              name: c?.name || 'Unknown',
              role: c?.role || 'Support',
              status: c?.status || 'available',
              task: ec.task,
            }
          })
        return [rows, []]
      }
      return [mockEventCrew, []]
    }

    // --- 6. Base tables ---
    if (sql.includes('SELECT') && sql.includes('FROM refresh_tokens')) {
      return [selectRefreshTokens(params), []]
    }

    if (sql.includes('SELECT') && sql.includes('FROM events')) {
      if (sql.includes('LIKE ?')) {
        const term = String(params[0] || '').replace(/%/g, '').toLowerCase()
        return [
          mockEvents
            .filter(
              (e) =>
                e.name.toLowerCase().includes(term) ||
                (e.type || '').toLowerCase().includes(term) ||
                (e.location || '').toLowerCase().includes(term)
            )
            .slice(0, 5),
          [],
        ]
      }
      if (sql.includes('WHERE') && (sql.includes('e.id =') || sql.includes('id =')) && params.length >= 1) {
        const eventId = Number(params[0])
        const row = mockEvents.find((e) => e.id === eventId)
        if (!row) return [[], []]
        const client = mockUsers.find((u) => u.id === row.client_id)
        return [
          [
            {
              ...row,
              client_name: client?.name || row.client_name,
              client_email: client?.email || 'client@fnd.com',
              client_phone: client?.phone || row.client_phone,
            },
          ],
          [],
        ]
      }
      let result = [...mockEvents]
      if (sql.includes('client_id = ?')) {
        const clientId = Number(params[0])
        result = result.filter((e) => e.client_id === clientId)
      }
      if (sql.includes('status = ?')) {
        const statusParam = sql.includes('client_id = ?') ? params[1] : params[0]
        result = result.filter((e) => e.status === statusParam)
      }
      result.sort((a, b) => String(b.event_date).localeCompare(String(a.event_date)))
      return [result, []]
    }

    if (sql.includes('SELECT') && sql.includes('FROM equipment')) {
      if (sql.includes('LIKE ?')) {
        const term = String(params[0] || '').replace(/%/g, '').toLowerCase()
        return [
          mockEquipment
            .filter((e) => e.name.toLowerCase().includes(term) || (e.category || '').toLowerCase().includes(term))
            .slice(0, 5),
          [],
        ]
      }
      if (sql.includes('WHERE') && params.length >= 1) {
        if (sql.includes('category = ?')) {
          return [mockEquipment.filter((e) => e.category === params[0]), []]
        }
        if (sql.includes('IN (')) {
          const ids = params.map(Number)
          const rows = mockEquipment
            .filter((e) => ids.includes(Number(e.id)))
            .sort((a, b) => a.id - b.id)
          return [rows, []]
        }
        const row = mockEquipment.find((e) => e.id === Number(params[0]))
        return [row ? [row] : [], []]
      }
      return [mockEquipment, []]
    }

    if (sql.includes('SELECT') && sql.includes('FROM crew')) {
      if (sql.includes('LIKE ?')) {
        const term = String(params[0] || '').replace(/%/g, '').toLowerCase()
        return [
          mockCrew
            .filter((c) => c.name.toLowerCase().includes(term) || (c.role || '').toLowerCase().includes(term))
            .slice(0, 5),
          [],
        ]
      }
      if (sql.includes('WHERE') && params.length >= 1) {
        if (sql.includes('user_id = ?')) {
          return [mockCrew.filter((c) => c.user_id === Number(params[0])), []]
        }
        if (sql.includes('status = ?')) {
          return [mockCrew.filter((c) => c.status === params[0]), []]
        }
        if (sql.includes('IN (')) {
          const ids = params.map(Number)
          const rows = mockCrew
            .filter((c) => ids.includes(Number(c.id)))
            .sort((a, b) => a.id - b.id)
          return [rows, []]
        }
        const row = mockCrew.find((c) => c.id === Number(params[0]))
        return [row ? [row] : [], []]
      }
      return [mockCrew, []]
    }

    if (sql.includes('SELECT') && sql.includes('FROM payments')) {
      if (sql.includes('WHERE') && params.length >= 1) {
        if (sql.includes('p.status = ?')) {
          return [mockPayments.filter((p) => p.status === params[0]), []]
        }
        if (sql.includes('p.id = ?') || sql.includes('WHERE id = ?')) {
          const paymentId = Number(params[0])
          return [mockPayments.filter((p) => p.id === paymentId), []]
        }
        const eventId = Number(params[0])
        return [mockPayments.filter((p) => p.event_id === eventId), []]
      }
      return [mockPayments, []]
    }

    if (sql.includes('SELECT') && sql.includes('FROM users')) {
      return [selectUsers(sql, params), []]
    }

    if (sql.includes('INSERT')) {
      return [insertByTable(sql, params), []]
    }

    if (sql.includes('UPDATE') || sql.includes('DELETE')) {
      return [applyUpdate(sql, params), []]
    }

    return [[], []]
  },

  query: async (sql, params = []) => {
    try {
      const res = await mockPool.queryInternal(sql, params)
      logQuery(sql, params, res, null)
      const clonedRows = res[0] ? JSON.parse(JSON.stringify(res[0])) : res[0]
      return [clonedRows, res[1]]
    } catch (error) {
      logQuery(sql, params, null, error)
      throw error
    }
  },

  getConnection: async (options = {}) => {
    let releaseLock = null
    let snapshot = null

    const releaseMutexIfHeld = () => {
      if (releaseLock) {
        const fn = releaseLock
        releaseLock = null
        fn()
      }
    }

    return {
      query: async (sql, params) => mockPool.query(sql, params),
      beginTransaction: async () => {
        if (!options.skipLock && !releaseLock) {
          releaseLock = await acquireTxLock()
        }
        snapshot = createStateSnapshot()
      },
      commit: async () => {
        snapshot = null
        releaseMutexIfHeld()
      },
      rollback: async () => {
        if (snapshot) {
          restoreStateSnapshot(snapshot)
          snapshot = null
        }
        releaseMutexIfHeld()
      },
      release: () => {
        snapshot = null
        releaseMutexIfHeld()
      },
    }
  },

  end: async () => {},
}
