import React, { useState, useEffect, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Search, SlidersHorizontal, Package, Leaf, Droplets, Shield, MapPin, Star, Phone, Navigation, Clock, RefreshCw, X, ExternalLink, AlertCircle, ChevronDown } from 'lucide-react'
import { api } from '../utils/api.js'
import { formatINR, formatImpactNumber } from '../utils/ImpactUtility.js'

const DEVICE_EMOJI = { smartphone: '📱', tablet: '📲', laptop: '💻', desktop: '🖥️', monitor: '🖥️', printer: '🖨️', smartwatch: '⌚', headphones: '🎧', router: '📡', camera: '📷', tv: '📺', gaming_console: '🎮', keyboard: '⌨️', mouse: '🖱️' }

function ListingCard({ listing, onContact }) {
  const daysAgo = Math.floor((Date.now() - new Date(listing.listed_at).getTime()) / 86400000)
  const timeLabel = daysAgo === 0 ? 'Today' : daysAgo === 1 ? 'Yesterday' : `${daysAgo}d ago`
  return (
    <motion.div layout initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }} whileHover={{ y: -4 }} className="glass-card overflow-hidden group cursor-pointer">
      <div className="relative h-44 overflow-hidden bg-gradient-to-br from-forest-50 to-sage-100">
        {listing.image_data ? (
          <img src={listing.image_data} alt="" className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-5xl">{DEVICE_EMOJI[listing.device_type] ?? '📦'}</div>
        )}
        <div className="absolute top-3 right-3 w-9 h-9 rounded-xl flex items-center justify-center text-white font-display font-bold text-sm shadow-lg" style={{ backgroundColor: listing.cert_color ?? '#2D5A27' }}>{listing.cert_grade}</div>
        <div className="absolute top-3 left-3 bg-white/80 backdrop-blur-sm text-sage-600 text-[10px] font-medium px-2 py-1 rounded-lg">{timeLabel}</div>
      </div>
      <div className="p-4 space-y-3">
        <div>
          <h3 className="font-semibold text-forest-900 text-sm">{listing.brand} {listing.model} {listing.year && `(${listing.year})`}</h3>
          <p className="text-sage-500 text-xs mt-0.5">{listing.cert_label} · {listing.seller_name}</p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <span className="badge-green text-[10px] flex items-center gap-1"><Leaf size={9} /> {listing.co2_saved_kg?.toFixed(2)} kg CO₂</span>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-medium bg-sky-50 text-sky-600 border border-sky-200"><Droplets size={9} /> {formatImpactNumber(listing.water_saved_l ?? 0)} L</span>
        </div>
        <div className="flex items-center justify-between pt-1">
          <div>
            <span className="font-display text-xl font-semibold text-forest-900">{formatINR(listing.asking_price)}</span>
            <span className="text-xs text-sage-400 ml-1">({formatINR(listing.price_low)}–{formatINR(listing.price_high)})</span>
          </div>
          <motion.button whileTap={{ scale: 0.95 }} onClick={() => onContact(listing)} className="bg-forest-600 hover:bg-forest-700 text-white text-xs font-medium px-3 py-2 rounded-lg shadow-sm transition-colors">Contact</motion.button>
        </div>
      </div>
    </motion.div>
  )
}

function ContactModal({ listing, onClose }) {
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-forest-950/40 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-4" onClick={onClose}>
      <motion.div initial={{ scale: 0.95, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 20 }} onClick={e => e.stopPropagation()} className="glass-card p-6 w-full max-w-sm space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-lg font-semibold text-forest-900">Contact Seller</h3>
          <button onClick={onClose} className="text-sage-400 hover:text-forest-600"><X size={18} /></button>
        </div>
        <div className="bg-dew rounded-xl p-4">
          <div className="flex items-center gap-2">
            <span className="text-2xl">{DEVICE_EMOJI[listing.device_type] ?? '📦'}</span>
            <div>
              <p className="font-medium text-forest-900 text-sm">{listing.brand} {listing.model}</p>
              <p className="text-sage-500 text-xs">Seller: {listing.seller_name}</p>
            </div>
          </div>
          <div className="flex items-center justify-between border-t border-leaf/40 pt-2 mt-2">
            <div className="flex items-center gap-1.5"><Shield size={13} className="text-forest-600" /><span className="text-xs text-forest-700 font-medium">Grade {listing.cert_grade} — {listing.cert_label}</span></div>
            <span className="font-display font-semibold text-forest-900">{formatINR(listing.asking_price)}</span>
          </div>
        </div>
        <textarea className="input-field h-24 resize-none text-sm" placeholder={`Hi ${listing.seller_name}, I'm interested in your ${listing.brand} ${listing.model}. Is it still available?`} />
        <button className="btn-primary w-full text-sm">Send Message via Re-Wire</button>
        <p className="text-[10px] text-center text-sage-400">Messages go through our secure platform — your email stays private.</p>
      </motion.div>
    </motion.div>
  )
}

function RepairHub() {
  const [cities, setCities] = useState([])
  const [city, setCity] = useState('')
  const [shops, setShops] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    api.repairShops.cities().then(d => setCities(d.cities)).catch(console.error)
  }, [])

  async function searchShops() {
    if (!city.trim()) { setError('Please select or enter a city'); return }
    setError(''); setLoading(true)
    try {
      const data = await api.repairShops.search({ city })
      setShops(data.shops)
      if (data.shops.length === 0) setError(`No verified shops found in ${city} yet.`)
    } catch (err) {
      setError('Failed to load shops. Is the backend running?')
    } finally {
      setLoading(false)
    }
  }

  const mapsUrl = city ? `https://www.google.com/maps/search/electronics+repair+${encodeURIComponent(city)}+India` : '#'

  return (
    <div className="space-y-5">
      <div className="glass-card p-6 space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-bark-100 rounded-2xl flex items-center justify-center"><MapPin className="text-bark-600" size={18} /></div>
          <div>
            <h3 className="font-display text-lg font-semibold text-forest-900">Repair Hub Finder</h3>
            <p className="text-sage-500 text-xs">20 verified eco-conscious repair shops across India</p>
          </div>
        </div>
        <div className="flex gap-2">
          <div className="relative flex-1">
            <input type="text" value={city} onChange={e => { setCity(e.target.value); setError('') }} onKeyDown={e => e.key === 'Enter' && searchShops()} placeholder="Type a city (e.g. Bengaluru, Mumbai)" list="city-list" className="input-field" />
            <datalist id="city-list">
              {cities.map(c => <option key={c.city} value={c.city}>{c.city}, {c.state}</option>)}
            </datalist>
          </div>
          <button onClick={searchShops} disabled={loading} className="btn-primary px-4 py-2 flex items-center gap-2 whitespace-nowrap">
            {loading ? <motion.span animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 0.8, ease: 'linear' }} className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full block" /> : <Search size={15} />}
            {loading ? '' : 'Find'}
          </button>
        </div>
        {error && <p className="text-red-500 text-xs flex items-center gap-1"><AlertCircle size={12} /> {error}</p>}
        {city && <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-xs text-forest-600 hover:text-forest-700 font-medium"><ExternalLink size={12} /> Open in Google Maps</a>}
        <div className="flex flex-wrap gap-2 pt-1">
          <p className="text-xs text-sage-500 w-full">Quick select:</p>
          {['Bengaluru', 'Mumbai', 'New Delhi', 'Pune', 'Hyderabad', 'Chennai'].map(c => (
            <button key={c} onClick={() => setCity(c)} className={`text-xs px-2.5 py-1 rounded-lg border transition-colors ${city === c ? 'bg-forest-100 border-forest-400 text-forest-700' : 'bg-white border-leaf text-sage-600 hover:border-forest-300'}`}>{c}</button>
          ))}
        </div>
      </div>

      <AnimatePresence>
        {shops && shops.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-3">
            <p className="text-xs text-sage-500 font-medium uppercase tracking-wider">{shops.length} verified shops in {city}</p>
            {shops.map((shop, i) => (
              <motion.div key={shop.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.08 }} className="glass-card-dew p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="font-semibold text-forest-900 text-sm">{shop.name}</h4>
                      {shop.verified === 1 && <span className="badge-green text-[10px]">✓ Verified</span>}
                    </div>
                    <p className="text-sage-500 text-xs flex items-center gap-1 mt-0.5"><MapPin size={9} /> {shop.address}, {shop.city}</p>
                  </div>
                  <div className="flex items-center gap-1 flex-shrink-0 bg-amber-50 border border-amber-200 px-2 py-1 rounded-lg">
                    <Star size={10} className="text-amber-500 fill-amber-400" />
                    <span className="text-xs font-semibold text-amber-700">{shop.rating}</span>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(shop.specialties ?? '').split(',').map(s => <span key={s} className="badge-green text-[10px]">{s.trim()}</span>)}
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-medium bg-bark-50 text-bark-600 border border-bark-200"><Clock size={9} /> {shop.wait_time}</span>
                </div>
                <div className="text-xs text-sage-500 flex items-center gap-1"><Clock size={9} /> {shop.open_hours}</div>
                <div className="flex items-center gap-4 pt-1 border-t border-leaf/30">
                  <a href={`tel:${shop.phone}`} className="text-xs text-forest-600 hover:underline flex items-center gap-1"><Phone size={11} /> {shop.phone}</a>
                  <a href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(shop.address + ', ' + shop.city)}`} target="_blank" rel="noopener noreferrer" className="text-xs text-forest-600 hover:underline flex items-center gap-1"><Navigation size={11} /> Directions</a>
                </div>
              </motion.div>
            ))}
            <p className="text-[10px] text-sage-400 text-center">Shop data from Re-Wire verified partner network. Ratings based on user reviews.</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export default function Marketplace({ user }) {
  const [listings, setListings] = useState([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState('buy')
  const [search, setSearch] = useState('')
  const [filterType, setFilterType] = useState('all')
  const [filterGrade, setFilterGrade] = useState('all')
  const [sortBy, setSortBy] = useState('newest')
  const [contact, setContact] = useState(null)
  const [showFilter, setShowFilter] = useState(false)

  useEffect(() => {
  setLoading(true)

  api.listings.getAll({
    sort: sortBy,
    type: filterType !== 'all' ? filterType : '',
    grade: filterGrade !== 'all' ? filterGrade : '',
    search,
    _t: Date.now()   // 🔥 force fresh request
  })
    .then(d => setListings(d.listings))
    .catch(console.error)
    .finally(() => setLoading(false))

}, [sortBy, filterType, filterGrade, search])

  const deviceTypeOptions = useMemo(() => [...new Set(listings.map(l => l.device_type))], [listings])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="section-title mb-1">Marketplace</h1>
        <p className="text-sage-500 text-sm">{listings.length} certified devices · verified Health Certificates · prices in ₹</p>
      </div>
      <div className="flex bg-dew rounded-xl p-1 w-fit">
        {[['buy', 'Buy Devices'], ['repair', 'Repair Hub']].map(([v, label]) => (
          <button key={v} onClick={() => setTab(v)} className={`px-5 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${tab === v ? 'bg-forest-600 text-white shadow-sm' : 'text-sage-600 hover:text-forest-600'}`}>{label}</button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {tab === 'buy' && (
          <motion.div key="buy" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-4">
            <div className="flex gap-2 flex-wrap">
              <div className="relative flex-1 min-w-48">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sage-400" size={15} />
                <input type="text" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search brand, model…" className="input-field pl-10 text-sm" />
              </div>
              <button onClick={() => setShowFilter(f => !f)} className={`btn-secondary flex items-center gap-2 text-sm ${showFilter ? 'bg-forest-50 border-forest-300' : ''}`}><SlidersHorizontal size={14} /> Filters</button>
              <select value={sortBy} onChange={e => setSortBy(e.target.value)} className="input-field text-sm w-auto">
                <option value="newest">Newest</option>
                <option value="price_asc">Price ↑</option>
                <option value="price_desc">Price ↓</option>
                <option value="grade">Best Grade</option>
              </select>
            </div>

            <AnimatePresence>
              {showFilter && (
                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                  <div className="glass-card-dew p-4 grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-sage-600">Device Type</label>
                      <select value={filterType} onChange={e => setFilterType(e.target.value)} className="input-field text-sm">
                        <option value="all">All Types</option>
                        {deviceTypeOptions.map(t => <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>)}
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-sage-600">Min Grade</label>
                      <select value={filterGrade} onChange={e => setFilterGrade(e.target.value)} className="input-field text-sm">
                        <option value="all">Any Grade</option>
                        <option value="A+">A+ Like New</option>
                        <option value="A">A Excellent</option>
                        <option value="B">B Good</option>
                        <option value="C">C+ Fair</option>
                      </select>
                    </div>
                    <button onClick={() => { setFilterType('all'); setFilterGrade('all'); setSearch(''); setSortBy('newest') }} className="btn-ghost text-xs flex items-center gap-1.5 col-span-2 justify-center"><RefreshCw size={11} /> Clear filters</button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {[1, 2, 3].map(i => <div key={i} className="glass-card h-64 skeleton" />)}
              </div>
            ) : listings.length > 0 ? (
              <motion.div layout className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <AnimatePresence>
                  {listings.map(l => <ListingCard key={l.id} listing={l} onContact={setContact} />)}
                </AnimatePresence>
              </motion.div>
            ) : (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-16 glass-card">
                <Package className="mx-auto text-sage-300 mb-3" size={40} />
                <p className="text-sage-500 font-medium">No listings match your search</p>
                <p className="text-sage-400 text-sm mt-1">Try adjusting filters or be the first to list!</p>
              </motion.div>
            )}
          </motion.div>
        )}
        {tab === 'repair' && (
          <motion.div key="repair" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}><RepairHub /></motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {contact && <ContactModal listing={contact} onClose={() => setContact(null)} />}
      </AnimatePresence>
    </div>
  )
}
