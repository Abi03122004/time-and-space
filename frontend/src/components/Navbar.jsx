import React, { useState, useEffect } from 'react'
import axios from 'axios'
import { Gauge, Sun, Moon, Monitor, Menu, X } from 'lucide-react'

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:8000'

export default function Navbar({ theme, setTheme, sidebarOpen, setSidebarOpen }) {
  const [serverStatus, setServerStatus] = useState('checking')

  useEffect(() => {
    const checkHealth = async () => {
      try {
        const res = await axios.get(`${BACKEND_URL}/health`)
        setServerStatus(res.data?.status === 'healthy' ? 'online' : 'offline')
      } catch { setServerStatus('offline') }
    }
    checkHealth()
    const iv = setInterval(checkHealth, 15000)
    return () => clearInterval(iv)
  }, [])

  return (
    <header style={{
      position: 'sticky', top: 0, zIndex: 50,
      background: 'var(--header-bg)',
      borderBottom: '1px solid var(--border-color)',
      backdropFilter: 'blur(16px)',
      WebkitBackdropFilter: 'blur(16px)',
      padding: '0 20px',
      height: 52,
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      transform: 'translateZ(0)',        /* GPU layer */
      backfaceVisibility: 'hidden',
      contain: 'layout style',           /* isolate repaints */
    }}>

      {/* Left: Hamburger + Brand */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <button
          onClick={() => setSidebarOpen(o => !o)}
          title="Toggle sidebar"
          style={{
            background: 'none', border: '1px solid var(--border-color)',
            borderRadius: 8, padding: '5px 7px', cursor: 'pointer',
            color: 'var(--text-secondary)', display: 'flex', alignItems: 'center',
            transition: 'color 0.15s, background 0.15s',
          }}
          onMouseEnter={e => { e.currentTarget.style.color = '#a855f7'; e.currentTarget.style.background = 'rgba(168,85,247,0.1)' }}
          onMouseLeave={e => { e.currentTarget.style.color = 'var(--text-secondary)'; e.currentTarget.style.background = 'none' }}
        >
          {sidebarOpen ? <X size={15} /> : <Menu size={15} />}
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 32, height: 32, borderRadius: 8,
            background: 'rgba(168,85,247,0.1)', border: '1px solid rgba(168,85,247,0.3)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <Gauge size={16} style={{ color: '#a855f7' }} />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)', letterSpacing: '-0.01em', fontFamily: 'Calibri, system-ui, sans-serif' }}>
                Time &amp; Space Complexity Analyzer
              </span>
              <span style={{
                fontSize: 9, letterSpacing: '0.07em', padding: '1px 6px', borderRadius: 4,
                background: 'rgba(168,85,247,0.1)', color: '#a855f7',
                border: '1px solid rgba(168,85,247,0.3)', fontFamily: 'monospace', textTransform: 'uppercase',
              }}>Advanced Edition</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginTop: 1 }}>
              <span style={{
                display: 'inline-block', width: 6, height: 6, borderRadius: '50%',
                background: serverStatus === 'online' ? '#10b981' : '#ef4444',
                boxShadow: serverStatus === 'online' ? '0 0 5px #10b981' : '0 0 5px #ef4444',
              }} />
              <span style={{ fontSize: 10, fontFamily: 'Calibri, monospace', color: 'var(--text-secondary)' }}>
                Analyzer Engine Active
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Right: Theme switcher only */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 3, padding: '3px', borderRadius: 9, background: 'var(--panel-inner-bg)', border: '1px solid var(--border-color)' }}>
        {[
          { id: 'light',  icon: Sun },
          { id: 'dark',   icon: Moon },
          { id: 'system', icon: Monitor },
        ].map(({ id, icon: Icon }) => {
          const isActive = theme === id
          return (
            <button
              key={id}
              onClick={() => setTheme(id)}
              title={`${id} mode`}
              style={{
                padding: '4px 5px', borderRadius: 6, cursor: 'pointer',
                background: isActive ? 'rgba(168,85,247,0.18)' : 'transparent',
                border: isActive ? '1px solid rgba(168,85,247,0.35)' : '1px solid transparent',
                color: isActive ? '#a855f7' : 'var(--text-secondary)',
                display: 'flex', alignItems: 'center', transition: 'all 0.12s',
              }}
            >
              <Icon size={13} />
            </button>
          )
        })}
      </div>
    </header>
  )
}
