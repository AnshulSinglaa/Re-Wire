// routes/listings.js
import express from 'express'
import { v4 as uuid } from 'uuid'
import db from '../db/database.js'
import { authMiddleware } from '../middleware/auth.js'
import { awardPoints } from './ecoPoints.js'

const router = express.Router()

// ─────────────────────────────────────────────────────────
// GET ALL LISTINGS
// ─────────────────────────────────────────────────────────
router.get('/', (req, res) => {
  try {
    const { type, grade, sort, search, limit = 50 } = req.query

    let query = `
      SELECT l.*, u.name as seller_name, u.email as seller_email,
             CASE WHEN u.eco_points >= 300 THEN 1 ELSE 0 END as has_eco_badge
      FROM listings l JOIN users u ON l.seller_id = u.id
      WHERE l.status = 'available'
    `

    const params = []

    if (type) {
      query += ' AND l.device_type = ?'
      params.push(type)
    }

    if (search) {
      query += ' AND (l.brand LIKE ? OR l.model LIKE ? OR l.device_type LIKE ?)'
      params.push(`%${search}%`, `%${search}%`, `%${search}%`)
    }

    if (grade) {
      const minScore = { 'A+': 90, 'A': 80, 'B': 60, 'C': 50 }[grade] ?? 0
      query += ' AND l.cert_score >= ?'
      params.push(minScore)
    }

    const orderMap = {
      newest: 'l.listed_at DESC',
      price_asc: 'l.asking_price ASC',
      price_desc: 'l.asking_price DESC',
      grade: 'l.cert_score DESC'
    }

    query += ` ORDER BY l.priority_listing DESC, ${orderMap[sort] ?? 'l.listed_at DESC'} LIMIT ?`
    params.push(parseInt(limit))

    const listings = db.prepare(query).all(...params)

    res.json({ listings })
  } catch (err) {
    console.error('GET LISTINGS ERROR:', err)
    res.status(500).json({ error: err.message })
  }
})

// ─────────────────────────────────────────────────────────
// GET MY LISTINGS
// ─────────────────────────────────────────────────────────
router.get('/mine', authMiddleware, (req, res) => {
  try {
    const listings = db
      .prepare('SELECT * FROM listings WHERE seller_id = ? ORDER BY listed_at DESC')
      .all(req.user.id)

    res.json({ listings })
  } catch (err) {
    console.error('GET MY LISTINGS ERROR:', err)
    res.status(500).json({ error: err.message })
  }
})

// ─────────────────────────────────────────────────────────
// CREATE LISTING
// ─────────────────────────────────────────────────────────
router.post('/', authMiddleware, (req, res) => {
  try {
    const {
      deviceType, brand, model, year, imageData,
      certGrade, certLabel, certScore, certColor, conditionMultiplier,
      askingPrice, priceLow, priceHigh,
      co2SavedKg, waterSavedL, energySavedKwh, goldMg, rareEarthG,
      ecoPointsUsed = 0,
    } = req.body

    if (!deviceType || !askingPrice) {
      return res.status(400).json({ error: 'Device type and asking price are required' })
    }

    // Priority listing logic
    let priorityListing = 0
    if (ecoPointsUsed >= 300) {
      const user = db.prepare('SELECT eco_points FROM users WHERE id = ?').get(req.user.id)
      if (user && user.eco_points >= 300) {
        db.prepare('UPDATE users SET eco_points = eco_points - 300 WHERE id = ?').run(req.user.id)
        priorityListing = 1
      }
    }

    const seller = db.prepare('SELECT name, total_devices_listed FROM users WHERE id = ?').get(req.user.id)
    const isFirstListing = seller.total_devices_listed === 0

    const id = uuid()
    const now = new Date().toISOString()

    // ✅ FIXED INSERT (24 columns = 24 values)
    const stmt = db.prepare(`
  INSERT INTO listings (
    id, seller_id, seller_name, device_type, brand, model, year, image_data,
    cert_grade, cert_label, cert_score, cert_color, condition_multiplier,
    asking_price, price_low, price_high,
    co2_saved_kg, water_saved_l, energy_saved_kwh, gold_mg, rare_earth_g,
    priority_listing, status, listed_at
  ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
`)

console.log("VALUES COUNT:", [
  id,
  req.user.id,
  seller.name,
  deviceType,
  brand ?? '',
  model ?? '',
  year ?? '',
  imageData ?? '',
  certGrade ?? 'B',
  certLabel ?? 'Good',
  certScore ?? 70,
  certColor ?? '#5E8559',
  conditionMultiplier ?? 0.8,
  askingPrice,
  priceLow ?? askingPrice * 0.9,
  priceHigh ?? askingPrice * 1.1,
  co2SavedKg ?? 0,
  waterSavedL ?? 0,
  energySavedKwh ?? 0,
  goldMg ?? 0,
  rareEarthG ?? 0,
  priorityListing,
  'available',
  now
].length)

stmt.run(
  id,
  req.user.id,
  seller.name,
  deviceType,
  brand ?? '',
  model ?? '',
  year ?? '',
  imageData ?? '',
  certGrade ?? 'B',
  certLabel ?? 'Good',
  certScore ?? 70,
  certColor ?? '#5E8559',
  conditionMultiplier ?? 0.8,
  askingPrice,
  priceLow ?? askingPrice * 0.9,
  priceHigh ?? askingPrice * 1.1,
  co2SavedKg ?? 0,
  waterSavedL ?? 0,
  energySavedKwh ?? 0,
  goldMg ?? 0,
  rareEarthG ?? 0,
  priorityListing,
  'available',
  now
)

    // Update impact stats
    db.prepare(`
      UPDATE users SET
        total_co2_saved_kg      = total_co2_saved_kg + ?,
        total_water_saved_l     = total_water_saved_l + ?,
        total_energy_saved_kwh  = total_energy_saved_kwh + ?,
        total_devices_listed    = total_devices_listed + 1,
        total_gold_recovered_mg = total_gold_recovered_mg + ?
      WHERE id = ?
    `).run(
      co2SavedKg ?? 0,
      waterSavedL ?? 0,
      energySavedKwh ?? 0,
      goldMg ?? 0,
      req.user.id
    )

    // Eco points logic
    let pointsEarned = 0

    if (isFirstListing) {
      pointsEarned += awardPoints(db,req.user.id, 'FIRST_LISTING')
    }

    pointsEarned += awardPoints(db,req.user.id, 'LIST_DEVICE')

    const co2Points = Math.floor((co2SavedKg ?? 0) * 10)

    if (co2Points > 0) {
      const expiresAt = new Date()
      expiresAt.setMonth(expiresAt.getMonth() + 6)

      db.prepare(`
        INSERT INTO eco_points_log (id,user_id,points,action,description,expires_at)
        VALUES (?,?,?,?,?,?)
      `).run(
        uuid(),
        req.user.id,
        co2Points,
        'CO2_BONUS',
        `🌿 CO₂ bonus: ${co2SavedKg} kg saved`,
        expiresAt.toISOString()
      )

      db.prepare('UPDATE users SET eco_points = eco_points + ? WHERE id = ?')
        .run(co2Points, req.user.id)

      pointsEarned += co2Points
    }

    const listing = db.prepare('SELECT * FROM listings WHERE id = ?').get(id)

    res.status(201).json({ listing, pointsEarned, isFirstListing })

  } catch (err) {
    console.error('CREATE LISTING ERROR:', err)
    res.status(500).json({ error: err.message })
  }
})

// ─────────────────────────────────────────────────────────
// UPDATE STATUS
// ─────────────────────────────────────────────────────────
router.patch('/:id/status', authMiddleware, (req, res) => {
  try {
    const { status } = req.body

    const listing = db.prepare('SELECT * FROM listings WHERE id = ?').get(req.params.id)

    if (!listing) return res.status(404).json({ error: 'Listing not found' })
    if (listing.seller_id !== req.user.id) return res.status(403).json({ error: 'Not your listing' })

    db.prepare('UPDATE listings SET status=?, sold_at=? WHERE id=?')
      .run(status, status === 'sold' ? new Date().toISOString() : null, req.params.id)

    let pointsEarned = 0
    if (status === 'sold') {
      pointsEarned = awardPoints(db,req.user.id, 'DEVICE_SOLD')
    }

    res.json({ success: true, pointsEarned })

  } catch (err) {
    console.error('UPDATE STATUS ERROR:', err)
    res.status(500).json({ error: err.message })
  }
})

// ─────────────────────────────────────────────────────────
// PLATFORM STATS
// ─────────────────────────────────────────────────────────
router.get('/stats/platform', (req, res) => {
  try {
    const stats = db.prepare(`
      SELECT COUNT(*) as total_listings,
             SUM(co2_saved_kg) as total_co2,
             SUM(water_saved_l) as total_water,
             SUM(energy_saved_kwh) as total_energy,
             SUM(gold_mg) as total_gold,
             COUNT(DISTINCT seller_id) as total_sellers
      FROM listings
    `).get()

    res.json({ stats })
  } catch (err) {
    console.error('STATS ERROR:', err)
    res.status(500).json({ error: err.message })
  }
})

export default router