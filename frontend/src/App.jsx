import React, { useState, useCallback } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Leaf, LayoutDashboard, ShoppingBag, Cpu, LogOut, Menu, X, Plus, CheckCircle2, ChevronDown, Truck, Award } from 'lucide-react'
import { AuthProvider, useAuth } from './context/AuthContext.jsx'
import Auth        from './components/Auth.jsx'
import Dashboard   from './components/Dashboard.jsx'
import Marketplace from './components/Marketplace.jsx'
import Diagnostics from './components/Diagnostics.jsx'
import Pickup      from './components/Pickup.jsx'
import EcoPoints   from './components/EcoPoints.jsx'
import SukoonBot   from './components/SukoonBot.jsx'

function Toast({ message, onDone }) {
  React.useEffect(() => { const t=setTimeout(onDone,3500); return ()=>clearTimeout(t) }, [onDone])
  return (
    <motion.div initial={{opacity:0,y:40,scale:0.95}} animate={{opacity:1,y:0,scale:1}} exit={{opacity:0,y:20,scale:0.95}}
      className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 bg-forest-700 text-white text-sm font-medium px-5 py-3 rounded-2xl shadow-hover flex items-center gap-2.5 whitespace-nowrap">
      <CheckCircle2 size={16} className="text-moss-300"/> {message}
    </motion.div>
  )
}

const pageVariants = {
  initial:{ opacity:0, y:14 },
  animate:{ opacity:1, y:0, transition:{ duration:0.3, ease:'easeOut' } },
  exit:   { opacity:0, y:-8,transition:{ duration:0.2 } },
}

const NAV = [
  { id:'dashboard',   label:'Dashboard',   icon:LayoutDashboard },
  { id:'marketplace', label:'Marketplace', icon:ShoppingBag },
  { id:'diagnostics', label:'Diagnose',    icon:Cpu },
  { id:'pickup',      label:'Pickup',      icon:Truck },
  { id:'ecopoints',   label:'Eco Points',  icon:Award },
]

function AppShell() {
  const { user, logout, loading } = useAuth()
  const [page,        setPage]        = useState('dashboard')
  const [toast,       setToast]       = useState(null)
  const [mobileOpen,  setMobileOpen]  = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)

  const navigate = useCallback(p => { setPage(p); setMobileOpen(false); window.scrollTo({top:0,behavior:'smooth'}) }, [])

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center" style={{background:'#F9FBF9'}}>
      <motion.div animate={{rotate:360}} transition={{repeat:Infinity,duration:1,ease:'linear'}} className="w-8 h-8 border-2 border-forest-200 border-t-forest-600 rounded-full"/>
    </div>
  )
  if (!user) return <Auth/>

  return (
    <div className="min-h-screen" style={{background:'#F9FBF9'}}>
      <div className="fixed inset-0 pointer-events-none bg-leaf-texture opacity-30 z-0"/>

      {/* Nav */}
      <header className="sticky top-0 z-40 bg-mist/80 backdrop-blur-md border-b border-leaf/60">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
          <button onClick={()=>navigate('dashboard')} className="flex items-center gap-2 flex-shrink-0">
            <div className="w-8 h-8 bg-forest-600 rounded-xl flex items-center justify-center shadow-sm"><Leaf size={16} className="text-white"/></div>
            <span className="font-display text-xl font-semibold text-forest-900 hidden sm:block">Re-Wire</span>
          </button>

          <nav className="hidden lg:flex items-center gap-1">
            {NAV.map(({id,label,icon:Icon})=>(
              <button key={id} onClick={()=>navigate(id)} className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium transition-all duration-200 ${page===id?'bg-forest-600 text-white shadow-sm':'text-sage-600 hover:bg-forest-50 hover:text-forest-700'}`}>
                <Icon size={14}/>{label}
                {id==='ecopoints'&&user?.ecoPoints>0&&<span className="bg-amber-500 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full ml-0.5">{user.ecoPoints>999?'999+':user.ecoPoints}</span>}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <motion.button whileHover={{scale:1.02}} whileTap={{scale:0.97}} onClick={()=>navigate('pickup')} className="hidden sm:flex items-center gap-1.5 bg-sky-600 hover:bg-sky-700 text-white text-xs font-medium px-3 py-2 rounded-xl shadow-sm transition-colors">
              <Truck size={13}/> Schedule Pickup
            </motion.button>
            <motion.button whileHover={{scale:1.02}} whileTap={{scale:0.97}} onClick={()=>navigate('diagnostics')} className="hidden sm:flex items-center gap-1.5 bg-forest-600 hover:bg-forest-700 text-white text-xs font-medium px-3 py-2 rounded-xl shadow-sm transition-colors">
              <Plus size={13}/> List Device
            </motion.button>

            <div className="relative">
              <button onClick={()=>setProfileOpen(o=>!o)} className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl hover:bg-forest-50 transition-colors">
                <img src={`https://api.dicebear.com/8.x/thumbs/svg?seed=${user.avatarSeed??user.email}`} alt={user.name} className="w-7 h-7 rounded-lg border border-leaf"/>
                <span className="text-sm font-medium text-forest-800 hidden sm:block max-w-20 truncate">{user.name.split(' ')[0]}</span>
                <ChevronDown size={13} className="text-sage-400 hidden sm:block"/>
              </button>
              <AnimatePresence>
                {profileOpen&&(
                  <motion.div initial={{opacity:0,scale:0.95,y:4}} animate={{opacity:1,scale:1,y:0}} exit={{opacity:0,scale:0.95,y:4}} className="absolute right-0 top-full mt-2 w-56 glass-card p-2 shadow-hover z-50">
                    <div className="px-3 py-2 border-b border-leaf/40 mb-1">
                      <p className="text-sm font-medium text-forest-900 truncate">{user.name}</p>
                      <p className="text-xs text-sage-400 truncate">{user.email}</p>
                      <div className="flex items-center gap-1.5 mt-1">
                        <span className="text-xs text-amber-600 font-medium">🌿 {(user.ecoPoints??0).toLocaleString('en-IN')} Eco Points</span>
                      </div>
                    </div>
                    <button onClick={()=>{navigate('ecopoints');setProfileOpen(false)}} className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-forest-700 hover:bg-forest-50 transition-colors">
                      <Award size={14}/> Eco Points & Rewards
                    </button>
                    <button onClick={()=>{logout();setProfileOpen(false)}} className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-red-600 hover:bg-red-50 transition-colors">
                      <LogOut size={14}/> Sign Out
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <button onClick={()=>setMobileOpen(o=>!o)} className="lg:hidden w-9 h-9 flex items-center justify-center rounded-xl hover:bg-forest-50">
              {mobileOpen?<X size={18}/>:<Menu size={18}/>}
            </button>
          </div>
        </div>

        <AnimatePresence>
          {mobileOpen&&(
            <motion.div initial={{height:0,opacity:0}} animate={{height:'auto',opacity:1}} exit={{height:0,opacity:0}} className="lg:hidden border-t border-leaf/40 bg-mist/95 overflow-hidden">
              <nav className="px-4 py-3 space-y-1">
                {NAV.map(({id,label,icon:Icon})=>(
                  <button key={id} onClick={()=>navigate(id)} className={`flex items-center gap-3 w-full px-4 py-3 rounded-xl text-sm font-medium transition-all ${page===id?'bg-forest-600 text-white':'text-sage-600 hover:bg-forest-50'}`}>
                    <Icon size={17}/>{label}
                    {id==='ecopoints'&&(user?.ecoPoints??0)>0&&<span className="bg-amber-500 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full ml-auto">{user.ecoPoints} pts</span>}
                  </button>
                ))}
              </nav>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {profileOpen&&<div className="fixed inset-0 z-30" onClick={()=>setProfileOpen(false)}/>}

      {/* Pages */}
      <main className="max-w-6xl mx-auto px-4 py-8 relative z-10">
        <AnimatePresence mode="wait">
          {page==='dashboard'   &&<motion.div key="dash" variants={pageVariants} initial="initial" animate="animate" exit="exit"><Dashboard   onNavigate={navigate}/></motion.div>}
          {page==='marketplace' &&<motion.div key="mkt"  variants={pageVariants} initial="initial" animate="animate" exit="exit"><Marketplace  user={user}/></motion.div>}
          {page==='diagnostics' &&<motion.div key="diag" variants={pageVariants} initial="initial" animate="animate" exit="exit"><Diagnostics  onListingCreated={()=>{setToast('🎉 Device listed! +50 Eco Points earned');navigate('marketplace')}}/></motion.div>}
          {page==='pickup'      &&<motion.div key="pick" variants={pageVariants} initial="initial" animate="animate" exit="exit"><Pickup       onSuccess={()=>{setToast('🚚 Pickup scheduled! +100 Eco Points earned');navigate('dashboard')}}/></motion.div>}
          {page==='ecopoints'   &&<motion.div key="eco"  variants={pageVariants} initial="initial" animate="animate" exit="exit"><EcoPoints/></motion.div>}
        </AnimatePresence>
      </main>

      <footer className="border-t border-leaf/40 mt-16 py-8 relative z-10">
        <div className="max-w-6xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2"><div className="w-6 h-6 bg-forest-600 rounded-lg flex items-center justify-center"><Leaf size={12} className="text-white"/></div><span className="font-display text-forest-800 font-semibold">Re-Wire</span><span className="text-sage-400 text-xs">· India's Circular Electronics Platform</span></div>
          <p className="text-xs text-sage-400">Impact data: EPA · UNITAR · IEA · UNEP · MoEFCC India</p>
        </div>
      </footer>

      <SukoonBot/>

      <AnimatePresence>
        {toast&&<Toast message={toast} onDone={()=>setToast(null)}/>}
      </AnimatePresence>
    </div>
  )
}

export default function App() {
  return <AuthProvider><AppShell/></AuthProvider>
}
