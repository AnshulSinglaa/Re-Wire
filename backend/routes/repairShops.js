// routes/repairShops.js
import express from 'express'
import db from '../db/database.js'

const router = express.Router()

// GET /api/repair-shops?city=Bengaluru
router.get('/', (req, res) => {
  const { city, state, q } = req.query

  let query = 'SELECT * FROM repair_shops WHERE verified = 1'
  const params = []

  if (city) {
    query += ' AND (city LIKE ? OR city = ?)'
    params.push(`%${city}%`, city)
  }
  if (state) {
    query += ' AND state LIKE ?'
    params.push(`%${state}%`)
  }
  if (q) {
    query += ' AND (name LIKE ? OR specialties LIKE ? OR city LIKE ?)'
    params.push(`%${q}%`, `%${q}%`, `%${q}%`)
  }

  query += ' ORDER BY rating DESC LIMIT 10'
  const shops = db.prepare(query).all(...params)

  // Return all cities available if no filter
  const cities = db.prepare('SELECT DISTINCT city, state FROM repair_shops ORDER BY city').all()
  res.json({ shops, cities })
})

// GET /api/repair-shops/cities — for dropdown
router.get('/cities', (req, res) => {
  const cities = db.prepare('SELECT DISTINCT city, state FROM repair_shops ORDER BY city').all()
  res.json({ cities })
})

export default router
