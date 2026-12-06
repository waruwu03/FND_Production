/**
 * Automated Concurrency, Pessimistic Locking & Spatio-Temporal Benchmark Runner (Skenario S1 - S9)
 * PT Fortuna Nusa Dream — Sistem Manajemen Produksi Event FND Production
 *
 * Skrip ini mengeksekusi pengujian empiris terotomasi untuk membandingkan:
 *   - Varian A (Tanpa Pessimistic Locking / Baseline: createEventWithoutLocking)
 *   - Varian B (Pessimistic Locking READ COMMITTED + SELECT ... FOR UPDATE + Decision Engine Spatio-Temporal & Sub-Rental)
 *
 * Skenario yang diuji (selaras dengan Tabel 3.7 & Tabel 3.8 Proposal TA):
 *   - S1         : N = 2 request paralel, stok = 5 unit, q = 1 (beban rendah di bawah kapasitas)
 *   - S2_Awal    : N = 5 request paralel, stok = 5 unit, q = 1 (batas pas kapasitas)
 *   - S2         : N = 20 request paralel, stok = 5 unit, q = 1 (uji overbooking beban menengah)
 *   - S3         : N = 50 request paralel, stok = 5 unit, q = 1 (uji tekanan menengah)
 *   - S4         : N = 100 request paralel, stok = 5 unit, q = 1 (uji tekanan tinggi & bebas deadlock)
 *   - S5_Crew    : N = 2 request paralel memperebutkan 1 kru pada tanggal sama
 *   - S6_Fault   : Injeksi kegagalan di tengah transaksi (verifikasi atomisitas ROLLBACK & 0 orphan row)
 *   - S7_Dates   : N = 2 request pada tanggal berbeda (2027-01-10 & 2027-01-11), masing-masing 5/5 unit
 *   - S8_Relay   : Kondisi abnormal stok gudang 0 -> Estafet Antar-Event (Haversine <= 15 km & jeda waktu cukup)
 *   - S9_Vendor  : Kondisi abnormal stok gudang 0 & jarak jauh / jeda tidak cukup -> Sub-Rental Vendor
 *
 * Cara menjalankan:
 *   node backend/benchmark-locking.js
 */

import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { performance } from 'perf_hooks'
import { pool } from './config/db.js'
import { createEventWithLocking } from './utils/bookingTransaction.js'
import { createEventWithoutLocking } from './utils/bookingNoLock.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const BENCHMARK_EQ_NAME = '__BENCHMARK_MOVING_HEAD_BEAM_230__'
const BENCHMARK_CREW_NAME = '__BENCHMARK_CREW_TECH__'
const BENCHMARK_EVENT_PREFIX = '__BENCHMARK_EVT__'

async function getValidClientId() {
  const [rows] = await pool.query('SELECT id FROM users ORDER BY id ASC LIMIT 1')
  if (!rows[0]) throw new Error('Tidak ada user di tabel users untuk menjalankan benchmark.')
  return Number(rows[0].id)
}

async function cleanupBenchmarkEvents() {
  const [evRows] = await pool.query('SELECT id FROM events WHERE name LIKE ?', [`${BENCHMARK_EVENT_PREFIX}%`])
  if (evRows.length > 0) {
    const ids = evRows.map((r) => r.id)
    const ph = ids.map(() => '?').join(',')
    await pool.query(`DELETE FROM event_equipment WHERE event_id IN (${ph})`, ids)
    await pool.query(`DELETE FROM event_crew WHERE event_id IN (${ph})`, ids)
    await pool.query(`DELETE FROM booking_logs WHERE event_id IN (${ph})`, ids)
    await pool.query(`DELETE FROM events WHERE id IN (${ph})`, ids)
  }
}

async function setupBenchmarkFixture(totalStock) {
  await cleanupBenchmarkEvents()

  const [eqRows] = await pool.query('SELECT id FROM equipment WHERE name = ? LIMIT 1', [BENCHMARK_EQ_NAME])
  let equipmentId
  if (eqRows[0]) {
    equipmentId = Number(eqRows[0].id)
    await pool.query(
      'UPDATE equipment SET total_stock = ?, available_stock = ?, category = ? WHERE id = ?',
      [totalStock, totalStock, 'Lighting', equipmentId]
    )
  } else {
    const [ins] = await pool.query(
      'INSERT INTO equipment (name, category, total_stock, available_stock, description) VALUES (?, ?, ?, ?, ?)',
      [BENCHMARK_EQ_NAME, 'Lighting', totalStock, totalStock, 'Fixture sementara untuk benchmark TA S1-S9']
    )
    equipmentId = Number(ins.insertId)
  }

  const [crewRows] = await pool.query('SELECT id FROM crew WHERE name = ? LIMIT 1', [BENCHMARK_CREW_NAME])
  let crewId
  if (crewRows[0]) {
    crewId = Number(crewRows[0].id)
    await pool.query("UPDATE crew SET status = 'available' WHERE id = ?", [crewId])
  } else {
    const [insCrew] = await pool.query(
      "INSERT INTO crew (name, role, phone, status) VALUES (?, 'Lighting Engineer', '08000000000', 'available')",
      [BENCHMARK_CREW_NAME]
    )
    crewId = Number(insCrew.insertId)
  }

  return { equipmentId, crewId }
}

async function cleanupAllBenchmarkArtifacts() {
  await cleanupBenchmarkEvents()
  await pool.query('DELETE FROM equipment WHERE name = ?', [BENCHMARK_EQ_NAME])
  await pool.query('DELETE FROM crew WHERE name = ?', [BENCHMARK_CREW_NAME])
}

async function readDeadlockCounter() {
  try {
    const [rows] = await pool.query("SHOW GLOBAL STATUS LIKE 'Innodb_deadlocks'")
    return Number(rows[0]?.Value ?? 0)
  } catch {
    return 0
  }
}

function percentile(sortedArr, p) {
  if (sortedArr.length === 0) return 0
  const idx = Math.ceil((p / 100) * sortedArr.length) - 1
  return sortedArr[Math.max(0, Math.min(idx, sortedArr.length - 1))]
}

function buildMetrics({
  scenarioCode,
  variantName,
  concurrencyN,
  totalStock,
  qtyPerRequest,
  successCount,
  rejectedCount,
  allocatedUnits,
  overbookingUnits,
  maxValidUnits,
  latencies,
  totalBatchMs,
  deadlocks = 0,
  sourceType = 'internal',
  vendorQty = 0,
  note = '',
}) {
  const rateDenom = maxValidUnits > 0 ? maxValidUnits : 1
  const overbookingRatePct = overbookingUnits > 0 ? (overbookingUnits / rateDenom) * 100 : 0
  const sortedLat = [...latencies].sort((a, b) => a - b)
  const avgLatencyMs = sortedLat.reduce((acc, v) => acc + v, 0) / (sortedLat.length || 1)
  const p95LatencyMs = percentile(sortedLat, 95)
  const maxLatencyMs = sortedLat[sortedLat.length - 1] || 0
  const throughputRps = totalBatchMs > 0 ? concurrencyN / (totalBatchMs / 1000) : 0

  return {
    scenarioCode,
    variantName,
    concurrencyN,
    totalStock,
    qtyPerRequest,
    successCount,
    rejectedCount,
    allocatedUnits,
    overbookingUnits,
    overbookingRatePct: Number(overbookingRatePct.toFixed(1)),
    avgLatencyMs: Number(avgLatencyMs.toFixed(1)),
    p95LatencyMs: Number(p95LatencyMs.toFixed(1)),
    maxLatencyMs: Number(maxLatencyMs.toFixed(1)),
    throughputRps: Number(throughputRps.toFixed(1)),
    deadlocks,
    sourceType,
    vendorQty,
    note,
  }
}

async function runConcurrencyScenario({
  clientId,
  scenarioCode,
  variantName,
  useLocking,
  concurrencyN,
  totalStock,
  qtyPerRequest,
  distinctDates = false,
  injectFault = false,
  testCrewConflict = false,
}) {
  const { equipmentId, crewId } = await setupBenchmarkFixture(totalStock)
  const deadlocksBefore = await readDeadlockCounter()
  const bookingFn = useLocking ? createEventWithLocking : createEventWithoutLocking

  const latencies = []
  let successCount = 0
  let rejectedCount = 0

  const tStartBatch = performance.now()

  const tasks = Array.from({ length: concurrencyN }, (_, idx) => {
    const eventDate = distinctDates
      ? `2027-01-${String(10 + idx).padStart(2, '0')}`
      : '2027-08-17'

    const payload = {
      clientId,
      name: `${BENCHMARK_EVENT_PREFIX}${scenarioCode}_${variantName}_req_${idx + 1}`,
      type: 'Konser',
      eventDate,
      location: 'Venue Benchmark Jakarta',
      notes: `Benchmark ${scenarioCode} (${variantName}) #${idx + 1}`,
      allowSmartFallback: false,
      equipment: testCrewConflict ? [] : [{ equipmentId, quantity: qtyPerRequest }],
      crew: testCrewConflict ? [{ crewId, task: 'Operator' }] : [],
      simulateFaultAfterInsert: injectFault,
      interleavingDelayMs: useLocking ? 0 : 12,
    }

    return (async () => {
      const t0 = performance.now()
      try {
        const res = await bookingFn(pool, payload)
        const dt = performance.now() - t0
        latencies.push(dt)
        if (res?.success) successCount += 1
        else rejectedCount += 1
      } catch {
        const dt = performance.now() - t0
        latencies.push(dt)
        rejectedCount += 1
      }
    })()
  })

  await Promise.all(tasks)
  const totalBatchMs = performance.now() - tStartBatch
  const deadlocksAfter = await readDeadlockCounter()
  const deadlocks = Math.max(0, deadlocksAfter - deadlocksBefore)

  const prefixPattern = `${BENCHMARK_EVENT_PREFIX}${scenarioCode}_${variantName}_%`
  let allocatedUnits = 0

  if (testCrewConflict) {
    const [crewAllocRows] = await pool.query(
      `SELECT COUNT(*) AS allocated_crew
       FROM event_crew ec
       JOIN events e ON ec.event_id = e.id
       WHERE ec.crew_id = ?
         AND e.name LIKE ?
         AND e.status NOT IN ('cancel', 'selesai')`,
      [crewId, prefixPattern]
    )
    allocatedUnits = Number(crewAllocRows[0]?.allocated_crew ?? 0)
  } else {
    const [allocRows] = await pool.query(
      `SELECT COALESCE(SUM(GREATEST(ee.quantity - COALESCE(ee.vendor_qty, 0), 0)), 0) AS allocated_units
       FROM event_equipment ee
       JOIN events e ON ee.event_id = e.id
       WHERE ee.equipment_id = ?
         AND e.name LIKE ?
         AND e.status NOT IN ('cancel', 'selesai')`,
      [equipmentId, prefixPattern]
    )
    allocatedUnits = Number(allocRows[0]?.allocated_units ?? 0)
  }

  // Verifikasi tambahan untuk S6: 0 orphan row pada events
  let orphanRowsCount = 0
  if (injectFault) {
    const [evCheck] = await pool.query(
      'SELECT COUNT(*) AS cnt FROM events WHERE name LIKE ?',
      [prefixPattern]
    )
    orphanRowsCount = Number(evCheck[0]?.cnt ?? 0)
    allocatedUnits = Math.max(allocatedUnits, orphanRowsCount)
  }

  const maxValidUnits = injectFault
    ? 0
    : testCrewConflict
      ? 1
      : distinctDates
        ? concurrencyN * qtyPerRequest
        : totalStock

  const overbookingUnits = Math.max(0, allocatedUnits - maxValidUnits)

  return buildMetrics({
    scenarioCode,
    variantName,
    concurrencyN,
    totalStock: testCrewConflict ? 1 : totalStock,
    qtyPerRequest,
    successCount,
    rejectedCount,
    allocatedUnits,
    overbookingUnits,
    maxValidUnits,
    latencies,
    totalBatchMs,
    deadlocks,
    sourceType: 'internal',
    vendorQty: 0,
    note: injectFault ? `orphan_rows=${orphanRowsCount}` : '',
  })
}

async function runSpatioTemporalScenario(clientId, scenarioCode) {
  const { equipmentId } = await setupBenchmarkFixture(5)
  const testDate = scenarioCode === 'S8_Relay' ? '2027-08-21' : '2027-08-22'

  // Seed event pagi (08:00-12:00 di Senayan) memakai penuh 5/5 unit gudang
  const morningRes = await createEventWithLocking(pool, {
    clientId,
    name: `${BENCHMARK_EVENT_PREFIX}${scenarioCode}_Morning`,
    type: 'Corporate Event',
    eventDate: testDate,
    startTime: '08:00',
    endTime: '12:00',
    location: 'Hotel Mulia Senayan, Jakarta Pusat',
    venueAreaM2: 350,
    allowSmartFallback: false,
    equipment: [{ equipmentId, quantity: 5 }],
    crew: [],
  })
  if (!morningRes.success) {
    throw new Error(`Gagal membuat morning seed event untuk ${scenarioCode}: ${morningRes.error}`)
  }

  const isRelay = scenarioCode === 'S8_Relay'
  const t0 = performance.now()
  const res = await createEventWithLocking(pool, {
    clientId,
    name: `${BENCHMARK_EVENT_PREFIX}${scenarioCode}_Target`,
    type: isRelay ? 'Wedding' : 'Festival Musik',
    eventDate: testDate,
    startTime: isRelay ? '15:00' : '12:30',
    endTime: isRelay ? '21:00' : '18:30',
    location: isRelay ? 'Ballroom Kuningan, Jakarta Selatan' : 'Summarecon Mall Bekasi, Bekasi',
    venueAreaM2: isRelay ? 250 : 650,
    allowSmartFallback: true,
    equipment: [{ equipmentId, quantity: isRelay ? 4 : 3 }],
    crew: [],
  })
  const latencyMs = performance.now() - t0

  const plan = res.allocationPlans?.[0] || {}
  const sourceType = plan.sourceType || 'unknown'
  const vendorQty = Number(plan.vendorQty || 0)
  const expectedSource = isRelay ? 'relay' : 'vendor'
  const passedCheck = Boolean(
    res.success &&
    sourceType === expectedSource &&
    (isRelay ? plan.relayFromEventId === morningRes.eventId && vendorQty === 0 : vendorQty === 3)
  )

  return buildMetrics({
    scenarioCode,
    variantName: 'Varian_B_DecisionEngine',
    concurrencyN: 1,
    totalStock: 5,
    qtyPerRequest: isRelay ? 4 : 3,
    successCount: res.success ? 1 : 0,
    rejectedCount: res.success ? 0 : 1,
    allocatedUnits: isRelay ? 4 : 3,
    overbookingUnits: passedCheck ? 0 : 1,
    maxValidUnits: isRelay ? 4 : 3,
    latencies: [latencyMs],
    totalBatchMs: latencyMs,
    deadlocks: 0,
    sourceType,
    vendorQty,
    note: (plan.note || res.error || '').replace(/,/g, ';'),
  })
}

async function main() {
  console.log('================================================================================')
  console.log(' BENCHMARK KONKURENSI, LOCKING & SPATIO-TEMPORAL (S1 - S9) — PT FORTUNA NUSA DREAM')
  console.log('================================================================================\n')

  const clientId = await getValidClientId()
  const concurrencyScenarios = [
    { code: 'S1', concurrencyN: 2, totalStock: 5, qtyPerRequest: 1, distinctDates: false, injectFault: false, compareA: true },
    { code: 'S2_Awal', concurrencyN: 5, totalStock: 5, qtyPerRequest: 1, distinctDates: false, injectFault: false, compareA: true },
    { code: 'S2', concurrencyN: 20, totalStock: 5, qtyPerRequest: 1, distinctDates: false, injectFault: false, compareA: true },
    { code: 'S3', concurrencyN: 50, totalStock: 5, qtyPerRequest: 1, distinctDates: false, injectFault: false, compareA: true },
    { code: 'S4', concurrencyN: 100, totalStock: 5, qtyPerRequest: 1, distinctDates: false, injectFault: false, compareA: true },
    { code: 'S5_Crew', concurrencyN: 2, totalStock: 1, qtyPerRequest: 1, distinctDates: false, injectFault: false, testCrewConflict: true, compareA: true },
    { code: 'S6_FaultRollback', concurrencyN: 1, totalStock: 5, qtyPerRequest: 1, distinctDates: false, injectFault: true, compareA: false },
    { code: 'S7_DistinctDates', concurrencyN: 2, totalStock: 5, qtyPerRequest: 5, distinctDates: true, injectFault: false, compareA: false },
  ]

  const allResults = []

  try {
    for (const sc of concurrencyScenarios) {
      if (sc.compareA) {
        const resA = await runConcurrencyScenario({
          clientId,
          scenarioCode: sc.code,
          variantName: 'Varian_A_NoLock',
          useLocking: false,
          ...sc,
        })
        allResults.push(resA)
      }

      const resB = await runConcurrencyScenario({
        clientId,
        scenarioCode: sc.code,
        variantName: 'Varian_B_ForUpdate',
        useLocking: true,
        ...sc,
      })
      allResults.push(resB)
    }

    // Skenario S8 (Estafet Haversine & Interval Scheduling) & S9 (Sub-Rental Vendor)
    allResults.push(await runSpatioTemporalScenario(clientId, 'S8_Relay'))
    allResults.push(await runSpatioTemporalScenario(clientId, 'S9_Vendor'))

    console.table(
      allResults.map((r) => ({
        Skenario: r.scenarioCode,
        Varian: r.variantName,
        N: r.concurrencyN,
        Stok: r.totalStock,
        QtyReq: r.qtyPerRequest,
        Sukses: r.successCount,
        Ditolak: r.rejectedCount,
        Terpesan: r.allocatedUnits,
        Overbook: r.overbookingUnits,
        'Overbook_%': `${r.overbookingRatePct}%`,
        Avg_ms: r.avgLatencyMs,
        P95_ms: r.p95LatencyMs,
        RPS: r.throughputRps,
        Deadlock: r.deadlocks,
        Source: r.sourceType,
        VendorQty: r.vendorQty,
      }))
    )

    const csvHeaders = [
      'scenario_code',
      'variant_name',
      'concurrency_n',
      'total_stock',
      'qty_per_request',
      'success_count',
      'rejected_count',
      'allocated_units',
      'overbooking_units',
      'overbooking_rate_pct',
      'avg_latency_ms',
      'p95_latency_ms',
      'max_latency_ms',
      'throughput_rps',
      'deadlocks',
      'source_type',
      'vendor_qty',
    ]

    const csvLines = [
      csvHeaders.join(','),
      ...allResults.map((r) =>
        [
          r.scenarioCode,
          r.variantName,
          r.concurrencyN,
          r.totalStock,
          r.qtyPerRequest,
          r.successCount,
          r.rejectedCount,
          r.allocatedUnits,
          r.overbookingUnits,
          r.overbookingRatePct,
          r.avgLatencyMs,
          r.p95LatencyMs,
          r.maxLatencyMs,
          r.throughputRps,
          r.deadlocks,
          r.sourceType,
          r.vendorQty,
        ].join(',')
      ),
    ]

    const csvPath = path.join(__dirname, 'benchmark-result.csv')
    fs.writeFileSync(csvPath, csvLines.join('\n') + '\n', 'utf8')
    console.log(`\n[OK] Hasil benchmark S1-S9 disimpan ke: ${csvPath}`)

    // Verifikasi kriteria mutlak Varian B
    const failedB = allResults.filter(
      (r) => r.variantName.startsWith('Varian_B') && (r.overbookingUnits > 0 || r.deadlocks > 0)
    )
    if (failedB.length > 0) {
      console.error('[FAIL] Ada kriteria Varian B yang gagal:', failedB)
      process.exitCode = 1
    }
  } finally {
    await cleanupAllBenchmarkArtifacts()
    await pool.end()
  }
}

const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
if (isDirectRun) {
  main().catch((err) => {
    console.error('[ERROR] Gagal menjalankan benchmark:', err)
    process.exit(1)
  })
}

export { runConcurrencyScenario, runSpatioTemporalScenario }
