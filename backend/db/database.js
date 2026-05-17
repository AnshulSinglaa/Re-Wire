// db/database.js — SQLite database setup using better-sqlite3
import Database from 'better-sqlite3'
import { fileURLToPath } from 'url'
import path from 'path'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DB_PATH   = path.join(__dirname, 'rewire.db')

const db = new Database(DB_PATH)
db.pragma('journal_mode = WAL')
db.pragma('foreign_keys = ON')

// ─── Schema ───────────────────────────────────────────────────────────────────
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id            TEXT PRIMARY KEY,
    name          TEXT NOT NULL,
    email         TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    avatar_seed   TEXT,
    joined_at     TEXT NOT NULL DEFAULT (datetime('now')),
    total_co2_saved_kg      REAL NOT NULL DEFAULT 0,
    total_water_saved_l     REAL NOT NULL DEFAULT 0,
    total_energy_saved_kwh  REAL NOT NULL DEFAULT 0,
    total_devices_listed    INTEGER NOT NULL DEFAULT 0,
    total_gold_recovered_mg REAL NOT NULL DEFAULT 0,
    eco_points              INTEGER NOT NULL DEFAULT 0,
    eco_points_updated_at   TEXT
  );

  CREATE TABLE IF NOT EXISTS eco_points_log (
    id          TEXT PRIMARY KEY,
    user_id     TEXT NOT NULL REFERENCES users(id),
    points      INTEGER NOT NULL,
    action      TEXT NOT NULL,
    description TEXT,
    expires_at  TEXT NOT NULL,
    created_at  TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS eco_points_redemptions (
    id           TEXT PRIMARY KEY,
    user_id      TEXT NOT NULL REFERENCES users(id),
    points_used  INTEGER NOT NULL,
    reward_type  TEXT NOT NULL,
    reward_label TEXT,
    redeemed_at  TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS listings (
    id            TEXT PRIMARY KEY,
    seller_id     TEXT NOT NULL REFERENCES users(id),
    seller_name   TEXT NOT NULL,
    device_type   TEXT NOT NULL,
    brand         TEXT,
    model         TEXT,
    year          TEXT,
    image_data    TEXT,
    cert_grade    TEXT,
    cert_label    TEXT,
    cert_score    INTEGER,
    cert_color    TEXT,
    condition_multiplier REAL DEFAULT 0.8,
    asking_price  REAL NOT NULL,
    price_low     REAL,
    price_high    REAL,
    co2_saved_kg  REAL DEFAULT 0,
    water_saved_l REAL DEFAULT 0,
    energy_saved_kwh REAL DEFAULT 0,
    gold_mg       REAL DEFAULT 0,
    rare_earth_g  REAL DEFAULT 0,
    priority_listing INTEGER DEFAULT 0,
    status        TEXT NOT NULL DEFAULT 'available',
    listed_at     TEXT NOT NULL DEFAULT (datetime('now')),
    sold_at       TEXT
  );

  CREATE TABLE IF NOT EXISTS pickup_requests (
    id              TEXT PRIMARY KEY,
    user_id         TEXT NOT NULL REFERENCES users(id),
    user_name       TEXT NOT NULL,
    device_type     TEXT NOT NULL,
    brand           TEXT,
    model           TEXT,
    year            TEXT,
    image_data      TEXT,
    cert_grade      TEXT,
    cert_score      INTEGER,
    cert_color      TEXT,
    screen_condition    TEXT,
    body_condition      TEXT,
    battery_health      TEXT,
    charging_works      INTEGER,
    all_buttons_work    INTEGER,
    os_updated          INTEGER,
    data_wiped          INTEGER,
    apps_functional     INTEGER,
    wifi_works          INTEGER,
    camera_works        INTEGER,
    address         TEXT NOT NULL,
    city            TEXT NOT NULL,
    state           TEXT NOT NULL,
    pincode         TEXT NOT NULL,
    landmark        TEXT,
    pickup_date     TEXT NOT NULL,
    pickup_slot     TEXT NOT NULL,
    contact_phone   TEXT NOT NULL,
    eco_points_used INTEGER DEFAULT 0,
    status          TEXT NOT NULL DEFAULT 'scheduled',
    notes           TEXT,
    created_at      TEXT NOT NULL DEFAULT (datetime('now')),
    completed_at    TEXT
  );

  CREATE TABLE IF NOT EXISTS repair_shops (
    id          TEXT PRIMARY KEY,
    name        TEXT NOT NULL,
    address     TEXT NOT NULL,
    city        TEXT NOT NULL,
    state       TEXT NOT NULL,
    pincode     TEXT,
    phone       TEXT,
    rating      REAL DEFAULT 4.5,
    review_count INTEGER DEFAULT 0,
    specialties TEXT,
    wait_time   TEXT,
    open_hours  TEXT,
    verified    INTEGER DEFAULT 1,
    lat         REAL,
    lng         REAL
  );

  CREATE TABLE IF NOT EXISTS chat_sessions (
    id         TEXT PRIMARY KEY,
    user_id    TEXT REFERENCES users(id),
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS chat_messages (
    id         TEXT PRIMARY KEY,
    session_id TEXT NOT NULL REFERENCES chat_sessions(id),
    role       TEXT NOT NULL,
    content    TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
`)

// ─── Seed repair shops ────────────────────────────────────────────────────────
const shopCount = db.prepare('SELECT COUNT(*) as c FROM repair_shops').get().c
if (shopCount === 0) {
  const insertShop = db.prepare(`
    INSERT INTO repair_shops (id,name,address,city,state,pincode,phone,rating,review_count,specialties,wait_time,open_hours,verified,lat,lng)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,1,?,?)
  `)
  const shops = [
    ['shop_001','iCare Express','No. 12, Residency Road, Richmond Town','Bengaluru','Karnataka','560025','+91 80 4112 3344',4.8,312,'Smartphone,Laptop,Tablet','Same day','Mon–Sat 9am–8pm',12.9716,77.5946],
    ['shop_002','TechRevive Hub','45 Koramangala 4th Block, Near Sony Signal','Bengaluru','Karnataka','560034','+91 98450 77321',4.6,198,'Laptop,Desktop,Monitor','1–2 days','Mon–Sun 10am–7pm',12.9352,77.6245],
    ['shop_003','GreenFix Electronics','22 Indiranagar 100 Feet Road','Bengaluru','Karnataka','560038','+91 80 2527 9900',4.7,245,'All Electronics','Same day','Mon–Sat 9:30am–7:30pm',12.9719,77.6412],
    ['shop_004','Mobile Care Mumbai','Shop 7, Linking Road, Bandra West','Mumbai','Maharashtra','400050','+91 98200 44556',4.7,421,'Smartphone,Smartwatch,Tablet','Same day','Mon–Sun 10am–9pm',19.0607,72.8362],
    ['shop_005','Neptune Electronics Service','Lamington Road, Grant Road','Mumbai','Maharashtra','400007','+91 22 2308 1122',4.5,289,'All Electronics,PCB Repair','2–3 days','Mon–Sat 10am–7pm',18.9547,72.8193],
    ['shop_006','iGenius Repairs','Phoenix Marketcity, LBS Marg, Kurla','Mumbai','Maharashtra','400070','+91 98336 22110',4.6,176,'Apple Devices,Samsung','Same day','Mon–Sun 10am–10pm',19.0871,72.8797],
    ['shop_007','Nehru Place Tech Repair','M-15, Nehru Place Market','New Delhi','Delhi','110019','+91 11 4653 8822',4.4,534,'All Electronics,Laptop Battery','1 day','Mon–Sat 10am–8pm',28.5494,77.2514],
    ['shop_008','SmartFix Saket','DLF Place Mall, Saket, Level 2','New Delhi','Delhi','110017','+91 99101 33445',4.8,203,'Smartphone,Apple,Samsung','Same day','Mon–Sun 10am–10pm',28.5245,77.2066],
    ['shop_009','TechDost Noida','Sector 18, Atta Market, Noida','Noida','Uttar Pradesh','201301','+91 98182 77654',4.5,167,'Laptop,Gaming,Printer','1–2 days','Mon–Sat 9am–8pm',28.5706,77.3219],
    ['shop_010','Pune iRepair','FC Road, Shivajinagar','Pune','Maharashtra','411005','+91 20 2553 7799',4.7,289,'iPhone,MacBook,iPad','Same day','Mon–Sat 10am–8pm',18.5314,73.8446],
    ['shop_011','CircuitRevive Pune','Baner Road, Near Balewadi','Pune','Maharashtra','411045','+91 96234 88120',4.6,145,'Laptop,Desktop,Printer','1–2 days','Mon–Sat 9am–7pm',18.5590,73.7868],
    ['shop_012','Hi-Tech Repairs Hyderabad','Himayatnagar Main Road','Hyderabad','Telangana','500029','+91 40 2322 4455',4.5,312,'All Electronics','1 day','Mon–Sat 9:30am–7:30pm',17.4065,78.4772],
    ['shop_013','iSolve Hitech City','Cyber Towers, Hitech City','Hyderabad','Telangana','500081','+91 98492 33210',4.8,198,'Laptop,Smartphone,MacBook','Same day','Mon–Sun 9am–9pm',17.4477,78.3760],
    ['shop_014','Chennai Mobile World','Anna Nagar 2nd Avenue','Chennai','Tamil Nadu','600040','+91 44 2626 8877',4.6,267,'Smartphone,Feature Phone','Same day','Mon–Sat 9am–8pm',13.0850,80.2101],
    ['shop_015','TechCure T.Nagar','Usman Road, T.Nagar','Chennai','Tamil Nadu','600017','+91 98400 22334',4.7,189,'All Electronics,Battery','1 day','Mon–Sun 10am–8pm',13.0418,80.2341],
    ['shop_016','Kolkata Gadget Fix','Gariahat Road, Ballygunge','Kolkata','West Bengal','700019','+91 33 2461 5566',4.4,223,'Smartphone,Laptop','1–2 days','Mon–Sat 10am–7pm',22.5200,88.3639],
    ['shop_017','AhmedabadTech Repair','CG Road, Navrangpura','Ahmedabad','Gujarat','380009','+91 79 2656 7788',4.6,178,'All Electronics','Same day','Mon–Sat 9am–8pm',23.0346,72.5613],
    ['shop_018','Pink City Electronics','MI Road, Near Ajmeri Gate','Jaipur','Rajasthan','302001','+91 98290 44123',4.5,134,'Smartphone,Laptop,TV','1–2 days','Mon–Sat 10am–7pm',26.9124,75.7873],
    ['shop_019','Sector 17 Tech Hub','Sector 17-C, Shopping Complex','Chandigarh','Punjab','160017','+91 98154 33221',4.7,112,'Laptop,Smartphone,Tablet','Same day','Mon–Sat 10am–7pm',30.7414,76.7682],
    ['shop_020','Bhopal iRepair','MP Nagar Zone-1, Near BHEL','Bhopal','Madhya Pradesh','462011','+91 98930 11223',4.5,89,'Smartphone,Laptop','1 day','Mon–Sat 9:30am–7pm',23.2332,77.4272],
  ]
  shops.forEach(s => insertShop.run(...s))
  console.log('✅ Seeded', shops.length, 'repair shops')
}

export default db
