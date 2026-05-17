// utils/api.js
const BASE = '/api'
function getToken() { return localStorage.getItem('rewire_token') ?? '' }

async function request(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, {
    ...options,
    headers: { 'Content-Type':'application/json', 'Authorization':`Bearer ${getToken()}`, ...(options.headers??{}) },
  })
  const data = await res.json()
  if (!res.ok) throw new Error(data.error ?? `HTTP ${res.status}`)
  return data
}

export const api = {
  auth: {
    signup: b  => request('/auth/signup', { method:'POST', body:JSON.stringify(b) }),
    login:  b  => request('/auth/login',  { method:'POST', body:JSON.stringify(b) }),
    forgotPassword: b => request('/auth/forgot-password', { method:'POST', body:JSON.stringify(b) }),
    me:     () => request('/auth/me'),
  },
  listings: {
    getAll:        p  => request('/listings?'         + new URLSearchParams(p)),
    getMine:       () => request('/listings/mine'),
    create:        b  => request('/listings',          { method:'POST',  body:JSON.stringify(b) }),
    updateStatus:  (id,s) => request(`/listings/${id}/status`, { method:'PATCH', body:JSON.stringify({status:s}) }),
    platformStats: () => request('/listings/stats/platform'),
  },
  repairShops: {
    search: p  => request('/repair-shops?' + new URLSearchParams(p)),
    cities: () => request('/repair-shops/cities'),
  },
  chat: {
    send: (message, sessionId) => request('/chat/message', { method:'POST', body:JSON.stringify({ message, sessionId }) }),
  },
  ecoPoints: {
    summary:     () => request('/eco-points/summary'),
    redeem:      b  => request('/eco-points/redeem', { method:'POST', body:JSON.stringify(b) }),
    leaderboard: () => request('/eco-points/leaderboard'),
  },
  pickups: {
    create: b  => request('/pickups',      { method:'POST', body:JSON.stringify(b) }),
    getMine: () => request('/pickups/mine'),
    complete: id => request(`/pickups/${id}/complete`, { method:'PATCH' }),
  },
}
