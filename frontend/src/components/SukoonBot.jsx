import React, { useState, useRef, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { MessageCircle, X, Send, Leaf, RotateCcw } from 'lucide-react'
import { api } from '../utils/api.js'

const QUICK_REPLIES = [
  'Compare iPhone vs Android longevity',
  'Is it worth repairing vs buying new?',
  'How much CO₂ does a laptop produce?',
  'Best budget phones to buy in India 2024',
  'What is e-waste and why does it matter?',
]

// ─── Groq API call using backend proxy ───────────────────────────────────────
// ─── Message bubble ───────────────────────────────────────────────────────────
function MessageBubble({ msg }) {
  const isUser = msg.role === 'user'
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className={`flex ${isUser ? 'justify-end' : 'justify-start'} gap-2`}
    >
      {!isUser && (
        <div className="w-7 h-7 bg-forest-600 rounded-xl flex items-center justify-center flex-shrink-0 mt-auto">
          <Leaf size={12} className="text-white" />
        </div>
      )}
      <div
        className={`max-w-[82%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${
          isUser
            ? 'bg-forest-600 text-white rounded-br-sm'
            : 'bg-white/80 text-forest-900 border border-leaf/60 rounded-bl-sm shadow-card'
        }`}
        style={{ whiteSpace: 'pre-wrap' }}
      >
        {msg.content}
      </div>
    </motion.div>
  )
}

// ─── Typing indicator ─────────────────────────────────────────────────────────
function TypingIndicator() {
  return (
    <div className="flex justify-start gap-2">
      <div className="w-7 h-7 bg-forest-600 rounded-xl flex items-center justify-center flex-shrink-0">
        <Leaf size={12} className="text-white" />
      </div>
      <div className="bg-white/80 border border-leaf/60 rounded-2xl rounded-bl-sm px-4 py-3 shadow-card">
        <div className="flex gap-1 items-center">
          {[0, 1, 2].map(i => (
            <motion.div key={i} animate={{ y: [0, -4, 0] }} transition={{ repeat: Infinity, duration: 0.8, delay: i * 0.15 }}
              className="w-1.5 h-1.5 bg-sage-400 rounded-full" />
          ))}
        </div>
      </div>
    </div>
  )
}

// ─── Main SukoonBot ───────────────────────────────────────────────────────────
export default function SukoonBot() {
  const [open,      setOpen]      = useState(false)
  const [input,     setInput]     = useState('')
  const [messages,  setMessages]  = useState([])
  const [sessionId, setSessionId] = useState(null)
  const [loading,   setLoading]   = useState(false)
  const [error,     setError]     = useState('')
  const [badge,     setBadge]     = useState(1)

  const endRef   = useRef(null)
  const inputRef = useRef(null)

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 300)
      setBadge(0)
    }
  }, [open])

  // Auto-greet ONCE on first open only
  const hasGreeted = useRef(false)
  useEffect(() => {
    if (open && messages.length === 0 && !hasGreeted.current) {
      hasGreeted.current = true
      sendMessage(
        'Hello Sukoon, briefly introduce yourself and mention 2 things you can help with on Re-Wire.',
        true
      )
    }
  }, [open])

  const sendMessage = useCallback(async (textMsg, isGreeting = false) => {
    setLoading(true)
    setError('')
    try {
      const res = await api.chat.send(textMsg, sessionId)
      setSessionId(res.sessionId)

      const newMsg = { role: 'assistant', content: res.reply, id: Date.now() }
      isGreeting
        ? setMessages([newMsg])
        : setMessages(prev => [...prev, newMsg])
    } catch (err) {
      console.error('Sukoon sendMessage error:', err)
      const m = (err.message ?? '').toLowerCase()

      let userMsg = 'Sukoon is momentarily unavailable. Please try again.'
      if (m.includes('api_key') || m.includes('invalid') || m.includes('403')) {
        userMsg = '❌ API key is invalid or not configured on backend.'
      } else if (m.includes('quota') || m.includes('429') || m.includes('rate')) {
        userMsg = '⏳ Rate limit reached. Please wait 1 minute and try again.'
      } else if (m.includes('network') || m.includes('fetch') || m.includes('failed')) {
        userMsg = '🌐 Network error. Check your internet connection and try again.'
      }

      setError(userMsg)
    } finally {
      setLoading(false)
    }
  }, [sessionId])

  async function handleSend(text) {
    const content = (text ?? input).trim()
    if (!content || loading) return
    setInput('')

    const userMsg = { role: 'user', content, id: Date.now() }
    setMessages(prev => [...prev, userMsg])

    await sendMessage(content)
  }

  function resetChat() {
    setMessages([])
    setSessionId(null)
    setError('')
    setTimeout(() => sendMessage(
      'Hello Sukoon, briefly introduce yourself and mention 2 things you can help with on Re-Wire.',
      true
    ), 80)
  }

  return (
    <>
      {/* ── Floating button ── */}
      <motion.div
        className="fixed bottom-6 right-6 z-50"
        animate={{ y: open ? 0 : [0, -4, 0] }}
        transition={open ? {} : { repeat: Infinity, duration: 3, ease: 'easeInOut' }}
      >
        <motion.button
          onClick={() => setOpen(o => !o)}
          whileHover={{ scale: 1.07 }}
          whileTap={{ scale: 0.93 }}
          className="w-14 h-14 bg-forest-600 rounded-2xl shadow-btn flex items-center justify-center relative"
          aria-label="Open Sukoon"
        >
          <AnimatePresence mode="wait">
            {open
              ? <motion.span key="x"  initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }}><X  className="text-white" size={22} /></motion.span>
              : <motion.span key="mc" initial={{ rotate:  90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: -90, opacity: 0 }}><MessageCircle className="text-white" size={22} /></motion.span>
            }
          </AnimatePresence>
          {!open && badge > 0 && (
            <span className="absolute -top-1 -right-1 w-5 h-5 bg-moss-500 rounded-full text-white text-[10px] font-bold flex items-center justify-center border-2 border-mist">
              {badge}
            </span>
          )}
        </motion.button>
      </motion.div>

      {/* ── Chat window ── */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 20 }}
            animate={{ opacity: 1, scale: 1,    y: 0  }}
            exit={{   opacity: 0, scale: 0.92, y: 20  }}
            transition={{ type: 'spring', stiffness: 300, damping: 28 }}
            className="fixed bottom-24 right-6 z-50 w-80 sm:w-96 flex flex-col"
            style={{ maxHeight: '70vh' }}
          >
            <div className="glass-card flex flex-col overflow-hidden" style={{ maxHeight: '70vh' }}>

              {/* Header */}
              <div className="bg-forest-600 p-4 flex items-center justify-between flex-shrink-0 rounded-t-2xl">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 bg-white/20 rounded-xl flex items-center justify-center">
                    <Leaf size={16} className="text-white" />
                  </div>
                  <div>
                    <h3 className="text-white font-semibold text-sm">Sukoon</h3>
                    <div className="flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-moss-300 animate-pulse" />
                      <span className="text-forest-200 text-[10px]">Sustainability Advisor</span>
                    </div>
                  </div>
                </div>
                <button
                  onClick={resetChat}
                  title="New conversation"
                  className="text-forest-300 hover:text-white p-1.5 rounded-lg hover:bg-white/10 transition-colors"
                >
                  <RotateCcw size={14} />
                </button>
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3 scrollbar-thin min-h-0">
                {messages.length === 0 && !loading && (
                  <div className="text-center py-8">
                    <motion.div animate={{ rotate: [0, 5, -5, 0] }} transition={{ repeat: Infinity, duration: 4 }} className="text-4xl mb-3">🌿</motion.div>
                    <p className="text-sage-500 text-xs">Starting a calm conversation…</p>
                  </div>
                )}

                {messages.map(msg => <MessageBubble key={msg.id} msg={msg} />)}
                {loading && <TypingIndicator />}

                {error && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-xl p-3 text-center leading-relaxed"
                  >
                    {error}
                  </motion.div>
                )}

                <div ref={endRef} />
              </div>

              {/* Quick replies */}
              {messages.length <= 1 && !loading && (
                <div className="px-4 pb-2 flex gap-2 overflow-x-auto scrollbar-thin flex-shrink-0">
                  {QUICK_REPLIES.slice(0, 3).map(qr => (
                    <button
                      key={qr}
                      onClick={() => handleSend(qr)}
                      className="flex-shrink-0 text-[10px] bg-forest-50 border border-forest-200 text-forest-700 px-2.5 py-1.5 rounded-lg hover:bg-forest-100 transition-colors whitespace-nowrap font-medium"
                    >
                      {qr}
                    </button>
                  ))}
                </div>
              )}

              {/* Input */}
              <div className="p-3 border-t border-leaf/40 flex gap-2 flex-shrink-0 bg-white/60 rounded-b-2xl">
                <input
                  ref={inputRef}
                  type="text"
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && !e.shiftKey && handleSend()}
                  placeholder="Ask about sustainability, devices, repairs…"
                  disabled={loading}
                  className="flex-1 bg-transparent border-none outline-none text-sm text-forest-900 placeholder-sage-400"
                />
                <motion.button
                  onClick={() => handleSend()}
                  disabled={!input.trim() || loading}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className={`w-8 h-8 rounded-xl flex items-center justify-center transition-all ${
                    input.trim() && !loading ? 'bg-forest-600 text-white shadow-sm' : 'bg-sage-100 text-sage-300'
                  }`}
                >
                  <Send size={13} />
                </motion.button>
              </div>

            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
