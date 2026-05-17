import React, { useState, useEffect, useMemo } from 'react'
import { motion } from 'framer-motion'
import { Leaf, Droplets, Zap, Award, Package, ShoppingBag, Cpu, Recycle, Globe, TrendingUp, Calendar, Star, ArrowRight, Gem, Truck, Clock, CheckCircle2 } from 'lucide-react'
import { api } from '../utils/api.js'
import { useAuth } from '../context/AuthContext.jsx'
import { formatImpactNumber, formatINR } from '../utils/ImpactUtility.js'

function AnimatedNumber({ target, decimals=0 }) {
  const [val, setVal] = useState(0)
  useEffect(() => {
    if (!target) return
    let cur=0; const steps=60, inc=target/steps
    const t=setInterval(()=>{ cur+=inc; if(cur>=target){setVal(target);clearInterval(t)}else setVal(cur) },18)
    return ()=>clearInterval(t)
  }, [target])
  return <>{decimals>0?val.toFixed(decimals):Math.round(val).toLocaleString('en-IN')}</>
}

function ImpactCard({ icon:Icon, label, value, unit, sub, color, delay=0, highlight=false }) {
  return (
    <motion.div initial={{opacity:0,y:16}} animate={{opacity:1,y:0}} transition={{delay}} className={`glass-card p-5 relative overflow-hidden group hover:shadow-hover transition-all duration-300 ${highlight?'ring-2 ring-forest-300':''}`}>
      <div className="absolute top-0 right-0 w-20 h-20 rounded-full opacity-10 -translate-y-4 translate-x-4 group-hover:opacity-20 transition-opacity" style={{backgroundColor:color}}/>
      <div className="relative">
        <div className="w-10 h-10 rounded-2xl flex items-center justify-center mb-3" style={{backgroundColor:color+'22'}}><Icon size={18} style={{color}}/></div>
        <div className="font-display text-2xl font-semibold text-forest-900 flex items-baseline gap-1 flex-wrap">
          <AnimatedNumber target={value} decimals={value>0&&value<10?1:0}/><span className="text-sm font-sans font-normal text-sage-400">{unit}</span>
        </div>
        <div className="text-sm font-medium text-forest-700 mt-0.5">{label}</div>
        <div className="text-xs text-sage-400 mt-0.5">{sub}</div>
      </div>
    </motion.div>
  )
}

function MilestoneBar({ label, current, target, unit, color }) {
  const pct=Math.min(100,(current/target)*100), done=pct>=100
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <span className="text-xs text-sage-600 flex items-center gap-1.5">{done&&<span className="text-forest-600">✓</span>}{label}</span>
        <span className="text-xs font-medium text-forest-800">{formatImpactNumber(current)} / {formatImpactNumber(target)} {unit}</span>
      </div>
      <div className="h-2 bg-leaf/40 rounded-full overflow-hidden">
        <motion.div initial={{width:0}} animate={{width:`${pct}%`}} transition={{duration:1.2,delay:0.3,ease:'easeOut'}} className="h-full rounded-full" style={{backgroundColor:done?'#2D5A27':color}}/>
      </div>
    </div>
  )
}

const PICKUP_STATUS_CONFIG = {
  scheduled:  { label:'Scheduled',  color:'bg-sky-50 text-sky-600 border-sky-200',    icon:'🚚' },
  in_transit: { label:'In Transit', color:'bg-amber-50 text-amber-600 border-amber-200', icon:'🚛' },
  completed:  { label:'Completed',  color:'bg-forest-50 text-forest-600 border-forest-200', icon:'✅' },
  cancelled:  { label:'Cancelled',  color:'bg-red-50 text-red-500 border-red-200',     icon:'❌' },
}

export default function Dashboard({ onNavigate }) {
  const { user, refreshUser } = useAuth()
  const [myListings,    setMyListings]    = useState([])
  const [myPickups,     setMyPickups]     = useState([])
  const [platformStats, setPlatformStats] = useState(null)
  const [ecoSummary,    setEcoSummary]    = useState(null)
  const [loading,       setLoading]       = useState(true)

  useEffect(() => {
    Promise.all([
      api.listings.getMine(),
      api.pickups.getMine(),
      api.listings.platformStats(),
      api.ecoPoints.summary(),
    ]).then(([ld, pd, sd, ed]) => {
      setMyListings(ld.listings)
      setMyPickups(pd.pickups)
      setPlatformStats(sd.stats)
      setEcoSummary(ed)
    }).catch(console.error).finally(()=>setLoading(false))
  }, [])

  const impact = user?.impact ?? {}
  const co2=impact.co2_saved_kg??0, water=impact.water_saved_l??0
  const energy=impact.energy_saved_kwh??0, devices=impact.devices_listed??0
  const gold=impact.gold_recovered_mg??0
  const ecoPoints = ecoSummary?.balance ?? user?.ecoPoints ?? 0

  const treesDays  = parseFloat(((co2/21)*365).toFixed(1))
  const carKm      = parseFloat((co2/0.21).toFixed(1))
  const matkasFilled = Math.round(water/20)
  const joinDate   = user?.joinedAt ? new Date(user.joinedAt).toLocaleDateString('en-IN',{day:'numeric',month:'long',year:'numeric'}) : ''

  const milestones = [
    {label:'First device listed',         current:devices, target:1,     unit:'device', color:'#2D5A27'},
    {label:'5 kg CO₂ saved',             current:co2,     target:5,     unit:'kg',     color:'#3F8B3A'},
    {label:'50,000 L water preserved',   current:water,   target:50000, unit:'L',      color:'#2563EB'},
    {label:'5 devices listed',           current:devices, target:5,     unit:'devices',color:'#7C3AED'},
    {label:'500 Eco Points earned',      current:ecoPoints,target:500,  unit:'pts',    color:'#D97706'},
  ]

  const upcomingPickups = myPickups.filter(p=>p.status==='scheduled').slice(0,2)

  return (
    <div className="space-y-8">
      {/* Welcome hero */}
      <motion.div initial={{opacity:0,y:-10}} animate={{opacity:1,y:0}} className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-forest-600 to-forest-800 p-7 text-white">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 organic-blob -translate-y-20 translate-x-20 pointer-events-none"/>
        <div className="absolute bottom-0 left-8 w-40 h-40 bg-white/5 organic-blob translate-y-16 pointer-events-none"/>
        <div className="relative">
          <div className="flex items-center gap-2 mb-1"><Calendar size={13} className="text-forest-300"/><span className="text-forest-300 text-xs">Member since {joinDate}</span></div>
          <h1 className="font-display text-3xl font-semibold leading-tight mb-1">Hello, {user?.name?.split(' ')[0]} 👋</h1>
          <p className="text-forest-200 text-sm max-w-lg">
            {devices===0?"You haven't listed any devices yet — run your first Neural Diagnostic or schedule a pickup to start making an impact."
              :`You've listed ${devices} device${devices>1?'s':''} and saved ${co2.toFixed(2)} kg CO₂. You have ${ecoPoints.toLocaleString('en-IN')} Eco Points.`}
          </p>
          {devices>0&&(
            <div className="flex flex-wrap gap-3 mt-5">
              <div className="bg-white/15 rounded-2xl px-4 py-2.5 border border-white/20"><div className="text-[10px] text-forest-300 uppercase tracking-wider mb-0.5">Tree-days equivalent</div><div className="font-display font-semibold text-lg">{treesDays} days</div></div>
              <div className="bg-white/15 rounded-2xl px-4 py-2.5 border border-white/20"><div className="text-[10px] text-forest-300 uppercase tracking-wider mb-0.5">Car km avoided</div><div className="font-display font-semibold text-lg">{carKm} km</div></div>
              <div className="bg-white/15 rounded-2xl px-4 py-2.5 border border-white/20"><div className="text-[10px] text-forest-300 uppercase tracking-wider mb-0.5">Eco Points</div><div className="font-display font-semibold text-lg">{ecoPoints.toLocaleString('en-IN')} pts</div></div>
            </div>
          )}
        </div>
      </motion.div>

      {/* Your Impact */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="font-display text-xl font-semibold text-forest-900">Your Impact</h2>
            <p className="text-sage-500 text-xs mt-0.5">{devices===0?'List your first device to see your personal impact stats':`Based on ${devices} device${devices>1?'s':''} — specific to your account`}</p>
          </div>
          {devices>0&&<span className="badge-green text-xs flex items-center gap-1"><Star size={10}/> {devices} listing{devices>1?'s':''}</span>}
        </div>
        {devices===0?(
          <motion.div initial={{opacity:0}} animate={{opacity:1}} className="glass-card p-10 text-center">
            <div className="text-5xl mb-3">🌱</div>
            <p className="font-display text-lg font-semibold text-forest-900 mb-1">Your impact story starts here</p>
            <p className="text-sage-500 text-sm mb-5">List a device or schedule a pickup to see your personalized CO₂, water, and energy savings.</p>
            <div className="flex gap-3 justify-center flex-wrap">
              <button onClick={()=>onNavigate('diagnostics')} className="btn-primary inline-flex items-center gap-2"><Cpu size={15}/> Run Diagnostic</button>
              <button onClick={()=>onNavigate('pickup')} className="btn-secondary inline-flex items-center gap-2"><Truck size={15}/> Schedule Pickup</button>
            </div>
          </motion.div>
        ):(
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <ImpactCard icon={Leaf}     label="CO₂ Saved"      value={co2}    unit="kg"  sub="EPA 1.6 kg/kg"        color="#2D5A27" delay={0}    highlight/>
            <ImpactCard icon={Droplets} label="Water Preserved" value={water}  unit="L"   sub="UNITAR mfg. data"     color="#2563EB" delay={0.07}/>
            <ImpactCard icon={Zap}      label="Energy Embodied" value={energy} unit="kWh" sub="IEA lifecycle"         color="#D97706" delay={0.14}/>
            <ImpactCard icon={Gem}      label="Gold Recovered"  value={gold}   unit="mg"  sub="UNEP critical metals"  color="#7C3AED" delay={0.21}/>
          </div>
        )}
      </div>

      {/* Eco Points card */}
      <div className="glass-card p-6 flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-amber-100 rounded-2xl flex items-center justify-center flex-shrink-0"><span className="text-2xl">🌿</span></div>
          <div>
            <h3 className="font-display text-lg font-semibold text-forest-900">Eco Points</h3>
            <p className="text-sage-500 text-sm">{ecoPoints.toLocaleString('en-IN')} points · ≈ ₹{Math.floor(ecoPoints*0.25)} discount value</p>
            {ecoSummary?.expiringSoon>0&&<p className="text-amber-600 text-xs mt-0.5">⚠️ {ecoSummary.expiringSoon} pts expiring in 30 days</p>}
          </div>
        </div>
        <button onClick={()=>onNavigate('ecopoints')} className="btn-primary flex items-center gap-2 text-sm"><Award size={15}/> View & Redeem <ArrowRight size={13}/></button>
      </div>

      {/* Upcoming pickups */}
      {upcomingPickups.length>0&&(
        <div>
          <h2 className="font-display text-xl font-semibold text-forest-900 mb-4 flex items-center gap-2"><Truck size={18} className="text-forest-600"/> Upcoming Pickups</h2>
          <div className="space-y-3">
            {upcomingPickups.map(p=>{
              const cfg=PICKUP_STATUS_CONFIG[p.status]??PICKUP_STATUS_CONFIG.scheduled
              return (
                <motion.div key={p.id} initial={{opacity:0,x:-10}} animate={{opacity:1,x:0}} className="glass-card-dew p-4 flex items-center gap-4">
                  <div className="w-10 h-10 bg-forest-100 rounded-xl flex items-center justify-center text-xl flex-shrink-0">{cfg.icon}</div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-forest-900 text-sm">{p.brand} {p.model||p.device_type}</p>
                    <p className="text-sage-500 text-xs">{new Date(p.pickup_date).toLocaleDateString('en-IN',{weekday:'short',day:'numeric',month:'short'})} · {p.city}</p>
                  </div>
                  <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium border ${cfg.color}`}>{cfg.label}</span>
                </motion.div>
              )
            })}
          </div>
        </div>
      )}

      {/* Personal milestones */}
      {devices>0&&(
        <div className="glass-card p-6 space-y-4">
          <div className="flex items-center gap-2"><TrendingUp size={18} className="text-forest-600"/>
            <div><h3 className="font-display text-lg font-semibold text-forest-900">Your Milestones</h3><p className="text-sage-500 text-xs">Personal progress</p></div>
          </div>
          <div className="space-y-3 pt-1">{milestones.map(m=><MilestoneBar key={m.label} {...m}/>)}</div>
        </div>
      )}

      {/* Quick actions */}
      <div>
        <h2 className="font-display text-xl font-semibold text-forest-900 mb-4">What would you like to do?</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            {icon:Cpu,      title:'Run Diagnostic',   desc:'Get Health Certificate',      nav:'diagnostics', accent:'bg-forest-600'},
            {icon:Truck,    title:'Schedule Pickup',  desc:'Free 24/7 recycling pickup',  nav:'pickup',      accent:'bg-sky-600'},
            {icon:ShoppingBag,title:'Marketplace',    desc:'Buy certified devices',        nav:'marketplace', accent:'bg-bark-500'},
            {icon:Award,    title:'Eco Points',       desc:'Earn & redeem rewards',        nav:'ecopoints',   accent:'bg-amber-500'},
          ].map(a=>(
            <motion.button key={a.nav} whileHover={{y:-3,scale:1.01}} whileTap={{scale:0.98}} onClick={()=>onNavigate(a.nav)} className="glass-card p-4 text-left group hover:shadow-hover transition-all duration-200">
              <div className={`w-9 h-9 rounded-2xl flex items-center justify-center mb-3 ${a.accent}`}><a.icon size={16} className="text-white"/></div>
              <h4 className="font-semibold text-forest-900 text-sm">{a.title}</h4>
              <p className="text-sage-500 text-xs mt-0.5">{a.desc}</p>
            </motion.button>
          ))}
        </div>
      </div>

      {/* My listings */}
      {myListings.length>0&&(
        <div>
          <h2 className="font-display text-xl font-semibold text-forest-900 mb-4">My Active Listings</h2>
          <div className="space-y-3">
            {myListings.slice(0,4).map(l=>(
              <motion.div key={l.id} initial={{opacity:0,x:-10}} animate={{opacity:1,x:0}} className="flex items-center gap-3 p-3 bg-white/50 border border-leaf/40 rounded-xl">
                {l.image_data?<img src={l.image_data} alt="" className="w-12 h-12 rounded-xl object-cover flex-shrink-0"/>:<div className="w-12 h-12 rounded-xl bg-forest-100 flex items-center justify-center flex-shrink-0 text-xl">📦</div>}
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-forest-900 text-sm truncate">{l.brand} {l.model||l.device_type}</p>
                  <p className="text-sage-500 text-xs">{new Date(l.listed_at).toLocaleDateString('en-IN',{day:'numeric',month:'short'})} · {l.co2_saved_kg?.toFixed(2)} kg CO₂</p>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <div className="w-8 h-8 rounded-xl flex items-center justify-center text-white text-xs font-bold font-display" style={{backgroundColor:l.cert_color??'#2D5A27'}}>{l.cert_grade}</div>
                  <div className="text-right"><div className="font-semibold text-forest-900 text-sm">{formatINR(l.asking_price)}</div><div className={`text-[10px] font-medium ${l.status==='available'?'text-moss-600':'text-bark-500'}`}>{l.status==='available'?'Live':'Sold'}</div></div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {/* Community impact */}
      {platformStats&&(
        <div className="glass-card p-6 space-y-5">
          <div className="flex items-center gap-3"><Globe className="text-forest-600" size={20}/><div><h3 className="font-display text-lg font-semibold text-forest-900">Re-Wire Community</h3><p className="text-sage-500 text-xs">Aggregate impact across all users</p></div></div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[{icon:Package,label:'Devices Listed',value:platformStats.total_listings,color:'#7C3AED'},{icon:Leaf,label:'kg CO₂',value:Math.round(platformStats.total_co2??0),color:'#2D5A27'},{icon:Droplets,label:'Litres Water',value:Math.round(platformStats.total_water??0),color:'#2563EB'},{icon:Zap,label:'kWh Energy',value:Math.round(platformStats.total_energy??0),color:'#D97706'}].map(({icon:Icon,label,value,color})=>(
              <div key={label} className="text-center"><div className="w-8 h-8 rounded-xl mx-auto mb-2 flex items-center justify-center" style={{backgroundColor:color+'20'}}><Icon size={14} style={{color}}/></div><div className="font-display font-semibold text-forest-900 text-lg">{formatImpactNumber(value)}</div><div className="text-xs text-sage-500">{label}</div></div>
            ))}
          </div>
          <p className="text-[10px] text-sage-400 text-center border-t border-leaf/40 pt-3">Sources: EPA · UNITAR · IEA · UNEP · MoEFCC India</p>
        </div>
      )}
    </div>
  )
}
