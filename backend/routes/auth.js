// routes/auth.js
import express from 'express'
import bcrypt from 'bcryptjs'
import { v4 as uuid } from 'uuid'
import db from '../db/database.js'
import { signToken, authMiddleware } from '../middleware/auth.js'

const router = express.Router()

router.post('/signup', async (req, res) => {
  const { name, email, password } = req.body
  if (!name || !email || !password) return res.status(400).json({ error: 'Name, email and password required' })
  if (password.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters' })
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email.toLowerCase())
  if (existing) return res.status(409).json({ error: 'Email already registered' })
  const hash = await bcrypt.hash(password, 10)
  const id   = uuid()
  db.prepare(`INSERT INTO users (id,name,email,password_hash,avatar_seed,joined_at) VALUES (?,?,?,?,?,datetime('now'))`)
    .run(id, name.trim(), email.toLowerCase(), hash, email)
  const user  = db.prepare('SELECT * FROM users WHERE id = ?').get(id)
  const token = signToken({ id: user.id, email: user.email })
  res.status(201).json({ token, user: sanitizeUser(user) })
})

router.post('/login', async (req, res) => {
  const { email, password } = req.body
  if (!email || !password) return res.status(400).json({ error: 'Email and password required' })
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email.toLowerCase())
  if (!user) return res.status(401).json({ error: 'Invalid email or password' })
  const valid = await bcrypt.compare(password, user.password_hash)
  if (!valid) return res.status(401).json({ error: 'Invalid email or password' })
  const token = signToken({ id: user.id, email: user.email })
  res.json({ token, user: sanitizeUser(user) })
})

router.get('/me', authMiddleware, (req, res) => {
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id)
  if (!user) return res.status(404).json({ error: 'User not found' })
  res.json({ user: sanitizeUser(user) })
})

function sanitizeUser(u) {
  return {
    id: u.id, name: u.name, email: u.email,
    avatarSeed: u.avatar_seed, joinedAt: u.joined_at,
    ecoPoints: u.eco_points ?? 0,
    impact: {
      co2_saved_kg:      u.total_co2_saved_kg,
      water_saved_l:     u.total_water_saved_l,
      energy_saved_kwh:  u.total_energy_saved_kwh,
      devices_listed:    u.total_devices_listed,
      gold_recovered_mg: u.total_gold_recovered_mg,
    }
  }
}

export default router
