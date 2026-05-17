// routes/ecoPoints.js
import express from 'express'
import { v4 as uuid } from 'uuid'
import Database from 'better-sqlite3'
import { fileURLToPath } from 'url'
import path from 'path'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DB_PATH = path.join(__dirname, '../db/rewire.db')

const db = new Database(DB_PATH)
import { authMiddleware } from '../middleware/auth.js'

const router = express.Router()

// ─── Eco points config ────────────────────────────────────────────────────────
export const ECO_ACTIONS = {
  FIRST_LISTING:      { points: 500, label: '🎉 First device listed — Welcome bonus!' },
  LIST_DEVICE:        { points: 50,  label: '📱 Device listed on marketplace' },
  SCHEDULE_PICKUP:    { points: 100, label: '🚚 Pickup scheduled' },
  PICKUP_COMPLETED:   { points: 200, label: '♻️ Pickup completed — device recycled!' },
  DEVICE_SOLD:        { points: 75,  label: '🛒 Device sold on marketplace' },
  CO2_PER_KG:         { points: 10,  label: '🌿 CO₂ savings bonus' },
}

export const REWARDS = [
  { id: 'discount_50',   label: '₹50 off marketplace purchase',  points: 200,  type: 'discount' },
  { id: 'discount_100',  label: '₹100 off marketplace purchase', points: 400,  type: 'discount' },
  { id: 'priority',      label: 'Priority listing (shown first)', points: 300,  type: 'feature'  },
  { id: 'eco_badge',     label: 'Re-Wire Eco Champion badge',     points: 100,  type: 'badge'    },
]

// ─── Helper: award eco points ─────────────────────────────────────────────────
export function awardPoints(db, userId, action, extraDesc = '') {
  const cfg = ECO_ACTIONS[action]
  if (!cfg) return 0

  const expiresAt = new Date()
  expiresAt.setMonth(expiresAt.getMonth() + 6) // 6-month expiry

  db.prepare(`
    INSERT INTO eco_points_log (id, user_id, points, action, description, expires_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(uuid(), userId, cfg.points, action, extraDesc || cfg.label, expiresAt.toISOString())

  db.prepare(`UPDATE users SET eco_points = eco_points + ?, eco_points_updated_at = datetime('now') WHERE id = ?`)
    .run(cfg.points, userId)

  return cfg.points
}

// ─── Helper: expire old points ────────────────────────────────────────────────
function expirePoints(userId) {
  const expired = db.prepare(`
    SELECT SUM(points) as total FROM eco_points_log
    WHERE user_id = ? AND expires_at < datetime('now')
  `).get(userId)

  if (expired?.total > 0) {
    db.prepare(`DELETE FROM eco_points_log WHERE user_id = ? AND expires_at < datetime('now')`).run(userId)
    db.prepare(`UPDATE users SET eco_points = MAX(0, eco_points - ?) WHERE id = ?`).run(expired.total, userId)
  }
}

// GET /api/eco-points/summary
router.get('/summary', authMiddleware, (req, res) => {
  expirePoints(req.user.id)

  const user = db.prepare('SELECT eco_points FROM users WHERE id = ?').get(req.user.id)
  const log  = db.prepare(`
    SELECT * FROM eco_points_log
    WHERE user_id = ? AND expires_at > datetime('now')
    ORDER BY created_at DESC LIMIT 20
  `).all(req.user.id)

  const redemptions = db.prepare(`
    SELECT * FROM eco_points_redemptions WHERE user_id = ? ORDER BY redeemed_at DESC LIMIT 10
  `).all(req.user.id)

  // Points expiring within 30 days
  const expiringSoon = db.prepare(`
    SELECT SUM(points) as total FROM eco_points_log
    WHERE user_id = ? AND expires_at > datetime('now') AND expires_at < datetime('now','+30 days')
  `).get(req.user.id)

  res.json({
    balance:      user?.eco_points ?? 0,
    log,
    redemptions,
    expiringSoon: expiringSoon?.total ?? 0,
    rewards:      REWARDS,
  })
})

// POST /api/eco-points/redeem
router.post('/redeem', authMiddleware, (req, res) => {
  const { rewardId, pointsToUse } = req.body
  if (!pointsToUse || pointsToUse < 1)
    return res.status(400).json({ error: 'Invalid points amount' })

  expirePoints(req.user.id)

  const user = db.prepare('SELECT eco_points FROM users WHERE id = ?').get(req.user.id)
  if (!user || user.eco_points < pointsToUse)
    return res.status(400).json({ error: `Insufficient points. You have ${user?.eco_points ?? 0} points.` })

  const reward = REWARDS.find(r => r.id === rewardId)
  if (rewardId && !reward)
    return res.status(400).json({ error: 'Invalid reward' })

  if (reward && pointsToUse < reward.points)
    return res.status(400).json({ error: `This reward requires at least ${reward.points} points` })

  // Deduct points
  db.prepare(`UPDATE users SET eco_points = eco_points - ? WHERE id = ?`).run(pointsToUse, req.user.id)

  // Log redemption
  const redemptionId = uuid()
  db.prepare(`
    INSERT INTO eco_points_redemptions (id, user_id, points_used, reward_type, reward_label)
    VALUES (?, ?, ?, ?, ?)
  `).run(redemptionId, req.user.id, pointsToUse, reward?.type ?? 'custom', reward?.label ?? `${pointsToUse} points redeemed`)

  // Calculate discount value (1 point = ₹0.25)
  const discountValue = Math.floor(pointsToUse * 0.25)

  res.json({
    success:       true,
    pointsUsed:    pointsToUse,
    remaining:     user.eco_points - pointsToUse,
    discountValue,
    redemptionId,
    message:       `✅ ${pointsToUse} Eco Points redeemed for ₹${discountValue} discount!`,
  })
})

// GET /api/eco-points/leaderboard
router.get('/leaderboard', (req, res) => {
  const leaders = db.prepare(`
    SELECT u.id, u.name, u.eco_points, u.total_devices_listed,
           ROUND(u.total_co2_saved_kg, 2) as co2_saved,
           u.joined_at
    FROM users u
    WHERE u.eco_points > 0
    ORDER BY u.eco_points DESC
    LIMIT 20
  `).all()

  // All users for total count
  const totalUsers = db.prepare('SELECT COUNT(*) as c FROM users').get().c

  res.json({ leaders, totalUsers })
})

export default router
