// routes/pickups.js
import express from 'express'
import { v4 as uuid } from 'uuid'
import db from '../db/database.js'
import { authMiddleware } from '../middleware/auth.js'
import { awardPoints } from './ecoPoints.js'

const router = express.Router()

// POST /api/pickups — schedule a new pickup
router.post('/', authMiddleware, (req, res) => {
  const {
    // Device info
    deviceType, brand, model, year, imageData,
    certGrade, certScore, certColor,
    // Diagnostic answers
    screenCondition, bodyCondition, batteryHealth,
    chargingWorks, allButtonsWork, osUpdated, dataWiped,
    appsFunctional, wifiWorks, cameraWorks,
    // Address
    address, city, state, pincode, landmark,
    // Scheduling
    pickupDate, pickupSlot, contactPhone,
    // Eco points
    ecoPointsUsed = 0,
    notes,
  } = req.body

  if (!deviceType || !address || !city || !pincode || !pickupDate || !pickupSlot || !contactPhone)
    return res.status(400).json({ error: 'Device type, address, date, slot and phone are required' })

  // Validate minimum 1 day ahead
  const minDate = new Date()
  minDate.setDate(minDate.getDate() + 1)
  minDate.setHours(0, 0, 0, 0)
  const requestedDate = new Date(pickupDate)
  if (requestedDate < minDate)
    return res.status(400).json({ error: 'Pickup must be scheduled at least 1 day in advance' })

  // Handle eco points deduction if used
  if (ecoPointsUsed > 0) {
    const user = db.prepare('SELECT eco_points FROM users WHERE id = ?').get(req.user.id)
    if (!user || user.eco_points < ecoPointsUsed)
      return res.status(400).json({ error: `Insufficient eco points. You have ${user?.eco_points ?? 0} points.` })
    db.prepare('UPDATE users SET eco_points = eco_points - ? WHERE id = ?').run(ecoPointsUsed, req.user.id)
  }

  const seller = db.prepare('SELECT name FROM users WHERE id = ?').get(req.user.id)
  const id     = uuid()

  db.prepare(`
    INSERT INTO pickup_requests (
      id, user_id, user_name, device_type, brand, model, year, image_data,
      cert_grade, cert_score, cert_color,
      screen_condition, body_condition, battery_health,
      charging_works, all_buttons_work, os_updated, data_wiped,
      apps_functional, wifi_works, camera_works,
      address, city, state, pincode, landmark,
      pickup_date, pickup_slot, contact_phone,
      eco_points_used, status, notes
    ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
  `).run(
    id, req.user.id, seller.name, deviceType, brand ?? '', model ?? '', year ?? '', imageData ?? '',
    certGrade ?? '', certScore ?? 0, certColor ?? '#2D5A27',
    screenCondition ?? '', bodyCondition ?? '', batteryHealth ?? '',
    chargingWorks ? 1 : 0, allButtonsWork ? 1 : 0, osUpdated ? 1 : 0, dataWiped ? 1 : 0,
    appsFunctional ? 1 : 0, wifiWorks ? 1 : 0, cameraWorks ? 1 : 0,
    address, city, state, pincode, landmark ?? '',
    pickupDate, pickupSlot, contactPhone,
    ecoPointsUsed, 'scheduled', notes ?? ''
  )

  // Award eco points for scheduling
  const pointsEarned = awardPoints(db, req.user.id, 'SCHEDULE_PICKUP')

  const pickup = db.prepare('SELECT * FROM pickup_requests WHERE id = ?').get(id)
  res.status(201).json({ pickup, pointsEarned })
})

// GET /api/pickups/mine
router.get('/mine', authMiddleware, (req, res) => {
  const pickups = db.prepare(`
    SELECT * FROM pickup_requests WHERE user_id = ? ORDER BY created_at DESC
  `).all(req.user.id)
  res.json({ pickups })
})

// PATCH /api/pickups/:id/complete — mark as completed (admin would do this; open for demo)
router.patch('/:id/complete', authMiddleware, (req, res) => {
  const pickup = db.prepare('SELECT * FROM pickup_requests WHERE id = ?').get(req.params.id)
  if (!pickup) return res.status(404).json({ error: 'Pickup not found' })
  if (pickup.user_id !== req.user.id) return res.status(403).json({ error: 'Not your pickup' })

  db.prepare(`UPDATE pickup_requests SET status = 'completed', completed_at = datetime('now') WHERE id = ?`)
    .run(req.params.id)

  // Award completion bonus
  const pointsEarned = awardPoints(db, req.user.id, 'PICKUP_COMPLETED')

  res.json({ success: true, pointsEarned })
})

export default router
