import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Leaf, Eye, EyeOff, Mail, Lock, User, ArrowRight, CheckCircle2, ArrowLeft } from 'lucide-react'
import { api } from '../utils/api.js'
import { useAuth } from '../context/AuthContext.jsx'

function FormField({ label, icon: Icon, type='text', value, onChange, placeholder, error, autoComplete }) {
  const [show, setShow] = useState(false)
  const isPw = type === 'password'
  return (
    <div className="space-y-1.5">
      <label className="text-sm font-medium text-sage-700">{label}</label>
      <div className="relative">
        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sage-400"><Icon size={15} /></span>
        <input
          type={isPw ? (show ? 'text' : 'password') : type}
          value={value} onChange={onChange} placeholder={placeholder} autoComplete={autoComplete}
          className={`input-field pl-10 ${isPw ? 'pr-10' : ''} ${error ? 'border-red-400 focus:border-red-400' : ''}`}
        />
        {isPw && (
          <button type="button" onClick={() => setShow(v => !v)} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-sage-400 hover:text-forest-600">
            {show ? <EyeOff size={14} /> : <Eye size={14} />}
          </button>
        )}
      </div>
      {error && <motion.p initial={{opacity:0,y:-4}} animate={{opacity:1,y:0}} className="text-xs text-red-500">{error}</motion.p>}
    </div>
  )
}

// ─── Forgot Password View ────────────────────────────────────────────────────
function ForgotPassword({ onBack }) {
  const [email,   setEmail]   = useState('')
  const [error,   setError]   = useState('')
  const [loading, setLoading] = useState(false)
  const [sent,    setSent]    = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    if (!email.includes('@')) { setError('Enter a valid email address'); return }
    setLoading(true)
    try {
      await api.auth.forgotPassword({ email })
      setSent(true)
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <motion.div key="forgot" initial={{opacity:0,x:20}} animate={{opacity:1,x:0}} exit={{opacity:0,x:-20}}>
      <button onClick={onBack} className="flex items-center gap-1.5 text-sage-500 hover:text-forest-600 text-sm mb-5 transition-colors">
        <ArrowLeft size={14}/> Back to Sign In
      </button>

      <AnimatePresence mode="wait">
        {sent ? (
          <motion.div key="sent" initial={{opacity:0,scale:0.9}} animate={{opacity:1,scale:1}} className="text-center py-4">
            <motion.div initial={{scale:0}} animate={{scale:1}} transition={{type:'spring',stiffness:260,damping:20}}
              className="w-16 h-16 bg-forest-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 className="text-forest-600" size={32}/>
            </motion.div>
            <h3 className="font-display text-lg font-semibold text-forest-900 mb-1">Check your inbox</h3>
            <p className="text-sage-500 text-sm leading-relaxed">
              We've sent a password reset link to<br/>
              <span className="font-medium text-forest-700">{email}</span>
            </p>
            <p className="text-sage-400 text-xs mt-3">Didn't receive it? Check your spam folder.</p>
            <button onClick={onBack} className="mt-5 btn-primary w-full flex items-center justify-center gap-2">
              Back to Sign In <ArrowRight size={15}/>
            </button>
          </motion.div>
        ) : (
          <motion.div key="form" initial={{opacity:0}} animate={{opacity:1}}>
            <h3 className="font-display text-lg font-semibold text-forest-900 mb-1">Forgot password?</h3>
            <p className="text-sage-500 text-sm mb-5">Enter your email and we'll send you a reset link.</p>
            <form onSubmit={handleSubmit} className="space-y-4">
              <FormField
                label="Email" icon={Mail} type="email"
                value={email} onChange={e => { setEmail(e.target.value); setError('') }}
                placeholder="you@example.com" error={error}
                autoComplete="email"
              />
              <motion.button type="submit" disabled={loading}
                whileHover={{scale:loading?1:1.01}} whileTap={{scale:loading?1:0.98}}
                className="btn-primary w-full flex items-center justify-center gap-2 mt-2">
                {loading ? (
                  <span className="flex items-center gap-2">
                    <motion.span animate={{rotate:360}} transition={{repeat:Infinity,duration:0.8,ease:'linear'}}
                      className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full block"/>
                    Sending…
                  </span>
                ) : (
                  <>Send Reset Link <ArrowRight size={16}/></>
                )}
              </motion.button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

// ─── Main Auth Component ─────────────────────────────────────────────────────
export default function Auth() {
  const { login } = useAuth()
  const [mode,    setMode]    = useState('login')   // 'login' | 'signup' | 'forgot'
  const [form,    setForm]    = useState({ name:'', email:'', password:'', confirm:'' })
  const [errors,  setErrors]  = useState({})
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)

  const upd = k => e => { setForm(f => ({...f,[k]:e.target.value})); setErrors(er => ({...er,[k]:''})) }

  function validate() {
    const e = {}
    if (mode === 'signup' && !form.name.trim()) e.name = 'Name is required'
    if (!form.email.includes('@'))              e.email = 'Enter a valid email'
    if (form.password.length < 6)              e.password = 'At least 6 characters'
    if (mode === 'signup' && form.password !== form.confirm) e.confirm = 'Passwords do not match'
    return e
  }

  async function handleSubmit(e) {
    e.preventDefault()
    const errs = validate()
    if (Object.keys(errs).length) { setErrors(errs); return }
    setLoading(true)
    try {
      const data = mode === 'signup'
        ? await api.auth.signup({ name: form.name, email: form.email, password: form.password })
        : await api.auth.login({ email: form.email, password: form.password })
      setSuccess(true)
      setTimeout(() => login(data.token, data.user), 1200)
    } catch (err) {
      const msg = err.message
      if (msg.includes('email'))                         setErrors({ email: msg })
      else if (msg.includes('password') || msg.includes('Invalid')) setErrors({ password: msg })
      else                                               setErrors({ email: msg })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden" style={{background:'#F9FBF9'}}>
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <motion.div animate={{scale:[1,1.05,1],rotate:[0,5,0]}} transition={{duration:12,repeat:Infinity,ease:'easeInOut'}} className="absolute -top-32 -left-32 w-96 h-96 bg-forest-200/40 organic-blob blur-3xl"/>
        <motion.div animate={{scale:[1,1.08,1],rotate:[0,-4,0]}} transition={{duration:15,repeat:Infinity,ease:'easeInOut',delay:2}} className="absolute -bottom-40 -right-32 w-[500px] h-[500px] bg-moss-200/30 organic-blob blur-3xl"/>
        <div className="absolute inset-0 bg-leaf-texture opacity-40"/>
      </div>

      <div className="w-full max-w-md px-4 relative z-10">
        <motion.div initial={{opacity:0,y:-20}} animate={{opacity:1,y:0}} className="text-center mb-8">
          <div className="inline-flex items-center gap-2 mb-2">
            <div className="w-10 h-10 bg-forest-600 rounded-2xl flex items-center justify-center shadow-btn">
              <Leaf className="text-white" size={20}/>
            </div>
            <span className="font-display text-2xl font-semibold text-forest-900">Re-Wire</span>
          </div>
          <p className="text-sage-500 text-sm">India's circular electronics marketplace</p>
        </motion.div>

        <motion.div initial={{opacity:0,y:20}} animate={{opacity:1,y:0}} transition={{delay:0.1}} className="glass-card p-8 shadow-hover">
          <AnimatePresence mode="wait">

            {/* ── Success screen ── */}
            {success && (
              <motion.div key="ok" initial={{opacity:0,scale:0.9}} animate={{opacity:1,scale:1}} className="text-center py-6">
                <motion.div initial={{scale:0}} animate={{scale:1}} transition={{type:'spring',stiffness:260,damping:20}}
                  className="w-16 h-16 bg-forest-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <CheckCircle2 className="text-forest-600" size={32}/>
                </motion.div>
                <h2 className="font-display text-xl font-semibold text-forest-900 mb-1">Welcome to Re-Wire!</h2>
                <p className="text-sage-500 text-sm">Redirecting to your dashboard…</p>
              </motion.div>
            )}

            {/* ── Forgot Password screen ── */}
            {!success && mode === 'forgot' && (
              <ForgotPassword key="forgot" onBack={() => { setMode('login'); setErrors({}) }}/>
            )}

            {/* ── Login / Signup screen ── */}
            {!success && mode !== 'forgot' && (
              <motion.div key={mode} initial={{opacity:0,x:20}} animate={{opacity:1,x:0}} exit={{opacity:0,x:-20}}>
                <div className="flex bg-dew rounded-xl p-1 mb-6">
                  {['login','signup'].map(m => (
                    <button key={m} onClick={() => { setMode(m); setErrors({}) }}
                      className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${mode===m?'bg-forest-600 text-white shadow-sm':'text-sage-600 hover:text-forest-600'}`}>
                      {m==='login' ? 'Sign In' : 'Create Account'}
                    </button>
                  ))}
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                  <AnimatePresence>
                    {mode === 'signup' && (
                      <motion.div key="name" initial={{opacity:0,height:0}} animate={{opacity:1,height:'auto'}} exit={{opacity:0,height:0}}>
                        <FormField label="Full Name" icon={User} value={form.name} onChange={upd('name')} placeholder="Arjun Sharma" error={errors.name} autoComplete="name"/>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <FormField label="Email" icon={Mail} type="email" value={form.email} onChange={upd('email')} placeholder="you@example.com" error={errors.email} autoComplete="email"/>
                  <FormField label="Password" icon={Lock} type="password" value={form.password} onChange={upd('password')} placeholder="••••••••" error={errors.password} autoComplete={mode==='login'?'current-password':'new-password'}/>

                  <AnimatePresence>
                    {mode === 'signup' && (
                      <motion.div key="confirm" initial={{opacity:0,height:0}} animate={{opacity:1,height:'auto'}} exit={{opacity:0,height:0}}>
                        <FormField label="Confirm Password" icon={Lock} type="password" value={form.confirm} onChange={upd('confirm')} placeholder="••••••••" error={errors.confirm} autoComplete="new-password"/>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* ── Forgot password link — only on login ── */}
                  {mode === 'login' && (
                    <div className="flex justify-end -mt-1">
                      <button type="button" onClick={() => { setMode('forgot'); setErrors({}) }}
                        className="text-xs text-forest-600 hover:text-forest-800 hover:underline transition-colors">
                        Forgot password?
                      </button>
                    </div>
                  )}

                  <motion.button type="submit" disabled={loading}
                    whileHover={{scale:loading?1:1.01}} whileTap={{scale:loading?1:0.98}}
                    className="btn-primary w-full flex items-center justify-center gap-2 mt-2">
                    {loading ? (
                      <span className="flex items-center gap-2">
                        <motion.span animate={{rotate:360}} transition={{repeat:Infinity,duration:0.8,ease:'linear'}}
                          className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full block"/>
                        {mode==='login' ? 'Signing in…' : 'Creating account…'}
                      </span>
                    ) : (
                      <>{mode==='login' ? 'Sign In' : 'Join Re-Wire'}<ArrowRight size={16}/></>
                    )}
                  </motion.button>
                </form>
              </motion.div>
            )}

          </AnimatePresence>
        </motion.div>

        <p className="text-center text-xs text-sage-400 mt-4">Committed to India's circular electronics economy 🌿</p>
      </div>
    </div>
  )
}