import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Leaf, Trophy, Gift, Clock, TrendingUp, Star, Crown, Medal, Award, ChevronRight, CheckCircle2, AlertCircle } from 'lucide-react'
import { api } from '../utils/api.js'
import { useAuth } from '../context/AuthContext.jsx'

const EARNING_GUIDE = [
  { icon:'📱', action:'List a device',             points:50  },
  { icon:'🎉', action:'First ever listing (bonus)', points:500 },
  { icon:'🚚', action:'Schedule a pickup',          points:100 },
  { icon:'♻️', action:'Pickup completed',           points:200 },
  { icon:'🛒', action:'Device sold',                points:75  },
  { icon:'🌿', action:'Per kg CO₂ saved',           points:10  },
]

function LeaderboardRow({ rank, user, isCurrentUser }) {
  const medals = { 1:'🥇', 2:'🥈', 3:'🥉' }
  return (
    <motion.div
      initial={{ opacity:0, x:-10 }}
      animate={{ opacity:1, x:0 }}
      transition={{ delay: rank * 0.05 }}
      className={`flex items-center gap-3 p-3 rounded-xl ${isCurrentUser ? 'bg-forest-50 border border-forest-200' : 'bg-white/40 border border-leaf/30'}`}
    >
      <div className="w-8 text-center flex-shrink-0">
        {medals[rank] ? (
          <span className="text-lg">{medals[rank]}</span>
        ) : (
          <span className="text-sm font-bold text-sage-500">#{rank}</span>
        )}
      </div>
      <img src={`https://api.dicebear.com/8.x/thumbs/svg?seed=${user.id}`} alt="" className="w-8 h-8 rounded-xl border border-leaf flex-shrink-0" />
      <div className="flex-1 min-w-0">
        <p className={`text-sm font-semibold truncate ${isCurrentUser ? 'text-forest-700' : 'text-forest-900'}`}>
          {user.name} {isCurrentUser && <span className="text-xs font-normal text-forest-500">(you)</span>}
        </p>
        <p className="text-xs text-sage-500">{user.total_devices_listed} devices · {user.co2_saved} kg CO₂</p>
      </div>
      <div className="text-right flex-shrink-0">
        <div className="font-display font-semibold text-forest-700">{user.eco_points.toLocaleString('en-IN')}</div>
        <div className="text-[10px] text-sage-400">pts</div>
      </div>
    </motion.div>
  )
}

function RedeemModal({ balance, onClose, onSuccess }) {
  const [usePoints,  setUsePoints]  = useState(false)
  const [pointsInput,setPointsInput]= useState('')
  const [selectedReward, setSelectedReward] = useState(null)
  const [loading,    setLoading]    = useState(false)
  const [result,     setResult]     = useState(null)
  const [error,      setError]      = useState('')

  const REWARDS = [
    { id:'discount_50',  label:'₹50 discount',    points:200, icon:'🎫' },
    { id:'discount_100', label:'₹100 discount',   points:400, icon:'🎟️' },
    { id:'priority',     label:'Priority listing', points:300, icon:'⭐' },
    { id:'eco_badge',    label:'Eco Champion badge',points:100,icon:'🏅' },
  ]

  const pointsNum = parseInt(pointsInput) || 0
  const discountVal = Math.floor(pointsNum * 0.25)

  async function handleRedeem() {
    if (!usePoints) return
    if (pointsNum < 1) { setError('Enter points to redeem'); return }
    if (pointsNum > balance) { setError(`You only have ${balance} points`); return }
    setError(''); setLoading(true)
    try {
      const data = await api.ecoPoints.redeem({ rewardId: selectedReward?.id, pointsToUse: pointsNum })
      setResult(data)
      onSuccess(data.remaining)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="fixed inset-0 bg-forest-950/40 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={onClose}>
      <motion.div initial={{scale:0.95,y:20}} animate={{scale:1,y:0}} exit={{scale:0.95,y:20}} onClick={e=>e.stopPropagation()} className="glass-card p-6 w-full max-w-md space-y-5">
        {result ? (
          <div className="text-center py-4 space-y-3">
            <motion.div initial={{scale:0}} animate={{scale:1}} transition={{type:'spring',stiffness:260,damping:20}} className="w-16 h-16 bg-forest-100 rounded-full flex items-center justify-center mx-auto">
              <CheckCircle2 className="text-forest-600" size={32}/>
            </motion.div>
            <h3 className="font-display text-xl font-semibold text-forest-900">Points Redeemed!</h3>
            <p className="text-sage-600 text-sm">{result.message}</p>
            <div className="bg-forest-50 rounded-xl p-3 border border-forest-200">
              <p className="text-xs text-sage-500">Remaining balance</p>
              <p className="font-display text-2xl font-semibold text-forest-700">{result.remaining.toLocaleString('en-IN')} pts</p>
            </div>
            <button onClick={onClose} className="btn-primary w-full">Done</button>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold text-forest-900">Redeem Eco Points</h3>
              <div className="bg-forest-100 text-forest-700 text-sm font-semibold px-3 py-1 rounded-lg">{balance.toLocaleString('en-IN')} pts</div>
            </div>

            <div className="bg-forest-50 rounded-xl p-3 border border-forest-200">
              <p className="text-xs text-sage-500 mb-1">Conversion rate</p>
              <p className="text-sm font-medium text-forest-700">💡 100 Eco Points = ₹25 discount</p>
            </div>

            <div>
              <p className="text-sm font-medium text-sage-700 mb-2">Select a reward (optional)</p>
              <div className="grid grid-cols-2 gap-2">
                {REWARDS.map(r => (
                  <button key={r.id} onClick={() => { setSelectedReward(r); setPointsInput(String(r.points)); setUsePoints(true) }}
                    className={`p-3 rounded-xl border text-left transition-all ${selectedReward?.id===r.id?'border-forest-500 bg-forest-50':'border-leaf bg-white/60 hover:border-forest-300'} ${balance < r.points ? 'opacity-40 cursor-not-allowed' : ''}`}
                    disabled={balance < r.points}>
                    <div className="text-xl mb-1">{r.icon}</div>
                    <div className="text-xs font-semibold text-forest-900">{r.label}</div>
                    <div className="text-[10px] text-sage-500">{r.points} pts required</div>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <input type="checkbox" checked={usePoints} onChange={e=>setUsePoints(e.target.checked)} id="useEcoPoints" className="w-4 h-4 accent-forest-600 rounded" />
                <label htmlFor="useEcoPoints" className="text-sm font-medium text-forest-800 cursor-pointer">Use Eco Points</label>
              </div>
              {usePoints && (
                <motion.div initial={{opacity:0,height:0}} animate={{opacity:1,height:'auto'}} className="space-y-2">
                  <input type="number" value={pointsInput} onChange={e=>setPointsInput(e.target.value)} placeholder="Enter points to use" min="1" max={balance} className="input-field text-sm" />
                  {pointsNum > 0 && (
                    <div className="bg-moss-50 border border-moss-200 rounded-xl p-3 text-center">
                      <p className="text-sm font-semibold text-moss-700">{pointsNum} points = ₹{discountVal} discount</p>
                    </div>
                  )}
                </motion.div>
              )}
            </div>

            {error && <p className="text-xs text-red-500 flex items-center gap-1"><AlertCircle size={12}/> {error}</p>}

            <div className="flex gap-3">
              <button onClick={onClose} className="btn-secondary flex-1">Cancel</button>
              <button onClick={handleRedeem} disabled={!usePoints || pointsNum < 1 || loading}
                className={`flex-1 flex items-center justify-center gap-2 ${usePoints && pointsNum>0 && !loading?'btn-primary':'bg-sage-200 text-sage-400 py-3 rounded-xl cursor-not-allowed'}`}>
                {loading ? <motion.span animate={{rotate:360}} transition={{repeat:Infinity,duration:0.8,ease:'linear'}} className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full block"/> : <Gift size={15}/>}
                Redeem
              </button>
            </div>
          </>
        )}
      </motion.div>
    </motion.div>
  )
}

export default function EcoPoints() {
  const { user, refreshUser } = useAuth()
  const [tab,         setTab]         = useState('overview')
  const [summary,     setSummary]     = useState(null)
  const [leaderboard, setLeaderboard] = useState(null)
  const [loading,     setLoading]     = useState(true)
  const [showRedeem,  setShowRedeem]  = useState(false)

  useEffect(() => {
    Promise.all([api.ecoPoints.summary(), api.ecoPoints.leaderboard()])
      .then(([s, l]) => { setSummary(s); setLeaderboard(l) })
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  function handleRedeemSuccess(newBalance) {
    setSummary(prev => prev ? { ...prev, balance: newBalance } : prev)
    refreshUser()
  }

  const myRank = leaderboard?.leaders?.findIndex(l => l.id === user?.id)

  if (loading) return (
    <div className="flex items-center justify-center py-20">
      <motion.div animate={{rotate:360}} transition={{repeat:Infinity,duration:1,ease:'linear'}} className="w-8 h-8 border-2 border-forest-200 border-t-forest-600 rounded-full"/>
    </div>
  )

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <div>
        <h1 className="section-title mb-1">Eco Points</h1>
        <p className="text-sage-500 text-sm">Earn points for every sustainable action — redeem for rewards</p>
      </div>

      {/* Balance hero */}
      <motion.div initial={{opacity:0,y:-10}} animate={{opacity:1,y:0}}
        className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-forest-600 to-forest-800 p-7 text-white">
        <div className="absolute top-0 right-0 w-48 h-48 bg-white/5 organic-blob -translate-y-12 translate-x-12 pointer-events-none"/>
        <div className="absolute bottom-0 left-6 w-32 h-32 bg-white/5 organic-blob translate-y-10 pointer-events-none"/>
        <div className="relative">
          <div className="flex items-center gap-2 mb-2">
            <Leaf size={14} className="text-forest-300"/>
            <span className="text-forest-300 text-xs font-medium">Your Eco Points Balance</span>
          </div>
          <div className="font-display text-5xl font-semibold mb-1">
            {(summary?.balance ?? user?.ecoPoints ?? 0).toLocaleString('en-IN')}
          </div>
          <p className="text-forest-200 text-sm mb-4">
            ≈ ₹{Math.floor((summary?.balance ?? 0) * 0.25)} discount value
          </p>
          {summary?.expiringSoon > 0 && (
            <div className="bg-amber-500/20 border border-amber-400/30 rounded-xl px-4 py-2.5 mb-4 flex items-center gap-2">
              <Clock size={14} className="text-amber-300"/>
              <p className="text-amber-200 text-xs">{summary.expiringSoon} points expiring in the next 30 days</p>
            </div>
          )}
          <button onClick={() => setShowRedeem(true)} className="bg-white text-forest-700 font-semibold text-sm px-5 py-2.5 rounded-xl hover:bg-forest-50 transition-colors flex items-center gap-2">
            <Gift size={15}/> Redeem Points
          </button>
        </div>
      </motion.div>

      {/* Tabs */}
      <div className="flex bg-dew rounded-xl p-1 w-fit">
        {[['overview','Overview'],['history','History'],['leaderboard','Leaderboard']].map(([v,l]) => (
          <button key={v} onClick={() => setTab(v)} className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${tab===v?'bg-forest-600 text-white shadow-sm':'text-sage-600 hover:text-forest-600'}`}>{l}</button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {/* OVERVIEW */}
        {tab === 'overview' && (
          <motion.div key="ov" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="space-y-5">
            <div className="glass-card p-6 space-y-4">
              <h3 className="font-display text-lg font-semibold text-forest-900 flex items-center gap-2"><TrendingUp size={18} className="text-forest-600"/> How to Earn Points</h3>
              <div className="space-y-2">
                {EARNING_GUIDE.map(item => (
                  <div key={item.action} className="flex items-center justify-between py-2.5 border-b border-leaf/30 last:border-0">
                    <div className="flex items-center gap-3">
                      <span className="text-xl">{item.icon}</span>
                      <span className="text-sm text-forest-800">{item.action}</span>
                    </div>
                    <div className="bg-forest-100 text-forest-700 text-xs font-semibold px-2.5 py-1 rounded-lg">+{item.points} pts</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="glass-card p-6 space-y-4">
              <h3 className="font-display text-lg font-semibold text-forest-900 flex items-center gap-2"><Gift size={18} className="text-forest-600"/> Rewards Available</h3>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { icon:'🎫', label:'₹50 discount',    pts:200, available: (summary?.balance??0) >= 200 },
                  { icon:'🎟️', label:'₹100 discount',   pts:400, available: (summary?.balance??0) >= 400 },
                  { icon:'⭐', label:'Priority listing', pts:300, available: (summary?.balance??0) >= 300 },
                  { icon:'🏅', label:'Eco Champion badge',pts:100,available: (summary?.balance??0) >= 100 },
                ].map(r => (
                  <div key={r.label} className={`p-4 rounded-xl border ${r.available?'border-forest-300 bg-forest-50':'border-leaf/40 bg-white/30 opacity-60'}`}>
                    <div className="text-2xl mb-2">{r.icon}</div>
                    <div className="text-sm font-semibold text-forest-900">{r.label}</div>
                    <div className="text-xs text-sage-500 mt-0.5">{r.pts} pts</div>
                    {r.available && <div className="text-[10px] text-forest-600 font-medium mt-1">✓ You can redeem!</div>}
                  </div>
                ))}
              </div>
              <p className="text-xs text-sage-400">💡 Points expire 6 months after earning. 100 pts = ₹25 discount.</p>
            </div>
          </motion.div>
        )}

        {/* HISTORY */}
        {tab === 'history' && (
          <motion.div key="hist" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="space-y-3">
            {summary?.log?.length > 0 ? (
              <>
                <p className="text-xs text-sage-500 font-medium uppercase tracking-wider">Recent activity</p>
                {summary.log.map((entry, i) => (
                  <motion.div key={entry.id} initial={{opacity:0,x:-10}} animate={{opacity:1,x:0}} transition={{delay:i*0.05}}
                    className="glass-card-dew p-4 flex items-center justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-forest-900 truncate">{entry.description}</p>
                      <p className="text-xs text-sage-400 mt-0.5">
                        {new Date(entry.created_at).toLocaleDateString('en-IN', {day:'numeric',month:'short',year:'numeric'})}
                        {' · '}Expires {new Date(entry.expires_at).toLocaleDateString('en-IN', {day:'numeric',month:'short'})}
                      </p>
                    </div>
                    <div className="bg-forest-100 text-forest-700 text-sm font-semibold px-3 py-1 rounded-lg flex-shrink-0">+{entry.points}</div>
                  </motion.div>
                ))}
              </>
            ) : (
              <div className="glass-card p-10 text-center">
                <div className="text-4xl mb-3">🌱</div>
                <p className="font-medium text-forest-900">No points earned yet</p>
                <p className="text-sage-500 text-sm mt-1">List your first device to start earning!</p>
              </div>
            )}
            {summary?.redemptions?.length > 0 && (
              <>
                <p className="text-xs text-sage-500 font-medium uppercase tracking-wider mt-4">Redemptions</p>
                {summary.redemptions.map((r, i) => (
                  <motion.div key={r.id} initial={{opacity:0,x:-10}} animate={{opacity:1,x:0}} transition={{delay:i*0.05}}
                    className="glass-card-dew p-4 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-medium text-forest-900">{r.reward_label}</p>
                      <p className="text-xs text-sage-400">{new Date(r.redeemed_at).toLocaleDateString('en-IN', {day:'numeric',month:'short',year:'numeric'})}</p>
                    </div>
                    <div className="bg-red-50 text-red-600 text-sm font-semibold px-3 py-1 rounded-lg">−{r.points_used}</div>
                  </motion.div>
                ))}
              </>
            )}
          </motion.div>
        )}

        {/* LEADERBOARD */}
        {tab === 'leaderboard' && (
          <motion.div key="lb" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="space-y-4">
            <div className="glass-card p-5 space-y-1">
              <div className="flex items-center gap-2 mb-3">
                <Trophy className="text-amber-500" size={20}/>
                <h3 className="font-display text-lg font-semibold text-forest-900">Eco Champions</h3>
                <span className="text-xs text-sage-400 ml-auto">{leaderboard?.totalUsers ?? 0} members</span>
              </div>
              {leaderboard?.leaders?.length > 0 ? (
                <div className="space-y-2">
                  {leaderboard.leaders.map((u, i) => (
                    <LeaderboardRow key={u.id} rank={i+1} user={u} isCurrentUser={u.id === user?.id}/>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <Trophy className="mx-auto text-sage-300 mb-3" size={36}/>
                  <p className="text-sage-500">Be the first on the leaderboard!</p>
                </div>
              )}
            </div>
            {myRank === -1 && (
              <div className="glass-card-dew p-4 text-center">
                <p className="text-sm text-sage-600">You're not on the leaderboard yet — list a device to earn your first points!</p>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showRedeem && (
          <RedeemModal
            balance={summary?.balance ?? user?.ecoPoints ?? 0}
            onClose={() => setShowRedeem(false)}
            onSuccess={handleRedeemSuccess}
          />
        )}
      </AnimatePresence>
    </div>
  )
}
