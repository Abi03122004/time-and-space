import React from 'react'
import { LayoutDashboard, Code, Activity } from 'lucide-react'

export default function Sidebar({ activeTab, setActiveTab }) {
  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, desc: 'Analytics & history overview' },
    { id: 'analyzer', label: 'Analyzer', icon: Code, desc: 'AST complexity analyzer' },
    { id: 'benchmark', label: 'Sandbox Bench', icon: Activity, desc: 'Empirical runtime tests' }
  ]

  return (
    <aside className="glass-card rounded-2xl p-4 shadow-xl border border-[var(--border-color)] flex flex-row lg:flex-col gap-2 w-full lg:w-64">
      {navItems.map((item) => {
        const Icon = item.icon
        const isActive = activeTab === item.id

        return (
          <button
            key={item.id}
            onClick={() => setActiveTab(item.id)}
            className={`w-full text-left p-3.5 rounded-xl flex items-center gap-3.5 transition-all duration-300 relative group cursor-pointer ${
              isActive
                ? 'bg-gradient-to-r from-purple-500/10 to-blue-500/10 border border-purple-500/30 text-purple-600 dark:text-white shadow-md shadow-purple-500/5'
                : 'border border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5'
            }`}
          >
            {/* Active Accent Tag */}
            {isActive && (
              <span className="absolute left-0 top-1/4 bottom-1/4 w-1 rounded-r bg-purple-500"></span>
            )}
            
            <div className={`p-2 rounded-lg transition-colors duration-300 ${
              isActive 
                ? 'bg-purple-500/20 text-purple-600 dark:text-purple-400' 
                : 'bg-slate-100 dark:bg-slate-900 text-slate-500 dark:text-slate-400 group-hover:text-slate-900 dark:group-hover:text-white group-hover:bg-slate-200 dark:group-hover:bg-slate-800'
            }`}>
              <Icon className="w-4 h-4" />
            </div>
            
            <div className="flex flex-col text-left">
              <span className="text-xs font-bold font-mono tracking-wide">{item.label}</span>
              <span className="text-[10px] text-slate-500 font-mono hidden lg:inline">{item.desc}</span>
            </div>
          </button>
        )
      })}
    </aside>
  )
}
