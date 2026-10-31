/**
 * Booking Transaction Service — Varian A (Tanpa Pessimistic Locking / Baseline)
 *
 * File ini mengimplementasikan baseline alokasi inventaris TANPA klausa
 * SELECT ... FOR UPDATE pada transaksi PostgreSQL. Digunakan sebagai
 * pembanding (Varian A) pada pengujian konkurensi Skenario S1-S7 untuk
 * membuktikan kemunculan fenomena race condition (Read-Modify-Write)
 * dan overbooking ketika request paralel membaca sisa stok secara bersamaan.
 */

const pool = require('../config/database');

const normalizeItems = (equipmentItems = []) => {
    const merged = new Map();
    for (const raw of equipmentItems) {
        const equipmentId = Number(raw.equipmentId ?? raw.equipment_id);
        const quantity = Number(raw.quantity);
        if (!Number.isInteger(equipmentId) || equipmentId <= 0) {
            throw new Error(`Invalid equipmentId: ${raw.equipmentId}`);
        }
        if (!Number.isInteger(quantity) || quantity <= 0) {
            throw new Error(`Quantity untuk equipment #${equipmentId} harus bilangan bulat positif`);
        }
        merged.set(equipmentId, (merged.get(equipmentId) || 0) + quantity);
    }
    return Array.from(merged.entries())
        .sort(([idA], [idB]) => idA - idB)
        .map(([equipmentId, quantity]) => ({ equipmentId, quantity }));
};

/**
 * Buat event baru TANPA Pessimistic Locking (Varian A — Baseline).
 * Menggunakan SELECT biasa tanpa FOR UPDATE sehingga rentan terhadap
 * race condition saat dieksekusi secara konkuren.
 */
const createEventWithoutLocking = async (
    { name, eventDate, location, description, status = 'persiapan', equipmentItems = [] },
    options = {}
) => {
    const normalizedItems = normalizeItems(equipmentItems);
    const client = await pool.connect();

    try {
        await client.query('BEGIN');

        let lockedEquipment = [];

        if (normalizedItems.length > 0) {
            const equipmentIds = normalizedItems.map((item) => item.equipmentId);

            // 1. SELECT biasa TANPA klausa FOR UPDATE (Varian A)
            const eqResult = await client.query(
                `SELECT id, name, category, available_stock, total_stock, condition
                 FROM equipment
                 WHERE id = ANY($1::int[])
                 ORDER BY id ASC`,
                [equipmentIds]
            );

            if (eqResult.rows.length !== equipmentIds.length) {
                const foundIds = new Set(eqResult.rows.map((r) => r.id));
                const missing = equipmentIds.filter((id) => !foundIds.has(id));
                const err = new Error(`Equipment ID tidak ditemukan: ${missing.join(', ')}`);
                err.statusCode = 404;
                throw err;
            }

            const eqMap = new Map(eqResult.rows.map((row) => [row.id, row]));

            // 2. Hitung akumulasi unit terpakai pada tanggal event (Persamaan 2.1)
            const bookedOnDateResult = await client.query(
                `SELECT ee.equipment_id,
                        COALESCE(SUM(ee.quantity), 0)::int AS total_booked,
                        ARRAY_AGG(e.name ORDER BY e.id) AS active_events
                 FROM event_equipment ee
                 JOIN events e ON ee.event_id = e.id
                 WHERE ee.equipment_id = ANY($1::int[])
                   AND e.event_date = $2
                   AND e.status NOT IN ('cancel', 'selesai')
                 GROUP BY ee.equipment_id`,
                [equipmentIds, eventDate]
            );

            const bookedMap = new Map(
                bookedOnDateResult.rows.map((row) => [
                    row.equipment_id,
                    {
                        totalBooked: Number(row.total_booked) || 0,
                        activeEvents: row.active_events || []
                    }
                ])
            );

            // Simulasi jeda pemrosesan tipis pada jaringan/aplikasi (opsional untuk memicu interleaving Read-Modify-Write)
            if (options.interleavingDelayMs && options.interleavingDelayMs > 0) {
                await new Promise((resolve) => setTimeout(resolve, options.interleavingDelayMs));
            }

            // 3. Evaluasi kecukupan stok tanpa proteksi kunci baris
            for (const item of normalizedItems) {
                const eq = eqMap.get(item.equipmentId);
                if (eq.condition === 'rusak berat') {
                    const err = new Error(`Alat "${eq.name}" sedang dalam kondisi rusak berat dan tidak dapat dialokasikan`);
                    err.statusCode = 409;
                    throw err;
                }

                const totalCapacity = Number(eq.total_stock) > 0
                    ? Number(eq.total_stock)
                    : Number(eq.available_stock);
                const bookedInfo = bookedMap.get(item.equipmentId) || { totalBooked: 0, activeEvents: [] };
                const remainingOnDate = totalCapacity - bookedInfo.totalBooked;

                if (remainingOnDate < item.quantity) {
                    const err = new Error(
                        `Stok "${eq.name}" pada tanggal ${eventDate} tidak mencukupi ` +
                        `(kapasitas total: ${totalCapacity}, terpakai di event aktif: ${bookedInfo.totalBooked}, ` +
                        `sisa: ${remainingOnDate}, diminta: ${item.quantity})`
                    );
                    err.statusCode = 409;
                    err.code = 'INSUFFICIENT_STOCK';
                    throw err;
                }
            }

            lockedEquipment = eqResult.rows;
        }

        // 4. Insert header event
        const eventResult = await client.query(
            `INSERT INTO events (name, event_date, location, description, status)
             VALUES ($1, $2, $3, $4, $5)
             RETURNING *`,
            [name, eventDate, location, description, status]
        );
        const createdEvent = eventResult.rows[0];

        if (options.simulateFaultAfterInsert) {
            const faultErr = new Error('Simulated fault injection after INSERT INTO events (pengujian Atomicity S6)');
            faultErr.statusCode = 500;
            faultErr.code = 'SIMULATED_FAULT_S6';
            throw faultErr;
        }

        // 5. Insert alokasi per alat & update available_stock (tanpa klausa pengaman available_stock >= $1)
        const allocatedItems = [];
        for (const item of normalizedItems) {
            const allocResult = await client.query(
                `INSERT INTO event_equipment (event_id, equipment_id, quantity)
                 VALUES ($1, $2, $3)
                 RETURNING *`,
                [createdEvent.id, item.equipmentId, item.quantity]
            );

            await client.query(
                `UPDATE equipment
                 SET available_stock = available_stock - $1,
                     updated_at = CURRENT_TIMESTAMP
                 WHERE id = $2`,
                [item.quantity, item.equipmentId]
            );

            allocatedItems.push(allocResult.rows[0]);
        }

        await client.query('COMMIT');

        return {
            event: createdEvent,
            allocatedItems,
            lockedEquipment
        };
    } catch (error) {
        await client.query('ROLLBACK');
        throw error;
    } finally {
        client.release();
    }
};

module.exports = {
    createEventWithoutLocking
};
