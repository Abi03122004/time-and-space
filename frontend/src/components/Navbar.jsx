import React, { useState, useEffect } from 'react'
import axios from 'axios'
import { Gauge, Server, Activity, Sun, Moon, Monitor } from 'lucide-react'

const BACKEND_URL = 'http://localhost:8000'

export default function Navbar({ theme, setTheme }) {
  const [serverStatus, setServerStatus] = useState('checking')

  useEffect(() => {
    const checkHealth = async () => {
      try {
        const res = await axios.get(`${BACKEND_URL}/health`)
        if (res.data && res.data.status === 'healthy') {
          setServerStatus('online')
        } else {
          setServerStatus('offline')
        }
      } catch (err) {
        setServerStatus('offline')
      }
    }

    checkHealth()
    const interval = setInterval(checkHealth, 10000)
    return () => clearInterval(interval)
  }, [])

  return (
    <header className="border-b border-[var(--border-color)] bg-[var(--header-bg)] backdrop-blur-md sticky top-0 z-50 px-6 py-4 shadow-xl transition-colors duration-300">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-4">
        
        {/* Title & Brand */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/30 flex items-center justify-center shadow-lg shadow-purple-500/5">
            <Gauge className="w-6 h-6 text-purple-400 animate-pulse" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-[var(--text-primary)] flex items-center gap-2">
              Time & Space Complexity Analyzer
              <span className="text-[9px] tracking-wider px-2 py-0.5 rounded bg-purple-950/70 text-purple-400 border border-purple-500/30 uppercase font-mono">
                Advanced Edition
              </span>
            </h1>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              <span className="text-xs text-slate-400 font-mono">Analyzer Engine Active</span>
            </div>
          </div>
        </div>

        {/* Server & API Connectivity Indicators & Theme Switcher */}
        <div className="flex items-center gap-4">
          
          {/* Segmented Theme toggler */}
          <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-900/60 p-1 rounded-xl border border-slate-200 dark:border-white/5 shadow-inner">
            {[
              { id: 'light', icon: Sun, label: 'Light' },
              { id: 'dark', icon: Moon, label: 'Dark' },
              { id: 'system', icon: Monitor, label: 'System' }
            ].map((t) => {
              const Icon = t.icon
              const isActive = theme === t.id
              return (
                <button
                  key={t.id}
                  onClick={() => setTheme(t.id)}
                  title={`${t.label} Mode`}
                  className={`p-1.5 rounded-lg transition-all duration-200 cursor-pointer ${
                    isActive
                      ? 'bg-purple-500/20 border border-purple-500/35 text-purple-600 dark:text-purple-400 shadow-sm'
                      : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-300 border border-transparent'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                </button>
              )
            })}
          </div>

          <span className={`flex items-center gap-2 text-xs font-mono px-3.5 py-1.5 rounded-lg border shadow-inner transition-all duration-300 ${
            serverStatus === 'online'
              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-400'
              : serverStatus === 'offline'
              ? 'bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-500/20 text-red-600 dark:text-red-400'
              : 'bg-slate-100 dark:bg-slate-900 border-slate-200 dark:border-white/5 text-slate-600 dark:text-slate-400'
          }`}>
            <Server className={`w-3.5 h-3.5 ${serverStatus === 'online' ? 'text-emerald-500 dark:text-emerald-400 animate-pulse' : 'text-slate-400'}`} />
            API Core: {serverStatus.toUpperCase()}
          </span>
        </div>

      </div>
    </header>
  )
}
