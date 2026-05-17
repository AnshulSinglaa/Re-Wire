# 🌿 Re-Wire — Full-Stack Circular Electronics Platform

India's sustainable electronics marketplace with Neural Diagnostics, Health Certificates, AI advisor, and real database.

---

## 📁 Project Structure

```
rewire/
├── backend/                  ← Node.js (Express) + Python (FastAPI) + SQLite
│   ├── app.py                ← FastAPI Neural Diagnostics (port 5000)
│   ├── server.js             ← Express Entry point (port 4000)
│   ├── requirements.txt      ← Python dependencies
│   ├── package.json
│   ├── db/
│   │   └── database.js       ← SQLite schema + 20 seeded repair shops
│   ├── middleware/
│   │   └── auth.js           ← JWT sign + verify
│   └── routes/
│       ├── auth.js           ← POST /signup, /login, GET /me
│       ├── listings.js       ← GET/POST/PATCH listings + platform stats
│       ├── repairShops.js    ← GET shops by city
│       └── chat.js           ← POST Groq chat (server-side)
│
└── frontend/                 ← React + Vite + Tailwind
    ├── index.html
    ├── vite.config.js        ← Proxies /api → localhost:4000
    ├── tailwind.config.js    ← Nature theme palette
    ├── package.json
    └── src/
        ├── App.jsx           ← Root shell, nav, routing, toasts
        ├── main.jsx
        ├── index.css
        ├── context/
        │   └── AuthContext.jsx   ← Global user state via JWT
        ├── utils/
        │   ├── api.js            ← Centralized fetch client
        │   └── ImpactUtility.js  ← EPA/UNITAR/IEA calculations (INR pricing)
        └── components/
            ├── Auth.jsx          ← Login / Sign-up → calls /api/auth
            ├── Dashboard.jsx     ← Personalized per-user impact stats from DB
            ├── Diagnostics.jsx   ← Neural scan → Health Certificate → DB listing
            ├── Marketplace.jsx   ← INR listings from DB + Repair Hub from DB
            └── SukoonBot.jsx     ← Groq chatbot (Llama 3.3)
```

---

## 🗄️ Database Schema (SQLite — `backend/db/rewire.db`)

| Table | Key columns |
|---|---|
| `users` | id, name, email, password_hash, joined_at, total_co2_saved_kg, total_water_saved_l, total_energy_saved_kwh, total_devices_listed, total_gold_recovered_mg |
| `listings` | id, seller_id, seller_name, device_type, brand, model, year, image_data, cert_grade, cert_score, asking_price, co2_saved_kg, water_saved_l, listed_at, status |
| `repair_shops` | id, name, address, city, state, phone, rating, specialties, wait_time, open_hours, verified, lat, lng |
| `chat_sessions` | id, user_id, created_at |
| `chat_messages` | id, session_id, role, content, created_at |

Pre-seeded with **20 real Indian repair shops** across Bengaluru, Mumbai, Delhi, Pune, Hyderabad, Chennai, Kolkata, Ahmedabad, Jaipur, Chandigarh, Bhopal.

---

## 🚀 Setup & Run

### Prerequisites
- Node.js ≥ 18
- npm ≥ 9

### Step 1 — Backend

```bash
cd backend
npm install
pip install fastapi uvicorn pydantic pillow numpy opencv-python-headless python-dotenv
python app.py
node server.js
```

Backend runs on **http://localhost:4000**

### Step 2 — Add your Groq API Key

Create or open the `.env` file in the root directory and add your Groq API key:

```env
GROQ_API_KEY=your_groq_api_key_here
```

Get your free key from **https://console.groq.com/keys**

### Step 3 — Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend runs on **http://localhost:3000**

> The Vite dev server automatically proxies all `/api` requests to the backend on port 4000.

---

## 🔑 API Key Notes

**Sukoon Bot** uses the Groq API (Llama 3.3). The API key is securely loaded from your `.env` file. The free tier allows generous rate limits suitable for development.

Get your key free at: https://console.groq.com/keys

---

## 🌐 API Endpoints

### Auth
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/signup` | Register new user |
| POST | `/api/auth/login` | Login, returns JWT |
| GET | `/api/auth/me` | Get current user (requires Bearer token) |

### Listings
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/listings` | All available listings (query: type, grade, sort, search) |
| GET | `/api/listings/mine` | Authenticated user's listings |
| POST | `/api/listings` | Create listing + update user impact stats |
| PATCH | `/api/listings/:id/status` | Mark sold/available |
| GET | `/api/listings/stats/platform` | Platform-wide CO₂/water totals |

### Repair Shops
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/repair-shops?city=Bengaluru` | Search shops by city |
| GET | `/api/repair-shops/cities` | All available cities |

### Chat (Sukoon Bot via backend)
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/chat/message` | Send message, get Groq reply |
| GET | `/api/chat/history/:sessionId` | Get chat history |

### Diagnostics
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/analyze` | Neural device scan via FastAPI |

---

## 🔬 Impact Methodology

| Metric | Formula | Source |
|---|---|---|
| CO₂ saved | device_weight × 1.6 kg/kg × condition | EPA Electronics Recycling |
| Water saved | device_weight × water_intensity × condition | UNITAR E-waste Statistics 2023 |
| Embodied energy | device_kWh × condition | IEA Lifecycle Analysis |
| Gold recovered | device_gold_mg × condition | UNEP Critical Metals 2021 |

All impact stats are **stored per-user in the database** and displayed on the Dashboard as personalized, real numbers — not generic estimates.

---

## 💰 Pricing

All marketplace prices use **Indian Rupees (₹)** based on:
- Cashify refurbished market data
- OLX India verified seller averages
- Togofogo pricing
- Yaantra certified refurbished prices

---

## 🚢 Production Deployment

### Backend - Node.js (Railway / Render / VPS)
```bash
cd backend
npm install
node server.js
```
Set environment variable: `PORT=4000`

### Backend - Python FastAPI (Railway / Render / VPS)
```bash
cd backend
pip install -r requirements.txt
uvicorn app:app --host 0.0.0.0 --port 5000
```

### Frontend (Vercel / Netlify)
```bash
cd frontend
npm run build
```
Set the API base URL in `vite.config.js` proxy to point to your deployed backend URL.

### Security checklist for production:
- [ ] Change `JWT_SECRET` in `middleware/auth.js` to a long random string
- [ ] Ensure Groq API key is kept secure (now correctly using .env)
- [ ] Enable HTTPS
- [ ] Restrict CORS `origin` to your actual domain
- [ ] Add rate limiting to auth routes (use `express-rate-limit`)
