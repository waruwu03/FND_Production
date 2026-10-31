/**
 * Automated Concurrency & Pessimistic Locking Benchmark Runner (Skenario S1 - S7)
 * PT Fortuna Nusa Dream — Sistem Informasi Manajemen Inventaris & Penyewaan Alat Event
 *
 * Skrip ini mengeksekusi pengujian empiris terotomasi untuk membandingkan:
 *   - Varian A (Tanpa Pessimistic Locking / Baseline: createEventWithoutLocking)
 *   - Varian B (Dengan Pessimistic Locking SELECT ... FOR UPDATE: createEventWithLocking)
 *
 * Skenario yang diuji (sesuai Tabel 3.4 & Tabel 4.2 Laporan Tugas Akhir):
 *   - S1 : N = 2 request paralel, S_total = 1, q = 1, tanggal sama (2026-08-17)
 *   - S2 : N = 5 request paralel, S_total = 2, q = 1, tanggal sama (2026-08-17)
 *   - S3 : N = 20 request paralel, S_total = 5, q = 1, tanggal sama (2026-08-17)
 *   - S4 : N = 50 request paralel, S_total = 10, q = 2 (kapasitas 5 booking), tanggal sama (2026-08-17)
 *   - S5 : N = 100 request paralel, S_total = 10, q = 1, tanggal sama (2026-08-17)
 *   - S6 : N = 10 request paralel dengan injeksi kegagalan di tengah transaksi (uji Atomicity ROLLBACK)
 *   - S7 : N = 10 request paralel pada 10 tanggal berbeda, S_total = 1, q = 1 (uji non-blocking lintas tanggal)
 *
 * Output:
 *   1. Tabel ringkasan di terminal (Console)
 *   2. File CSV: backend/benchmark-result.csv
 *
 * Cara menjalankan:
 *   node backend/benchmark-locking.js
 */

const fs = require('fs');
const path = require('path');
const { performance } = require('perf_hooks');
const pool = require('./config/database');
const { createEventWithLocking } = require('./utils/bookingTransaction');
const { createEventWithoutLocking } = require('./utils/bookingNoLock');

const BENCHMARK_EQ_NAME = '__BENCHMARK_MIXER_MIDAS_M32__';
const BENCHMARK_EVENT_PREFIX = '__BENCHMARK_EVT__';

/**
 * Siapkan 1 baris equipment khusus benchmark agar tidak mengganggu data produksi.
 */
async function setupBenchmarkEquipment(totalStock) {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');

        // Hapus event hasil benchmark sebelumnya
        await client.query(
            `DELETE FROM events WHERE name LIKE $1`,
            [`${BENCHMARK_EVENT_PREFIX}%`]
        );

        // Cek atau buat equipment benchmark
        const existing = await client.query(
            `SELECT id FROM equipment WHERE name = $1 LIMIT 1`,
            [BENCHMARK_EQ_NAME]
        );

        let equipmentId;
        if (existing.rows.length > 0) {
            equipmentId = existing.rows[0].id;
            await client.query(
                `UPDATE equipment
                 SET total_stock = $1,
                     available_stock = $1,
                     condition = 'baik',
                     updated_at = CURRENT_TIMESTAMP
                 WHERE id = $2`,
                [totalStock, equipmentId]
            );
        } else {
            const ins = await client.query(
                `INSERT INTO equipment (name, category, total_stock, available_stock, condition, location)
                 VALUES ($1, 'Sound System', $2, $2, 'baik', 'Gudang Benchmark')
                 RETURNING id`,
                [BENCHMARK_EQ_NAME, totalStock]
            );
            equipmentId = ins.rows[0].id;
        }

        await client.query('COMMIT');
        return equipmentId;
    } catch (err) {
        await client.query('ROLLBACK');
        throw err;
    } finally {
        client.release();
    }
}

/**
 * Bersihkan seluruh artefak benchmark setelah selesai.
 */
async function cleanupBenchmarkArtifacts() {
    await pool.query(`DELETE FROM events WHERE name LIKE $1`, [`${BENCHMARK_EVENT_PREFIX}%`]);
    await pool.query(`DELETE FROM equipment WHERE name = $1`, [BENCHMARK_EQ_NAME]);
}

/**
 * Hitung persentil ke-p dari array angka yang sudah terurut.
 */
function percentile(sortedArr, p) {
    if (sortedArr.length === 0) return 0;
    const idx = Math.ceil((p / 100) * sortedArr.length) - 1;
    return sortedArr[Math.max(0, Math.min(idx, sortedArr.length - 1))];
}

/**
 * Jalankan satu skenario pada Varian A atau Varian B.
 */
async function runScenarioVariant({
    scenarioCode,
    variantName,
    useLocking,
    concurrencyN,
    totalStock,
    qtyPerRequest,
    distinctDates = false,
    injectFault = false
}) {
    const equipmentId = await setupBenchmarkEquipment(totalStock);
    const baseDate = '2026-08-17';

    const bookingFn = useLocking ? createEventWithLocking : createEventWithoutLocking;

    const latencies = [];
    let successCount = 0;
    let rejectedCount = 0;

    const tStartBatch = performance.now();

    const tasks = Array.from({ length: concurrencyN }, (_, idx) => {
        const eventDate = distinctDates
            ? `2026-09-${String((idx % 28) + 1).padStart(2, '0')}`
            : baseDate;

        const payload = {
            name: `${BENCHMARK_EVENT_PREFIX}${scenarioCode}_${variantName}_req_${idx + 1}`,
            eventDate,
            location: 'Venue Benchmark Jakarta',
            description: `Benchmark ${scenarioCode} (${variantName}) request #${idx + 1}`,
            status: 'persiapan',
            equipmentItems: [{ equipmentId, quantity: qtyPerRequest }]
        };

        const options = {
            simulateFaultAfterInsert: injectFault,
            // Beri interleaving delay 5ms pada Varian A agar seluruh koneksi paralel sempat membaca snapshot sebelum UPDATE
            interleavingDelayMs: useLocking ? 0 : 5
        };

        return (async () => {
            const t0 = performance.now();
            try {
                await bookingFn(payload, options);
                const dt = performance.now() - t0;
                latencies.push(dt);
                successCount += 1;
            } catch (err) {
                const dt = performance.now() - t0;
                latencies.push(dt);
                rejectedCount += 1;
            }
        })();
    });

    await Promise.all(tasks);
    const totalBatchMs = performance.now() - tStartBatch;

    // Hitung total unit yang benar-benar tercatat di event_equipment
    const allocRes = await pool.query(
        `SELECT COALESCE(SUM(ee.quantity), 0)::int AS allocated_units
         FROM event_equipment ee
         JOIN events e ON ee.event_id = e.id
         WHERE ee.equipment_id = $1
           AND e.name LIKE $2
           AND e.status NOT IN ('cancel', 'selesai')`,
        [equipmentId, `${BENCHMARK_EVENT_PREFIX}${scenarioCode}_${variantName}_%`]
    );
    const allocatedUnits = Number(allocRes.rows[0]?.allocated_units || 0);

    // Kapasitas maksimum yang sah:
    // - Pada tanggal sama: totalStock
    // - Pada S6 (injeksi fault): 0 unit
    // - Pada S7 (10 tanggal berbeda): concurrencyN * qtyPerRequest
    const maxValidUnits = injectFault
        ? 0
        : distinctDates
            ? concurrencyN * qtyPerRequest
            : totalStock;

    // Persamaan (3.1): Overbooking (unit) = max(0, sum(q) - S_total)
    const overbookingUnits = Math.max(0, allocatedUnits - maxValidUnits);
    const overbookingRatePct = maxValidUnits > 0
        ? ((overbookingUnits / maxValidUnits) * 100)
        : (overbookingUnits > 0 ? 100 : 0);

    const sortedLat = [...latencies].sort((a, b) => a - b);
    const avgLatencyMs = sortedLat.reduce((acc, v) => acc + v, 0) / (sortedLat.length || 1);
    const p95LatencyMs = percentile(sortedLat, 95);
    const maxLatencyMs = sortedLat[sortedLat.length - 1] || 0;

    // Persamaan (3.2): Throughput = N / (T_selesai - T_mulai) dalam req/detik
    const throughputRps = totalBatchMs > 0 ? (concurrencyN / (totalBatchMs / 1000)) : 0;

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
        throughputRps: Number(throughputRps.toFixed(1))
    };
}

async function main() {
    console.log('================================================================================');
    console.log(' BENCHMARK KONKURENSI & PESSIMISTIC LOCKING (S1 - S7) — PT FORTUNA NUSA DREAM');
    console.log('================================================================================\n');

    const scenarios = [
        { code: 'S1', concurrencyN: 2, totalStock: 1, qtyPerRequest: 1, distinctDates: false, injectFault: false },
        { code: 'S2', concurrencyN: 5, totalStock: 2, qtyPerRequest: 1, distinctDates: false, injectFault: false },
        { code: 'S3', concurrencyN: 20, totalStock: 5, qtyPerRequest: 1, distinctDates: false, injectFault: false },
        { code: 'S4', concurrencyN: 50, totalStock: 10, qtyPerRequest: 2, distinctDates: false, injectFault: false },
        { code: 'S5', concurrencyN: 100, totalStock: 10, qtyPerRequest: 1, distinctDates: false, injectFault: false },
        { code: 'S6', concurrencyN: 10, totalStock: 3, qtyPerRequest: 1, distinctDates: false, injectFault: true },
        { code: 'S7', concurrencyN: 10, totalStock: 1, qtyPerRequest: 1, distinctDates: true, injectFault: false }
    ];

    const allResults = [];

    try {
        for (const sc of scenarios) {
            const resA = await runScenarioVariant({
                scenarioCode: sc.code,
                variantName: 'Varian_A_NoLock',
                useLocking: false,
                ...sc
            });
            allResults.push(resA);

            const resB = await runScenarioVariant({
                scenarioCode: sc.code,
                variantName: 'Varian_B_ForUpdate',
                useLocking: true,
                ...sc
            });
            allResults.push(resB);
        }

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
                Overbook_Unit: r.overbookingUnits,
                'Overbook_%': `${r.overbookingRatePct}%`,
                'Avg_ms': r.avgLatencyMs,
                'P95_ms': r.p95LatencyMs,
                'Max_ms': r.maxLatencyMs,
                'Throughput_rps': r.throughputRps
            }))
        );

        // Simpan ke CSV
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
            'throughput_rps'
        ];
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
                    r.throughputRps
                ].join(',')
            )
        ];

        const csvPath = path.join(__dirname, 'benchmark-result.csv');
        fs.writeFileSync(csvPath, csvLines.join('\n'), 'utf8');
        console.log(`\n[OK] Hasil benchmark disimpan ke: ${csvPath}`);
    } finally {
        await cleanupBenchmarkArtifacts();
        await pool.end();
    }
}

if (require.main === module) {
    main().catch((err) => {
        console.error('[ERROR] Gagal menjalankan benchmark:', err);
        process.exit(1);
    });
}

module.exports = { runScenarioVariant };
