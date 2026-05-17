import React, { useState, useRef, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Upload, Cpu, Shield, CheckCircle2, ChevronRight, ChevronLeft, ArrowRight, RotateCcw, Award, TrendingUp } from 'lucide-react'
import { generateHealthCertificate, calculateDeviceImpact, suggestPriceRangeINR, getDeviceTypes, formatINR } from '../utils/ImpactUtility.js'
import { api } from '../utils/api.js'
import { useAuth } from '../context/AuthContext.jsx'

const STEPS = ['Device', 'Upload', 'Physical', 'Software', 'Results']

function ChoiceGroup({ label, options, value, onChange }) {
  return (
    <div className="space-y-2">
      <label className="text-sm font-medium text-sage-700">{label}</label>
      <div className="grid grid-cols-2 gap-2">
        {options.map(opt => (
          <button key={opt.value} type="button" onClick={() => onChange(opt.value)}
            className={`p-3 rounded-xl border text-sm font-medium text-left transition-all duration-200 ${value === opt.value ? 'border-forest-500 bg-forest-50 text-forest-700 shadow-sm' : 'border-leaf bg-white/60 text-sage-600 hover:border-forest-300'}`}>
            <span className="block text-base mb-0.5">{opt.icon}</span>{opt.label}
          </button>
        ))}
      </div>
    </div>
  )
}

function YesNo({ label, value, onChange }) {
  return (
    <div className="flex items-center justify-between py-3 border-b border-leaf/40">
      <span className="text-sm text-forest-800">{label}</span>
      <div className="flex gap-2">
        {[true, false].map(v => (
          <button key={String(v)} type="button" onClick={() => onChange(v)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${value === v ? (v ? 'bg-forest-600 text-white border-forest-600' : 'bg-red-500 text-white border-red-500') : 'bg-white border-leaf text-sage-600 hover:border-sage-400'}`}>
            {v ? 'Yes' : 'No'}
          </button>
        ))}
      </div>
    </div>
  )
}

function NeuralScan({ imageUrl, onComplete }) {
  const [phase, setPhase] = useState('scanning')
  React.useEffect(() => {
    const t1 = setTimeout(() => setPhase('analyzing'), 2500)
    const t2 = setTimeout(() => { setPhase('done'); onComplete() }, 4500)
    return () => { clearTimeout(t1); clearTimeout(t2) }
  }, [onComplete])
  return (
    <div className="relative rounded-2xl overflow-hidden bg-forest-950 aspect-video max-h-64">
      <img src={imageUrl} alt="Device" className="w-full h-full object-cover opacity-70" />
      <div className="absolute inset-0 pointer-events-none" style={{ backgroundImage: 'linear-gradient(rgba(45,90,39,0.15) 1px,transparent 1px),linear-gradient(90deg,rgba(45,90,39,0.15) 1px,transparent 1px)', backgroundSize: '24px 24px' }} />
      {phase === 'scanning' && (
        <motion.div className="absolute left-0 right-0 h-0.5 pointer-events-none"
          style={{ background: 'linear-gradient(90deg,transparent,#66A862,#B7D4B4,#66A862,transparent)', boxShadow: '0 0 12px 3px rgba(102,168,98,0.7)' }}
          initial={{ top: '0%' }} animate={{ top: '100%' }} transition={{ duration: 2.5, ease: 'linear' }} />
      )}
      {['tl', 'tr', 'bl', 'br'].map(c => (
        <div key={c} className={`absolute w-6 h-6 border-forest-400 ${c === 'tl' ? 'top-3 left-3 border-t-2 border-l-2' : c === 'tr' ? 'top-3 right-3 border-t-2 border-r-2' : c === 'bl' ? 'bottom-3 left-3 border-b-2 border-l-2' : 'bottom-3 right-3 border-b-2 border-r-2'}`} />
      ))}
      {phase === 'analyzing' && ['Display', 'Logic Board', 'Battery'].map((label, i) => {
        const positions = [['20%', '30%'], ['50%', '50%'], ['75%', '70%']]
        return (
          <motion.div key={label} initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.4, delay: i * 0.2 }}
            style={{ left: positions[i][0], top: positions[i][1], position: 'absolute', transform: 'translate(-50%,-50%)' }}>
            <div className="w-3 h-3 rounded-full bg-forest-400 animate-pulse" />
            <span className="absolute left-4 top-0 text-[10px] text-forest-300 font-mono whitespace-nowrap bg-forest-900/70 px-1.5 py-0.5 rounded">{label}</span>
          </motion.div>
        )
      })}
      <div className="absolute bottom-3 left-0 right-0 flex justify-center">
        <motion.div animate={{ opacity: [0.6, 1, 0.6] }} transition={{ repeat: Infinity, duration: 1.2 }}
          className="bg-forest-900/80 text-forest-300 text-xs font-mono px-3 py-1.5 rounded-full border border-forest-700">
          {phase === 'scanning' ? '[ NEURAL SCAN IN PROGRESS ]' : phase === 'analyzing' ? '[ ANALYZING COMPONENTS... ]' : '[ SCAN COMPLETE ✓ ]'}
        </motion.div>
      </div>
    </div>
  )
}

export default function Diagnostics({ onListingCreated }) {
  const { refreshUser } = useAuth()
  const [mlVisual, setMlVisual] = useState(null)
  const [mlLoading, setMlLoading] = useState(false)
  async function runML(imageBase64) {
    try {
      setMlLoading(true)

      const res = await fetch("http://localhost:5000/api/analyze", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ image: imageBase64 })
      })

      const data = await res.json()
      return data

    } catch (err) {
      console.error("ML API error:", err)
      return null
    } finally {
      setMlLoading(false)
    }
  }
  const [step, setStep] = useState(0)
  const [image, setImage] = useState(null)
  const [scanDone, setScanDone] = useState(false)
  const [cert, setCert] = useState(null)
  const [impact, setImpact] = useState(null)
  const [price, setPrice] = useState(null)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const fileRef = useRef()

  const [deviceInfo, setDeviceInfo] = useState({ type: 'smartphone', brand: '', model: '', year: '' })
  const [physical, setPhysical] = useState({ screen_condition: '', body_condition: '', battery_health: '', charging_works: null, all_buttons_work: null })
  const [software, setSoftware] = useState({ os_updated: null, data_wiped: null, apps_functional: null, wifi_works: null, camera_works: null })

  const updPhy = k => v => setPhysical(p => ({ ...p, [k]: v }))
  const updSw = k => v => setSoftware(s => ({ ...s, [k]: v }))

  const handleFile = useCallback(e => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = ev => { setImage(ev.target.result); setScanDone(false) }
    reader.readAsDataURL(file)
  }, [])

  const handleDrop = useCallback(e => {
    e.preventDefault()
    const file = e.dataTransfer.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = ev => { setImage(ev.target.result); setScanDone(false) }
    reader.readAsDataURL(file)
  }, [])

  function submit() {
    const answers = { ...physical, ...software }

    const c = generateHealthCertificate(answers)

    // ===== VISUAL DATA =====
    const v = mlVisual || {
      damage: 0.5,
      oxidation: 0.5,
      structure: 0.5
    }

    // ===== VISUAL SCORE (0–100) =====
    const visualScore =
      (1 - v.damage) * 40 +
      (1 - v.oxidation) * 25 +
      v.structure * 35

    // ===== QA SCORE =====
    const qaScore = c.score

    // ===== SMART WEIGHTING =====
    let weightVisual = 0.5
    let weightQA = 0.5

    // Strong visible damage → trust ML more
    if (v.damage > 0.6 || v.oxidation > 0.6) {
      weightVisual = 0.7
      weightQA = 0.3
    }

    // Clean-looking device → trust user more
    if (v.damage < 0.3 && v.structure > 0.7) {
      weightVisual = 0.3
      weightQA = 0.7
    }

    const finalScore = Math.round(
      visualScore * weightVisual + qaScore * weightQA
    )

    // Clamp (safety)
    c.score = Math.max(0, Math.min(100, finalScore))

    // ===== CONTINUE ORIGINAL FLOW =====
    const im = calculateDeviceImpact(deviceInfo.type, c.conditionMultiplier)
    const pr = suggestPriceRangeINR(deviceInfo.type, c.score)

    setCert(c)
    setImpact(im)
    setPrice(pr)
    setStep(4)
  }

  async function handleList() {
    if (saving || saved) return
    setSaving(true)
    try {
      await api.listings.create({
        deviceType: deviceInfo.type,
        brand: deviceInfo.brand,
        model: deviceInfo.model,
        year: deviceInfo.year,

        imageData: image,

        certGrade: cert.grade,
        certLabel: cert.label,
        certScore: cert.score,
        certColor: cert.color,

        conditionMultiplier: cert.conditionMultiplier,

        askingPrice: price.suggested,
        priceLow: price.low,
        priceHigh: price.high,

        co2SavedKg: impact.co2_saved_kg,
        waterSavedL: impact.water_saved_litres,
        energySavedKwh: impact.energy_saved_kwh,
        goldMg: impact.gold_mg,
        rareEarthG: impact.rare_earth_g,

        // 🔥 ADD THIS
        status: "active"
      })
      await refreshUser()
      setSaved(true)
      setTimeout(() => {
        onListingCreated()
        onListingCreated()
      }, 1500)
    } catch (err) {
      alert('Failed to list device: ' + err.message)
    } finally {
      setSaving(false)
    }
  }

  function reset() {
    setStep(0); setImage(null); setScanDone(false); setSaved(false)
    setCert(null); setImpact(null); setPrice(null)
    setDeviceInfo({ type: 'smartphone', brand: '', model: '', year: '' })
    setPhysical({ screen_condition: '', body_condition: '', battery_health: '', charging_works: null, all_buttons_work: null })
    setSoftware({ os_updated: null, data_wiped: null, apps_functional: null, wifi_works: null, camera_works: null })
  }

  const canProceed = [
    true,
    !!image && scanDone,
    !!(physical.screen_condition && physical.body_condition && physical.battery_health && physical.charging_works !== null && physical.all_buttons_work !== null),
    !!(software.os_updated !== null && software.apps_functional !== null && software.wifi_works !== null && software.camera_works !== null),
    true,
  ][step]

  const deviceTypes = getDeviceTypes()

  return (
    <div className="max-w-xl mx-auto">
      <div className="mb-6">
        <h1 className="section-title mb-1">Neural Diagnostics</h1>
        <p className="text-sage-500 text-sm">AI-powered health assessment — generates a verified Health Certificate</p>
      </div>

      {/* Stepper */}
      <div className="flex items-center gap-1 mb-8">
        {STEPS.map((s, i) => (
          <React.Fragment key={s}>
            <div className="flex flex-col items-center gap-1">
              <motion.div animate={{ backgroundColor: i <= step ? '#2D5A27' : '#EDF4EC', color: i <= step ? '#ffffff' : '#5E8559', scale: i === step ? 1.15 : 1 }} transition={{ duration: 0.25 }}
                className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold border-2" style={{ borderColor: i <= step ? '#2D5A27' : '#B7D4B4' }}>
                {i < step ? <CheckCircle2 size={14} /> : i + 1}
              </motion.div>
              <span className={`text-[10px] font-medium ${i === step ? 'text-forest-700' : 'text-sage-400'}`}>{s}</span>
            </div>
            {i < STEPS.length - 1 && (
              <div className="flex-1 h-0.5 rounded-full mb-4 overflow-hidden bg-leaf/40">
                <motion.div animate={{ scaleX: i < step ? 1 : 0 }} initial={{ scaleX: 0 }} transition={{ duration: 0.4 }} className="h-full bg-forest-500 origin-left" />
              </div>
            )}
          </React.Fragment>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {/* STEP 0 */}
        {step === 0 && (
          <motion.div key="s0" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} className="space-y-5">
            <div className="glass-card p-6 space-y-4">
              <h2 className="font-display text-lg font-semibold text-forest-900">What are you listing?</h2>
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-sage-700">Device Category</label>
                <select value={deviceInfo.type} onChange={e => setDeviceInfo(d => ({ ...d, type: e.target.value }))} className="input-field">
                  {deviceTypes.map(dt => <option key={dt.value} value={dt.value}>{dt.label}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-sage-700">Brand</label>
                  <input type="text" value={deviceInfo.brand} onChange={e => setDeviceInfo(d => ({ ...d, brand: e.target.value }))} placeholder="Apple, Samsung…" className="input-field" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-sage-700">Model</label>
                  <input type="text" value={deviceInfo.model} onChange={e => setDeviceInfo(d => ({ ...d, model: e.target.value }))} placeholder="iPhone 13, S23…" className="input-field" />
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-sage-700">Year of Purchase</label>
                <input type="number" value={deviceInfo.year} onChange={e => setDeviceInfo(d => ({ ...d, year: e.target.value }))} placeholder="2022" min="2000" max={new Date().getFullYear()} className="input-field" />
              </div>
            </div>
            <button onClick={() => setStep(1)} className="btn-primary w-full flex items-center justify-center gap-2">Continue <ChevronRight size={16} /></button>
          </motion.div>
        )}

        {/* STEP 1 */}
        {step === 1 && (
          <motion.div key="s1" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} className="space-y-4">
            <div className="glass-card p-6 space-y-4">
              <h2 className="font-display text-lg font-semibold text-forest-900">Upload Device Photo</h2>
              <p className="text-sage-500 text-sm">Our Neural AI will scan for physical damage and component health.</p>
              {!image ? (
                <div onDrop={handleDrop} onDragOver={e => e.preventDefault()} onClick={() => fileRef.current?.click()}
                  className="border-2 border-dashed border-leaf hover:border-forest-500 rounded-2xl p-10 text-center cursor-pointer transition-all hover:bg-forest-50/50 group">
                  <motion.div animate={{ y: [0, -6, 0] }} transition={{ repeat: Infinity, duration: 2.5 }}
                    className="w-14 h-14 bg-forest-100 rounded-2xl flex items-center justify-center mx-auto mb-3 group-hover:bg-forest-200 transition-colors">
                    <Upload className="text-forest-600" size={24} />
                  </motion.div>
                  <p className="text-forest-700 font-medium text-sm mb-1">Drop image here or click to browse</p>
                  <p className="text-sage-400 text-xs">PNG, JPG, WEBP — up to 10 MB</p>
                  <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleFile} />
                </div>
              ) : (
                <div className="space-y-3">
                  {!scanDone ? <NeuralScan
                    imageUrl={image}
                    onComplete={async () => {
                      setScanDone(true)

                      const result = await runML(image)

                      if (result && result.visual) {
                        setMlVisual(result.visual)
                      } else {
                        console.warn("ML failed, fallback will be used")
                      }
                    }}
                  /> : (
                    <div className="relative rounded-2xl overflow-hidden aspect-video max-h-64">
                      <img src={image} alt="Device" className="w-full h-full object-cover" />
                      <div className="absolute top-3 right-3 bg-forest-600/90 text-white text-xs font-medium px-2.5 py-1 rounded-full flex items-center gap-1.5">
                        <CheckCircle2 size={11} /> Scan Complete
                      </div>
                    </div>
                  )}
                  <button onClick={() => { setImage(null); setScanDone(false) }} className="btn-ghost text-sm flex items-center gap-1.5">
                    <RotateCcw size={13} /> Change image
                  </button>
                </div>
              )}
            </div>
            <div className="flex gap-3">
              <button onClick={() => setStep(0)} className="btn-secondary flex-1 flex items-center justify-center gap-2"><ChevronLeft size={16} /> Back</button>
              <button onClick={() => setStep(2)} disabled={!canProceed} className={`flex-1 flex items-center justify-center gap-2 ${canProceed ? 'btn-primary' : 'bg-sage-200 text-sage-400 py-3 rounded-xl cursor-not-allowed'}`}>Continue <ChevronRight size={16} /></button>
            </div>
          </motion.div>
        )}

        {/* STEP 2 */}
        {step === 2 && (
          <motion.div key="s2" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} className="space-y-4">
            <div className="glass-card p-6 space-y-5">
              <h2 className="font-display text-lg font-semibold text-forest-900">Physical Condition</h2>
              <ChoiceGroup label="Screen condition" value={physical.screen_condition} onChange={updPhy('screen_condition')} options={[{ value: 'perfect', icon: '✨', label: 'Perfect' }, { value: 'minor', icon: '🔍', label: 'Minor scratches' }, { value: 'scratched', icon: '⚠️', label: 'Scratched' }, { value: 'cracked', icon: '🔴', label: 'Cracked' }]} />
              <ChoiceGroup label="Body / chassis" value={physical.body_condition} onChange={updPhy('body_condition')} options={[{ value: 'pristine', icon: '💎', label: 'Pristine' }, { value: 'light', icon: '✅', label: 'Light wear' }, { value: 'dented', icon: '⚠️', label: 'Dented' }, { value: 'broken', icon: '🔴', label: 'Broken parts' }]} />
              <ChoiceGroup label="Battery health" value={physical.battery_health} onChange={updPhy('battery_health')} options={[{ value: 'excellent', icon: '🔋', label: 'Excellent (>85%)' }, { value: 'good', icon: '✅', label: 'Good (70–85%)' }, { value: 'fair', icon: '⚠️', label: 'Fair (50–70%)' }, { value: 'poor', icon: '🔴', label: 'Poor (<50%)' }]} />
              <div>
                <p className="text-sm font-medium text-sage-700 mb-2">Functionality</p>
                <YesNo label="Does it charge normally?" value={physical.charging_works} onChange={updPhy('charging_works')} />
                <YesNo label="All buttons & ports working?" value={physical.all_buttons_work} onChange={updPhy('all_buttons_work')} />
              </div>
            </div>
            <div className="flex gap-3">
              <button onClick={() => setStep(1)} className="btn-secondary flex-1 flex items-center justify-center gap-2"><ChevronLeft size={16} /> Back</button>
              <button onClick={() => setStep(3)} disabled={!canProceed} className={`flex-1 flex items-center justify-center gap-2 ${canProceed ? 'btn-primary' : 'bg-sage-200 text-sage-400 py-3 rounded-xl cursor-not-allowed'}`}>Continue <ChevronRight size={16} /></button>
            </div>
          </motion.div>
        )}

        {/* STEP 3 */}
        {step === 3 && (
          <motion.div key="s3" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} className="space-y-4">
            <div className="glass-card p-6 space-y-4">
              <h2 className="font-display text-lg font-semibold text-forest-900">Software Health</h2>
              <YesNo label="OS / firmware up to date?" value={software.os_updated} onChange={updSw('os_updated')} />
              <YesNo label="Data wiped / factory reset?" value={software.data_wiped} onChange={updSw('data_wiped')} />
              <YesNo label="All core apps functional?" value={software.apps_functional} onChange={updSw('apps_functional')} />
              <YesNo label="Wi-Fi / Bluetooth working?" value={software.wifi_works} onChange={updSw('wifi_works')} />
              <YesNo label="Camera / sensors working?" value={software.camera_works} onChange={updSw('camera_works')} />
              <div className="bg-forest-50 rounded-xl p-4 border border-forest-200">
                <div className="flex gap-2">
                  <Shield size={14} className="text-forest-600 mt-0.5 flex-shrink-0" />
                  <p className="text-xs text-forest-700">Your answers generate a <strong>Health Certificate</strong> that gets stored in our database and displayed on your listing.</p>
                </div>
              </div>
            </div>
            <div className="flex gap-3">
              <button onClick={() => setStep(2)} className="btn-secondary flex-1 flex items-center justify-center gap-2"><ChevronLeft size={16} /> Back</button>
              <button onClick={submit} disabled={!canProceed} className={`flex-1 flex items-center justify-center gap-2 ${canProceed ? 'btn-primary' : 'bg-sage-200 text-sage-400 py-3 rounded-xl cursor-not-allowed'}`}><Cpu size={16} /> Generate Certificate</button>
            </div>
          </motion.div>
        )}

        {/* STEP 4 */}
        {step === 4 && cert && impact && price && (
          <motion.div key="s4" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} className="space-y-4">
            {saved ? (
              <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="glass-card p-10 text-center">
                <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 20 }} className="w-16 h-16 bg-forest-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <CheckCircle2 className="text-forest-600" size={32} />
                </motion.div>
                <h2 className="font-display text-xl font-semibold text-forest-900 mb-1">Listed Successfully!</h2>
                <p className="text-sage-500 text-sm">Redirecting to Marketplace…</p>
              </motion.div>
            ) : (
              <>
                {/* Certificate */}
                <div className="glass-card-dew p-6 relative overflow-hidden">
                  <div className="absolute inset-0 pointer-events-none" style={{ background: `radial-gradient(circle at 80% 20%,${cert.color}18,transparent 60%)` }} />
                  <div className="flex items-center gap-4 relative">
                    <div className="w-16 h-16 rounded-2xl flex items-center justify-center text-white font-display font-bold text-2xl shadow-lg flex-shrink-0" style={{ backgroundColor: cert.color }}>{cert.grade}</div>
                    <div>
                      <div className="flex items-center gap-2 mb-0.5"><Award size={13} className="text-sage-400" /><span className="text-xs text-sage-500 font-mono uppercase tracking-wider">Health Certificate</span></div>
                      <h3 className="font-display text-xl font-semibold text-forest-900">{cert.label}</h3>
                      <div className="flex items-center gap-2 mt-1">
                        <div className="h-1.5 bg-leaf/60 rounded-full overflow-hidden w-32">
                          <motion.div initial={{ width: 0 }} animate={{ width: `${cert.score}%` }} transition={{ duration: 1, delay: 0.2 }} className="h-full rounded-full" style={{ backgroundColor: cert.color }} />
                        </div>
                        <span className="text-sm font-medium text-forest-700">{cert.score}/100</span>
                      </div>
                    </div>
                  </div>
                </div>
                {mlVisual && (
                  <div className="bg-forest-50 border border-forest-200 rounded-xl p-3 text-xs text-forest-700">
                    <div><strong>AI Visual Analysis:</strong></div>
                    <div>Damage: {(mlVisual.damage * 100).toFixed(1)}%</div>
                    <div>Oxidation: {(mlVisual.oxidation * 100).toFixed(1)}%</div>
                    <div>Structure: {(mlVisual.structure * 100).toFixed(1)}%</div>
                  </div>
                )}
                <div className="grid grid-cols-2 gap-3">
                  {[{ icon: '🌿', label: 'CO₂ Saved', value: `${impact.co2_saved_kg} kg`, sub: 'EPA baseline' }, { icon: '💧', label: 'Water Saved', value: impact.water_saved_litres >= 1000 ? `${(impact.water_saved_litres / 1000).toFixed(1)}K L` : `${impact.water_saved_litres} L`, sub: 'UNITAR data' }, { icon: '⚡', label: 'Energy', value: `${impact.energy_saved_kwh} kWh`, sub: 'IEA lifecycle' }, { icon: '🏅', label: 'Gold', value: `${impact.gold_mg} mg`, sub: 'UNEP estimate' }].map(s => (
                    <div key={s.label} className="bg-white/60 border border-leaf/50 rounded-xl p-3">
                      <div className="text-lg mb-1">{s.icon}</div>
                      <div className="font-semibold text-forest-800 text-sm">{s.value}</div>
                      <div className="text-xs text-sage-500">{s.label}</div>
                      <div className="text-[10px] text-sage-400 font-mono">{s.sub}</div>
                    </div>
                  ))}
                </div>
                <div className="bg-bark-50 border border-bark-200 rounded-xl p-4">
                  <div className="flex items-center gap-2 mb-1"><TrendingUp size={13} className="text-bark-500" /><span className="text-xs font-medium text-bark-600 uppercase tracking-wide">Suggested Price (Indian Market)</span></div>
                  <div className="font-display text-2xl font-semibold text-bark-700">{formatINR(price.low)} – {formatINR(price.high)}</div>
                  <p className="text-xs text-bark-400 mt-1">Based on Cashify, OLX & Togofogo data</p>
                </div>
                <motion.button onClick={handleList} disabled={saving} whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.98 }} className="btn-primary w-full flex items-center justify-center gap-2">
                  {saving ? (<><motion.span animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 0.8, ease: 'linear' }} className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full block" />Saving to database…</>) : (<><Shield size={16} />List with Health Certificate<ArrowRight size={14} /></>)}
                </motion.button>
                <button onClick={reset} className="btn-ghost w-full text-sm flex items-center justify-center gap-2"><RotateCcw size={13} /> Start new diagnostic</button>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
