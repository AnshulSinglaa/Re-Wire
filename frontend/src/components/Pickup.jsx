import React, { useState, useRef, useCallback, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Upload, Cpu, Shield, CheckCircle2, ChevronRight, ChevronLeft, MapPin, Phone, Calendar, Clock, Leaf, RotateCcw, Truck, Star, AlertCircle } from 'lucide-react'
import { generateHealthCertificate, calculateDeviceImpact, getDeviceTypes } from '../utils/ImpactUtility.js'
import { api } from '../utils/api.js'
import { useAuth } from '../context/AuthContext.jsx'

const STEPS = ['Device', 'Upload', 'Condition', 'Address', 'Schedule', 'Confirm']

const INDIAN_STATES = ['Andhra Pradesh','Arunachal Pradesh','Assam','Bihar','Chhattisgarh','Goa','Gujarat','Haryana','Himachal Pradesh','Jharkhand','Karnataka','Kerala','Madhya Pradesh','Maharashtra','Manipur','Meghalaya','Mizoram','Nagaland','Odisha','Punjab','Rajasthan','Sikkim','Tamil Nadu','Telangana','Tripura','Uttar Pradesh','Uttarakhand','West Bengal','Delhi','Jammu & Kashmir','Ladakh','Chandigarh','Puducherry']

const TIME_SLOTS = [
  { id:'00-04', label:'12:00 AM – 4:00 AM', period:'🌙 Late Night' },
  { id:'04-08', label:'4:00 AM – 8:00 AM',  period:'🌅 Early Morning' },
  { id:'08-12', label:'8:00 AM – 12:00 PM', period:'☀️ Morning' },
  { id:'12-16', label:'12:00 PM – 4:00 PM', period:'🌤️ Afternoon' },
  { id:'16-20', label:'4:00 PM – 8:00 PM',  period:'🌆 Evening' },
  { id:'20-24', label:'8:00 PM – 12:00 AM', period:'🌙 Night' },
]

function YesNo({ label, value, onChange }) {
  return (
    <div className="flex items-center justify-between py-3 border-b border-leaf/40">
      <span className="text-sm text-forest-800">{label}</span>
      <div className="flex gap-2">
        {[true, false].map(v => (
          <button key={String(v)} type="button" onClick={() => onChange(v)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${value===v?(v?'bg-forest-600 text-white border-forest-600':'bg-red-500 text-white border-red-500'):'bg-white border-leaf text-sage-600 hover:border-sage-400'}`}>
            {v ? 'Yes' : 'No'}
          </button>
        ))}
      </div>
    </div>
  )
}

function ChoiceGroup({ label, options, value, onChange }) {
  return (
    <div className="space-y-2">
      <label className="text-sm font-medium text-sage-700">{label}</label>
      <div className="grid grid-cols-2 gap-2">
        {options.map(opt => (
          <button key={opt.value} type="button" onClick={() => onChange(opt.value)}
            className={`p-3 rounded-xl border text-sm font-medium text-left transition-all ${value===opt.value?'border-forest-500 bg-forest-50 text-forest-700 shadow-sm':'border-leaf bg-white/60 text-sage-600 hover:border-forest-300'}`}>
            <span className="block text-base mb-0.5">{opt.icon}</span>{opt.label}
          </button>
        ))}
      </div>
    </div>
  )
}

function NeuralScan({ imageUrl, onComplete }) {
  const [phase, setPhase] = useState('scanning')
  useEffect(() => {
    const t1 = setTimeout(() => setPhase('analyzing'), 2500)
    const t2 = setTimeout(() => { setPhase('done'); onComplete() }, 4500)
    return () => { clearTimeout(t1); clearTimeout(t2) }
  }, [])
  return (
    <div className="relative rounded-2xl overflow-hidden bg-forest-950 aspect-video max-h-56">
      <img src={imageUrl} alt="" className="w-full h-full object-cover opacity-70"/>
      <div className="absolute inset-0 pointer-events-none" style={{backgroundImage:'linear-gradient(rgba(45,90,39,0.15) 1px,transparent 1px),linear-gradient(90deg,rgba(45,90,39,0.15) 1px,transparent 1px)',backgroundSize:'24px 24px'}}/>
      {phase==='scanning' && (
        <motion.div className="absolute left-0 right-0 h-0.5" style={{background:'linear-gradient(90deg,transparent,#66A862,#B7D4B4,#66A862,transparent)',boxShadow:'0 0 12px 3px rgba(102,168,98,0.7)'}} initial={{top:'0%'}} animate={{top:'100%'}} transition={{duration:2.5,ease:'linear'}}/>
      )}
      {['tl','tr','bl','br'].map(c => (
        <div key={c} className={`absolute w-5 h-5 border-forest-400 ${c==='tl'?'top-2 left-2 border-t-2 border-l-2':c==='tr'?'top-2 right-2 border-t-2 border-r-2':c==='bl'?'bottom-2 left-2 border-b-2 border-l-2':'bottom-2 right-2 border-b-2 border-r-2'}`}/>
      ))}
      <div className="absolute bottom-2 left-0 right-0 flex justify-center">
        <motion.div animate={{opacity:[0.6,1,0.6]}} transition={{repeat:Infinity,duration:1.2}} className="bg-forest-900/80 text-forest-300 text-xs font-mono px-3 py-1 rounded-full border border-forest-700">
          {phase==='scanning'?'[ SCANNING ]':phase==='analyzing'?'[ ANALYZING... ]':'[ COMPLETE ✓ ]'}
        </motion.div>
      </div>
    </div>
  )
}

export default function Pickup({ onSuccess }) {
  const { user, refreshUser } = useAuth()
  const [step,     setStep]     = useState(0)
  const [image,    setImage]    = useState(null)
  const [scanDone, setScanDone] = useState(false)
  const [saving,   setSaving]   = useState(false)
  const [result,   setResult]   = useState(null)

  const [deviceInfo, setDeviceInfo] = useState({ type:'smartphone', brand:'', model:'', year:'' })
  const [physical,   setPhysical]   = useState({ screen_condition:'', body_condition:'', battery_health:'', charging_works:null, all_buttons_work:null })
  const [software,   setSoftware]   = useState({ os_updated:null, data_wiped:null, apps_functional:null, wifi_works:null, camera_works:null })
  const [address,    setAddress]    = useState({ street:'', city:'', state:'', pincode:'', landmark:'', phone:'' })
  const [schedule,   setSchedule]   = useState({ date:'', slot:'' })
  const [ecoPointsUsed, setEcoPointsUsed] = useState(0)
  const [useEcoPoints,  setUseEcoPoints]  = useState(false)
  const [ecoInput,      setEcoInput]      = useState('')

  const fileRef = useRef()
  const deviceTypes = getDeviceTypes()

  const handleFile = useCallback(e => {
    const file = e.target.files?.[0]; if (!file) return
    const reader = new FileReader()
    reader.onload = ev => { setImage(ev.target.result); setScanDone(false) }
    reader.readAsDataURL(file)
  }, [])

  // Min date = tomorrow
  const minDate = new Date(); minDate.setDate(minDate.getDate() + 1)
  const minDateStr = minDate.toISOString().split('T')[0]

  const cert = generateHealthCertificate({ ...physical, ...software })
  const impact = calculateDeviceImpact(deviceInfo.type, cert.conditionMultiplier)

  const canProceed = [
    !!deviceInfo.type,
    !!image && scanDone,
    !!(physical.screen_condition && physical.body_condition && physical.battery_health && physical.charging_works !== null && physical.all_buttons_work !== null && software.os_updated !== null && software.apps_functional !== null && software.wifi_works !== null && software.camera_works !== null),
    !!(address.street && address.city && address.state && address.pincode && address.phone),
    !!(schedule.date && schedule.slot),
    true,
  ][step]

  async function handleSubmit() {
    setSaving(true)
    const pointsToUse = useEcoPoints ? (parseInt(ecoInput) || 0) : 0
    try {
      const data = await api.pickups.create({
        deviceType: deviceInfo.type, brand: deviceInfo.brand, model: deviceInfo.model, year: deviceInfo.year, imageData: image,
        certGrade: cert.grade, certScore: cert.score, certColor: cert.color,
        screenCondition: physical.screen_condition, bodyCondition: physical.body_condition, batteryHealth: physical.battery_health,
        chargingWorks: physical.charging_works, allButtonsWork: physical.all_buttons_work,
        osUpdated: software.os_updated, dataWiped: software.data_wiped, appsFunctional: software.apps_functional,
        wifiWorks: software.wifi_works, cameraWorks: software.camera_works,
        address: address.street, city: address.city, state: address.state, pincode: address.pincode, landmark: address.landmark,
        pickupDate: schedule.date, pickupSlot: schedule.slot, contactPhone: address.phone,
        ecoPointsUsed: pointsToUse,
      })
      await refreshUser()
      setResult(data)
    } catch (err) {
      alert('Error scheduling pickup: ' + err.message)
    } finally {
      setSaving(false)
    }
  }

  if (result) return (
    <div className="max-w-xl mx-auto">
      <motion.div initial={{opacity:0,scale:0.9}} animate={{opacity:1,scale:1}} className="glass-card p-10 text-center space-y-5">
        <motion.div initial={{scale:0}} animate={{scale:1}} transition={{type:'spring',stiffness:260,damping:20}} className="w-20 h-20 bg-forest-100 rounded-full flex items-center justify-center mx-auto">
          <Truck className="text-forest-600" size={36}/>
        </motion.div>
        <div>
          <h2 className="font-display text-2xl font-semibold text-forest-900 mb-2">Pickup Scheduled! 🎉</h2>
          <p className="text-sage-500 text-sm">A Re-Wire agent will arrive at your address on the scheduled date.</p>
        </div>
        <div className="bg-forest-50 border border-forest-200 rounded-2xl p-5 space-y-3 text-left">
          <div className="flex justify-between text-sm"><span className="text-sage-600">Device</span><span className="font-medium text-forest-900">{deviceInfo.brand} {deviceInfo.model || deviceInfo.type}</span></div>
          <div className="flex justify-between text-sm"><span className="text-sage-600">Pickup Date</span><span className="font-medium text-forest-900">{new Date(schedule.date).toLocaleDateString('en-IN',{weekday:'long',day:'numeric',month:'long'})}</span></div>
          <div className="flex justify-between text-sm"><span className="text-sage-600">Time Slot</span><span className="font-medium text-forest-900">{TIME_SLOTS.find(s=>s.id===schedule.slot)?.label}</span></div>
          <div className="flex justify-between text-sm"><span className="text-sage-600">Address</span><span className="font-medium text-forest-900 text-right max-w-[60%]">{address.street}, {address.city}</span></div>
          <div className="border-t border-forest-200 pt-3 flex justify-between items-center">
            <span className="text-sage-600 text-sm">Health Grade</span>
            <div className="w-8 h-8 rounded-xl flex items-center justify-center text-white text-sm font-bold font-display" style={{backgroundColor:cert.color}}>{cert.grade}</div>
          </div>
        </div>
        <div className="bg-moss-50 border border-moss-200 rounded-xl p-4">
          <p className="text-moss-700 text-sm font-medium">🌿 +{result.pointsEarned} Eco Points earned for scheduling!</p>
          <p className="text-moss-600 text-xs mt-0.5">You'll earn another +200 points when pickup is completed.</p>
        </div>
        <button onClick={() => { setStep(0); setResult(null); setImage(null); setScanDone(false); onSuccess?.() }} className="btn-primary w-full">Schedule Another Pickup</button>
      </motion.div>
    </div>
  )

  return (
    <div className="max-w-xl mx-auto">
      <div className="mb-6">
        <h1 className="section-title mb-1">Schedule Pickup</h1>
        <p className="text-sage-500 text-sm">A Re-Wire agent will collect your device for responsible recycling — 24/7, free of charge</p>
      </div>

      {/* Stepper */}
      <div className="flex items-center gap-1 mb-8">
        {STEPS.map((s, i) => (
          <React.Fragment key={s}>
            <div className="flex flex-col items-center gap-1">
              <motion.div animate={{backgroundColor:i<=step?'#2D5A27':'#EDF4EC',color:i<=step?'#ffffff':'#5E8559',scale:i===step?1.1:1}} transition={{duration:0.25}}
                className="w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-semibold border-2" style={{borderColor:i<=step?'#2D5A27':'#B7D4B4'}}>
                {i < step ? <CheckCircle2 size={13}/> : i+1}
              </motion.div>
              <span className={`text-[9px] font-medium hidden sm:block ${i===step?'text-forest-700':'text-sage-400'}`}>{s}</span>
            </div>
            {i < STEPS.length-1 && (
              <div className="flex-1 h-0.5 rounded-full mb-4 overflow-hidden bg-leaf/40">
                <motion.div animate={{scaleX:i<step?1:0}} initial={{scaleX:0}} transition={{duration:0.4}} className="h-full bg-forest-500 origin-left"/>
              </div>
            )}
          </React.Fragment>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {/* STEP 0 - Device */}
        {step===0 && (
          <motion.div key="s0" initial={{opacity:0,x:30}} animate={{opacity:1,x:0}} exit={{opacity:0,x:-30}} className="space-y-4">
            <div className="glass-card p-6 space-y-4">
              <h2 className="font-display text-lg font-semibold text-forest-900">Device Details</h2>
              <div className="space-y-1.5"><label className="text-sm font-medium text-sage-700">Device Type</label>
                <select value={deviceInfo.type} onChange={e=>setDeviceInfo(d=>({...d,type:e.target.value}))} className="input-field">
                  {deviceTypes.map(dt=><option key={dt.value} value={dt.value}>{dt.label}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5"><label className="text-sm font-medium text-sage-700">Brand</label><input type="text" value={deviceInfo.brand} onChange={e=>setDeviceInfo(d=>({...d,brand:e.target.value}))} placeholder="Apple, Samsung…" className="input-field"/></div>
                <div className="space-y-1.5"><label className="text-sm font-medium text-sage-700">Model</label><input type="text" value={deviceInfo.model} onChange={e=>setDeviceInfo(d=>({...d,model:e.target.value}))} placeholder="iPhone 11, Note 9…" className="input-field"/></div>
              </div>
              <div className="space-y-1.5"><label className="text-sm font-medium text-sage-700">Year</label><input type="number" value={deviceInfo.year} onChange={e=>setDeviceInfo(d=>({...d,year:e.target.value}))} placeholder="2020" min="2000" max={new Date().getFullYear()} className="input-field"/></div>
            </div>
            <button onClick={()=>setStep(1)} className="btn-primary w-full flex items-center justify-center gap-2">Continue <ChevronRight size={16}/></button>
          </motion.div>
        )}

        {/* STEP 1 - Upload */}
        {step===1 && (
          <motion.div key="s1" initial={{opacity:0,x:30}} animate={{opacity:1,x:0}} exit={{opacity:0,x:-30}} className="space-y-4">
            <div className="glass-card p-6 space-y-4">
              <h2 className="font-display text-lg font-semibold text-forest-900">Upload Photo</h2>
              {!image ? (
                <div onClick={()=>fileRef.current?.click()} className="border-2 border-dashed border-leaf hover:border-forest-500 rounded-2xl p-8 text-center cursor-pointer hover:bg-forest-50/50 transition-all">
                  <motion.div animate={{y:[0,-5,0]}} transition={{repeat:Infinity,duration:2.5}} className="w-12 h-12 bg-forest-100 rounded-2xl flex items-center justify-center mx-auto mb-3"><Upload className="text-forest-600" size={22}/></motion.div>
                  <p className="text-forest-700 font-medium text-sm">Click to upload device photo</p>
                  <p className="text-sage-400 text-xs mt-1">PNG, JPG — up to 10MB</p>
                  <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleFile}/>
                </div>
              ) : !scanDone ? <NeuralScan imageUrl={image} onComplete={()=>setScanDone(true)}/> : (
                <div className="space-y-2">
                  <div className="relative rounded-2xl overflow-hidden max-h-52"><img src={image} alt="" className="w-full h-full object-cover"/>
                    <div className="absolute top-2 right-2 bg-forest-600/90 text-white text-xs px-2 py-1 rounded-full flex items-center gap-1"><CheckCircle2 size={10}/> Scanned</div>
                  </div>
                  <button onClick={()=>{setImage(null);setScanDone(false)}} className="btn-ghost text-xs flex items-center gap-1"><RotateCcw size={11}/> Change</button>
                </div>
              )}
            </div>
            <div className="flex gap-3">
              <button onClick={()=>setStep(0)} className="btn-secondary flex-1 flex items-center justify-center gap-2"><ChevronLeft size={16}/> Back</button>
              <button onClick={()=>setStep(2)} disabled={!canProceed} className={`flex-1 flex items-center justify-center gap-2 ${canProceed?'btn-primary':'bg-sage-200 text-sage-400 py-3 rounded-xl cursor-not-allowed'}`}>Continue <ChevronRight size={16}/></button>
            </div>
          </motion.div>
        )}

        {/* STEP 2 - Condition */}
        {step===2 && (
          <motion.div key="s2" initial={{opacity:0,x:30}} animate={{opacity:1,x:0}} exit={{opacity:0,x:-30}} className="space-y-4">
            <div className="glass-card p-6 space-y-4">
              <h2 className="font-display text-lg font-semibold text-forest-900">Device Condition</h2>
              <ChoiceGroup label="Screen" value={physical.screen_condition} onChange={v=>setPhysical(p=>({...p,screen_condition:v}))} options={[{value:'perfect',icon:'✨',label:'Perfect'},{value:'minor',icon:'🔍',label:'Minor scratches'},{value:'scratched',icon:'⚠️',label:'Scratched'},{value:'cracked',icon:'🔴',label:'Cracked'}]}/>
              <ChoiceGroup label="Body" value={physical.body_condition} onChange={v=>setPhysical(p=>({...p,body_condition:v}))} options={[{value:'pristine',icon:'💎',label:'Pristine'},{value:'light',icon:'✅',label:'Light wear'},{value:'dented',icon:'⚠️',label:'Dented'},{value:'broken',icon:'🔴',label:'Broken'}]}/>
              <ChoiceGroup label="Battery" value={physical.battery_health} onChange={v=>setPhysical(p=>({...p,battery_health:v}))} options={[{value:'excellent',icon:'🔋',label:'>85%'},{value:'good',icon:'✅',label:'70–85%'},{value:'fair',icon:'⚠️',label:'50–70%'},{value:'poor',icon:'🔴',label:'<50%'}]}/>
              <YesNo label="Charges normally?" value={physical.charging_works} onChange={v=>setPhysical(p=>({...p,charging_works:v}))}/>
              <YesNo label="All buttons working?" value={physical.all_buttons_work} onChange={v=>setPhysical(p=>({...p,all_buttons_work:v}))}/>
              <YesNo label="OS up to date?" value={software.os_updated} onChange={v=>setSoftware(s=>({...s,os_updated:v}))}/>
              <YesNo label="Data wiped?" value={software.data_wiped} onChange={v=>setSoftware(s=>({...s,data_wiped:v}))}/>
              <YesNo label="Apps working?" value={software.apps_functional} onChange={v=>setSoftware(s=>({...s,apps_functional:v}))}/>
              <YesNo label="Wi-Fi working?" value={software.wifi_works} onChange={v=>setSoftware(s=>({...s,wifi_works:v}))}/>
              <YesNo label="Camera working?" value={software.camera_works} onChange={v=>setSoftware(s=>({...s,camera_works:v}))}/>
            </div>
            <div className="flex gap-3">
              <button onClick={()=>setStep(1)} className="btn-secondary flex-1 flex items-center justify-center gap-2"><ChevronLeft size={16}/> Back</button>
              <button onClick={()=>setStep(3)} disabled={!canProceed} className={`flex-1 flex items-center justify-center gap-2 ${canProceed?'btn-primary':'bg-sage-200 text-sage-400 py-3 rounded-xl cursor-not-allowed'}`}>Continue <ChevronRight size={16}/></button>
            </div>
          </motion.div>
        )}

        {/* STEP 3 - Address */}
        {step===3 && (
          <motion.div key="s3" initial={{opacity:0,x:30}} animate={{opacity:1,x:0}} exit={{opacity:0,x:-30}} className="space-y-4">
            <div className="glass-card p-6 space-y-4">
              <h2 className="font-display text-lg font-semibold text-forest-900 flex items-center gap-2"><MapPin size={18} className="text-forest-600"/> Pickup Address</h2>
              <div className="space-y-1.5"><label className="text-sm font-medium text-sage-700">Street Address</label><input type="text" value={address.street} onChange={e=>setAddress(a=>({...a,street:e.target.value}))} placeholder="House/Flat No., Street, Area" className="input-field"/></div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5"><label className="text-sm font-medium text-sage-700">City</label><input type="text" value={address.city} onChange={e=>setAddress(a=>({...a,city:e.target.value}))} placeholder="Bengaluru" className="input-field"/></div>
                <div className="space-y-1.5"><label className="text-sm font-medium text-sage-700">Pincode</label><input type="text" value={address.pincode} onChange={e=>setAddress(a=>({...a,pincode:e.target.value}))} placeholder="560001" maxLength={6} className="input-field"/></div>
              </div>
              <div className="space-y-1.5"><label className="text-sm font-medium text-sage-700">State</label>
                <select value={address.state} onChange={e=>setAddress(a=>({...a,state:e.target.value}))} className="input-field">
                  <option value="">Select state</option>
                  {INDIAN_STATES.map(s=><option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="space-y-1.5"><label className="text-sm font-medium text-sage-700">Landmark (optional)</label><input type="text" value={address.landmark} onChange={e=>setAddress(a=>({...a,landmark:e.target.value}))} placeholder="Near bus stop, opposite park…" className="input-field"/></div>
              <div className="space-y-1.5"><label className="text-sm font-medium text-sage-700 flex items-center gap-1.5"><Phone size={13}/> Contact Phone</label><input type="tel" value={address.phone} onChange={e=>setAddress(a=>({...a,phone:e.target.value}))} placeholder="+91 98765 43210" className="input-field"/></div>
            </div>
            <div className="flex gap-3">
              <button onClick={()=>setStep(2)} className="btn-secondary flex-1 flex items-center justify-center gap-2"><ChevronLeft size={16}/> Back</button>
              <button onClick={()=>setStep(4)} disabled={!canProceed} className={`flex-1 flex items-center justify-center gap-2 ${canProceed?'btn-primary':'bg-sage-200 text-sage-400 py-3 rounded-xl cursor-not-allowed'}`}>Continue <ChevronRight size={16}/></button>
            </div>
          </motion.div>
        )}

        {/* STEP 4 - Schedule */}
        {step===4 && (
          <motion.div key="s4" initial={{opacity:0,x:30}} animate={{opacity:1,x:0}} exit={{opacity:0,x:-30}} className="space-y-4">
            <div className="glass-card p-6 space-y-5">
              <h2 className="font-display text-lg font-semibold text-forest-900 flex items-center gap-2"><Calendar size={18} className="text-forest-600"/> Schedule Pickup</h2>
              <div className="bg-forest-50 border border-forest-200 rounded-xl p-3 flex items-center gap-2">
                <Clock size={14} className="text-forest-600 flex-shrink-0"/>
                <p className="text-xs text-forest-700">Pickup available 24×7. Minimum 1 day advance booking required.</p>
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-sage-700">Select Date</label>
                <input type="date" value={schedule.date} onChange={e=>setSchedule(s=>({...s,date:e.target.value}))} min={minDateStr} className="input-field"/>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-sage-700">Select Time Slot</label>
                <div className="grid grid-cols-2 gap-2">
                  {TIME_SLOTS.map(slot => (
                    <button key={slot.id} onClick={()=>setSchedule(s=>({...s,slot:slot.id}))}
                      className={`p-3 rounded-xl border text-left transition-all ${schedule.slot===slot.id?'border-forest-500 bg-forest-50 shadow-sm':'border-leaf bg-white/60 hover:border-forest-300'}`}>
                      <div className="text-sm mb-0.5">{slot.period}</div>
                      <div className="text-xs text-sage-600">{slot.label}</div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="flex gap-3">
              <button onClick={()=>setStep(3)} className="btn-secondary flex-1 flex items-center justify-center gap-2"><ChevronLeft size={16}/> Back</button>
              <button onClick={()=>setStep(5)} disabled={!canProceed} className={`flex-1 flex items-center justify-center gap-2 ${canProceed?'btn-primary':'bg-sage-200 text-sage-400 py-3 rounded-xl cursor-not-allowed'}`}>Continue <ChevronRight size={16}/></button>
            </div>
          </motion.div>
        )}

        {/* STEP 5 - Confirm */}
        {step===5 && (
          <motion.div key="s5" initial={{opacity:0,x:30}} animate={{opacity:1,x:0}} exit={{opacity:0,x:-30}} className="space-y-4">
            <div className="glass-card p-6 space-y-4">
              <h2 className="font-display text-lg font-semibold text-forest-900">Confirm Pickup</h2>
              {/* Summary */}
              <div className="space-y-2">
                {[
                  ['Device',   `${deviceInfo.brand} ${deviceInfo.model || deviceInfo.type} ${deviceInfo.year}`],
                  ['Health',   `Grade ${cert.grade} — ${cert.label} (${cert.score}/100)`],
                  ['CO₂ Impact',`${impact.co2_saved_kg} kg saved from recycling`],
                  ['Address',  `${address.street}, ${address.city}, ${address.state} — ${address.pincode}`],
                  ['Phone',    address.phone],
                  ['Date',     new Date(schedule.date).toLocaleDateString('en-IN',{weekday:'long',day:'numeric',month:'long',year:'numeric'})],
                  ['Slot',     TIME_SLOTS.find(s=>s.id===schedule.slot)?.label],
                ].map(([k,v]) => (
                  <div key={k} className="flex gap-3 py-2 border-b border-leaf/30 last:border-0">
                    <span className="text-xs font-medium text-sage-500 w-24 flex-shrink-0 pt-0.5">{k}</span>
                    <span className="text-sm text-forest-900">{v}</span>
                  </div>
                ))}
              </div>

              {/* Eco points section */}
              <div className="bg-forest-50 border border-forest-200 rounded-xl p-4 space-y-3">
                <div className="flex items-center gap-2 mb-1">
                  <Leaf size={14} className="text-forest-600"/>
                  <span className="text-sm font-semibold text-forest-800">Eco Points</span>
                  <span className="text-xs text-sage-500 ml-auto">Balance: {user?.ecoPoints ?? 0} pts</span>
                </div>
                <div className="flex items-center gap-3">
                  <input type="checkbox" id="useEco" checked={useEcoPoints} onChange={e=>setUseEcoPoints(e.target.checked)} className="w-4 h-4 accent-forest-600"/>
                  <label htmlFor="useEco" className="text-sm text-forest-800 cursor-pointer">Use Eco Points for this pickup</label>
                </div>
                {useEcoPoints && (
                  <motion.div initial={{opacity:0,height:0}} animate={{opacity:1,height:'auto'}} className="space-y-2">
                    <input type="number" value={ecoInput} onChange={e=>setEcoInput(e.target.value)} placeholder="Enter points to use" min="0" max={user?.ecoPoints??0} className="input-field text-sm"/>
                    {parseInt(ecoInput)>0 && <p className="text-xs text-forest-600">✓ Using {ecoInput} points — thank you for being eco-conscious!</p>}
                    {parseInt(ecoInput)>(user?.ecoPoints??0) && <p className="text-xs text-red-500 flex items-center gap-1"><AlertCircle size={11}/> Insufficient points</p>}
                  </motion.div>
                )}
                <div className="bg-moss-50 border border-moss-200 rounded-lg p-3 text-center">
                  <p className="text-xs text-moss-700 font-medium">🌿 You'll earn <strong>+100 pts</strong> for scheduling this pickup!</p>
                </div>
              </div>
            </div>

            <div className="flex gap-3">
              <button onClick={()=>setStep(4)} className="btn-secondary flex-1 flex items-center justify-center gap-2"><ChevronLeft size={16}/> Back</button>
              <motion.button onClick={handleSubmit} disabled={saving || (useEcoPoints && parseInt(ecoInput)>(user?.ecoPoints??0))} whileHover={{scale:1.01}} whileTap={{scale:0.98}}
                className={`flex-1 flex items-center justify-center gap-2 ${!saving?'btn-primary':'bg-sage-200 text-sage-400 py-3 rounded-xl cursor-not-allowed'}`}>
                {saving?(<><motion.span animate={{rotate:360}} transition={{repeat:Infinity,duration:0.8,ease:'linear'}} className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full block"/>Scheduling…</>):(<><Truck size={15}/>Confirm Pickup</>)}
              </motion.button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
