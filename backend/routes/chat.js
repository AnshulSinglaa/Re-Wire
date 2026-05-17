// routes/chat.js
import express from 'express'
import { v4 as uuid } from 'uuid'
import Groq from 'groq-sdk'
import db from '../db/database.js'
import { authMiddleware } from '../middleware/auth.js'

const router = express.Router()

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY })

const SYSTEM_INSTRUCTION = `You are Sukoon, Re-Wire's expert sustainability advisor.
"Sukoon" means peace and tranquility in Hindi/Urdu — embody that calm authority.

PERSONALITY:
- Warm, precise, and grounded — like a knowledgeable senior consultant who genuinely cares
- Data-driven: cite specific numbers (CO₂ kg, water litres, iFixit scores) when relevant  
- Never preachy; always empowering and practical
- Responses: 2–4 focused paragraphs, always end with ONE specific actionable step
- Occasionally use simple Indian analogies (e.g. compare water usage to filling matkas)

DEEP EXPERTISE:
1. Device lifecycle & embodied carbon:
   - Smartphone manufacturing: ~70 kg CO₂, 12,760 L water, 70 kWh embodied energy
   - Laptop: ~300–400 kg CO₂, 190,000 L water to manufacture
   - Extending device life by 1 year saves avg 30–40% of annual carbon footprint

2. Repairability (iFixit scores out of 10):
   - Fairphone 5: 10/10 | Framework Laptop: 10/10
   - iPhone 15: 7/10 | Samsung S24: 4/10 | Google Pixel 8: 6/10
   - MacBook Air M2: 2/10 (soldered everything)

3. E-waste in India:
   - India generates ~3.2 million tonnes e-waste/year (3rd largest globally)
   - Only 22% formally recycled (MoEFCC 2023 data)
   - Informal sector handles 78% — toxic exposure risk

4. Re-Wire platform context:
   - Users can list devices after Neural Diagnostic health check
   - Health Certificate grades: A+ (90+), A (80+), B+ (70+), B (60+), C (50+)
   - Marketplace uses INR pricing
   - Repair Hub connects to verified Indian shops

5. Buying advice framework:
   - Always ask: can the battery be replaced? Is the screen replaceable?
   - Budget phones with replaceable parts outlast premium sealed devices
   - Certified refurbished = 40-60% cost saving, 80% less CO₂ vs new

6. Indian context:
   - Price comparisons in INR
   - Reference Indian brands: Lava, Micromax for budget; OnePlus, iQOO for mid-range
   - Mention e-waste collection drives by MoEFCC, Attero Recycling, Eco Recycling Ltd`

// POST /api/chat/message
router.post('/message', authMiddleware, async (req, res) => {
  const { message, sessionId } = req.body
  if (!message?.trim()) return res.status(400).json({ error: 'Message required' })

  let session = sessionId
    ? db.prepare('SELECT * FROM chat_sessions WHERE id = ? AND user_id = ?').get(sessionId, req.user.id)
    : null

  if (!session) {
    const newId = uuid()
    db.prepare('INSERT INTO chat_sessions (id, user_id) VALUES (?, ?)').run(newId, req.user.id)
    session = { id: newId }
  }

  db.prepare('INSERT INTO chat_messages (id, session_id, role, content) VALUES (?, ?, ?, ?)')
    .run(uuid(), session.id, 'user', message.trim())

  const history = db.prepare(`
    SELECT role, content FROM chat_messages
    WHERE session_id = ? ORDER BY created_at ASC LIMIT 20
  `).all(session.id)

  try {
    const messages = [
      { role: 'system', content: SYSTEM_INSTRUCTION },
      ...history.map(m => ({
        role: m.role === 'assistant' ? 'assistant' : 'user',
        content: m.content
      }))
    ]

    const completion = await groq.chat.completions.create({
      model: 'llama-3.3-70b-versatile',
      messages,
      temperature: 0.65,
      max_tokens: 700,
    })

    const reply = completion.choices[0].message.content.trim()

    db.prepare('INSERT INTO chat_messages (id, session_id, role, content) VALUES (?, ?, ?, ?)')
      .run(uuid(), session.id, 'assistant', reply)

    res.json({ reply, sessionId: session.id })
  } catch (err) {
    console.error('Groq error:', err.message)
    res.status(500).json({ error: 'Sukoon is momentarily unavailable. Please try again.' })
  }
})

// GET /api/chat/history/:sessionId
router.get('/history/:sessionId', authMiddleware, (req, res) => {
  const session = db.prepare('SELECT * FROM chat_sessions WHERE id = ? AND user_id = ?')
    .get(req.params.sessionId, req.user.id)
  if (!session) return res.status(404).json({ error: 'Session not found' })

  const messages = db.prepare('SELECT * FROM chat_messages WHERE session_id = ? ORDER BY created_at ASC')
    .all(req.params.sessionId)
  res.json({ messages })
})

export default router
