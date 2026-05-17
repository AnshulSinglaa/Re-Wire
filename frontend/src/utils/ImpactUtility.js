// utils/ImpactUtility.js — EPA/UNITAR/IEA scientific data
export const DEVICE_WEIGHTS = { smartphone:0.18, tablet:0.50, laptop:2.00, desktop:8.00, monitor:5.00, printer:7.00, smartwatch:0.04, headphones:0.25, router:0.50, camera:0.40, tv:15.00, gaming_console:3.50, keyboard:0.80, mouse:0.10, default:1.00 }
const CO2_KG_PER_KG = 1.6
const WATER_L_PER_KG = { smartphone:70888, tablet:25000, laptop:15000, desktop:8500, monitor:7000, printer:6000, smartwatch:100000, headphones:12000, router:10000, camera:18000, tv:6500, gaming_console:10000, keyboard:5000, mouse:8000, default:12000 }
const ENERGY_KWH     = { smartphone:70, tablet:150, laptop:300, desktop:600, monitor:400, printer:300, smartwatch:40, headphones:50, router:80, camera:120, tv:800, gaming_console:350, keyboard:80, mouse:30, default:200 }
const GOLD_MG        = { smartphone:34, tablet:50, laptop:200, desktop:500, monitor:100, printer:150, smartwatch:15, headphones:8, router:30, camera:40, tv:80, gaming_console:300, keyboard:20, mouse:10, default:80 }
const RARE_EARTH_G   = { smartphone:0.50, tablet:0.80, laptop:1.20, desktop:2.50, monitor:1.00, printer:0.80, smartwatch:0.30, headphones:0.20, router:0.40, camera:0.60, tv:1.50, gaming_console:1.80, keyboard:0.10, mouse:0.05, default:0.80 }

export function calculateDeviceImpact(deviceType = 'default', conditionMultiplier = 1.0) {
  const t  = deviceType.toLowerCase().replace(/\s+/g, '_')
  const w  = DEVICE_WEIGHTS[t]    ?? DEVICE_WEIGHTS.default
  const wt = WATER_L_PER_KG[t]   ?? WATER_L_PER_KG.default
  const e  = ENERGY_KWH[t]       ?? ENERGY_KWH.default
  const g  = GOLD_MG[t]          ?? GOLD_MG.default
  const re = RARE_EARTH_G[t]     ?? RARE_EARTH_G.default
  const m  = Math.min(1.0, Math.max(0.3, conditionMultiplier))
  return {
    co2_saved_kg:         parseFloat((w * CO2_KG_PER_KG * m).toFixed(2)),
    water_saved_litres:   Math.round(w * wt * m),
    energy_saved_kwh:     parseFloat((e * m).toFixed(1)),
    gold_mg:              parseFloat((g * m).toFixed(1)),
    rare_earth_g:         parseFloat((re * m).toFixed(3)),
    landfill_kg:          parseFloat(w.toFixed(3)),
    car_km_equivalent:    parseFloat((w * CO2_KG_PER_KG / 0.21).toFixed(1)),
    tree_days_equivalent: parseFloat(((w * CO2_KG_PER_KG * m) / 21 * 365).toFixed(1)),
  }
}

export function generateHealthCertificate(answers = {}) {
  let score = 100
  if (answers.screen_condition === 'cracked')    score -= 25
  if (answers.screen_condition === 'scratched')  score -= 10
  if (answers.screen_condition === 'minor')      score -= 3
  if (answers.body_condition   === 'dented')     score -= 15
  if (answers.body_condition   === 'broken')     score -= 30
  if (answers.body_condition   === 'light')      score -= 4
  if (answers.battery_health   === 'poor')       score -= 20
  if (answers.battery_health   === 'fair')       score -= 10
  if (answers.battery_health   === 'good')       score -= 3
  if (answers.charging_works   === false)        score -= 15
  if (answers.all_buttons_work === false)        score -= 10
  if (answers.os_updated       === false)        score -= 5
  if (answers.apps_functional  === false)        score -= 10
  if (answers.wifi_works       === false)        score -= 10
  if (answers.camera_works     === false)        score -= 8
  score = Math.max(0, Math.min(100, score))
  let grade, label, color
  if (score >= 90)      { grade='A+'; label='Like New';    color='#2D5A27' }
  else if (score >= 80) { grade='A';  label='Excellent';   color='#3F8B3A' }
  else if (score >= 70) { grade='B+'; label='Very Good';   color='#5E8559' }
  else if (score >= 60) { grade='B';  label='Good';        color='#80A37B' }
  else if (score >= 50) { grade='C';  label='Fair';        color='#A88C6E' }
  else if (score >= 35) { grade='D';  label='Poor';        color='#8E7055' }
  else                  { grade='F';  label='For Parts';   color='#725A43' }
  return { score, grade, label, color, conditionMultiplier: score / 100 }
}

// INR pricing based on Indian refurbished market (OLX, Cashify, Togofogo data)
const BASE_PRICES_INR = { smartphone:18000, tablet:14000, laptop:35000, desktop:22000, monitor:9000, printer:5000, smartwatch:8000, headphones:5000, router:2500, camera:15000, tv:20000, gaming_console:18000, keyboard:2500, mouse:1200, default:5000 }
export function suggestPriceRangeINR(deviceType = 'default', healthScore = 80) {
  const base = BASE_PRICES_INR[deviceType] ?? BASE_PRICES_INR.default
  const f    = healthScore / 100
  const low  = Math.round(base * f * 0.70 / 100) * 100
  const high = Math.round(base * f * 0.92 / 100) * 100
  return { low, high, suggested: Math.round((low + high) / 2 / 100) * 100 }
}

export function formatINR(n) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n)
}

export function formatImpactNumber(n) {
  if (n >= 1_000_000) return (n/1_000_000).toFixed(1)+'M'
  if (n >= 1_000)     return (n/1_000).toFixed(1)+'K'
  return n.toLocaleString('en-IN')
}

export function getDeviceTypes() {
  return Object.keys(DEVICE_WEIGHTS).filter(k => k !== 'default').map(k => ({
    value: k, label: k.replace(/_/g,' ').replace(/\b\w/g, c => c.toUpperCase())
  }))
}
