import 'dotenv/config'
// server.js — Re-Wire Backend
import express from 'express'
import cors    from 'cors'
import authRouter        from './routes/auth.js'
import listingsRouter    from './routes/listings.js'
import repairShopsRouter from './routes/repairShops.js'
import chatRouter        from './routes/chat.js'
import ecoPointsRouter   from './routes/ecoPoints.js'
import pickupsRouter     from './routes/pickups.js'

const app  = express()
const PORT = process.env.PORT || 4000

app.use(cors({ origin: 'http://localhost:3000', credentials: true }))
app.use(express.json({ limit: '10mb' }))
app.use((req, res, next) => {
  console.log("➡️", req.method, req.url);
  next();
});

app.use('/api/auth',         authRouter)
app.use('/api/listings',     listingsRouter)
app.use('/api/repair-shops', repairShopsRouter)
app.use('/api/chat',         chatRouter)
app.use('/api/eco-points',   ecoPointsRouter)
app.use('/api/pickups',      pickupsRouter)

app.get('/api/health', (_, res) => res.json({ status: 'ok', timestamp: new Date().toISOString() }))

app.listen(PORT, () => {
  console.log(`\n🌿 Re-Wire Backend running on http://localhost:${PORT}`)
  console.log(`   Routes: /api/auth, /api/listings, /api/repair-shops, /api/chat, /api/eco-points, /api/pickups\n`)
})