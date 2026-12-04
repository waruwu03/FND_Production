import express from 'express'
import { authenticate, authorize } from '../middlewares/auth.js'
import {
  fetchEvents,
  getEvent,
  createEvent,
  updateEvent,
  deleteEvent,
  updateStatus,
  getAssignedEvents,
  uploadEventDocumentation,
  getCheckInStatus,
  checkInEvent,
  checkOutEvent,
  getBookingLogs,
  simulateConcurrency,
  analyzeAllocation
} from '../controllers/eventsController.js'
import { validate } from '../middlewares/validate.js'
import { eventSchema, updateEventSchema, statusSchema } from '../utils/schemas.js'
import { imageUpload } from '../middlewares/upload.js'
import { pool } from '../config/db.js'

const router = express.Router()

router.use(authenticate)

// ── Endpoint pembanding penelitian TA (Varian A, tanpa penguncian) ──
// Hanya aktif jika BENCHMARK_MODE=true. JANGAN aktifkan di produksi.
if (process.env.BENCHMARK_MODE === 'true') {
  const { createEventWithoutLocking } = await import('../utils/bookingNoLock.js')
  router.post('/benchmark/no-lock', authorize('admin'), async (req, res) => {
    const { name, type, eventDate, location } = req.body
    if (!name || !type || !eventDate || !location) {
      return res.status(400).json({ success: false, error: 'Required fields are missing' })
    }
    try {
      const result = await createEventWithoutLocking(pool, { ...req.body, clientId: req.body.clientId || req.user.id })
      if (!result.success) return res.status(409).json(result)
      res.status(201).json({ success: true, data: { eventId: result.eventId } })
    } catch (error) {
      res.status(500).json({ success: false, error: error.message })
    }
  })
  console.warn('⚠️  BENCHMARK_MODE aktif: endpoint /api/events/benchmark/no-lock tersedia')
}
router.get('/booking-logs', authorize('admin'), getBookingLogs)
router.post('/simulate-concurrency', authorize('admin'), simulateConcurrency)
router.post('/analyze-allocation', authorize('admin', 'client'), analyzeAllocation)
router.get('/assigned', authorize('crew'), getAssignedEvents)
router.get('/:id/checkin', authorize('crew'), getCheckInStatus)
router.post('/:id/checkin', authorize('crew'), checkInEvent)
router.post('/:id/checkout', authorize('crew'), checkOutEvent)
router.get('/', fetchEvents)
router.get('/:id', getEvent)
router.post('/:id/documentation', authorize('admin','crew'), imageUpload.array('images', 10), uploadEventDocumentation)
router.post('/', authorize('admin','client'), validate(eventSchema), createEvent)
router.put('/:id', authorize('admin','client'), validate(updateEventSchema), updateEvent)
router.delete('/:id', authorize('admin','client'), deleteEvent)
router.put('/:id/status', authorize('admin', 'crew'), validate(statusSchema), updateStatus)

export default router
