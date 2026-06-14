import React from 'react'
import { LayoutDashboard, Code, Activity } from 'lucide-react'

export default function Sidebar({ activeTab, setActiveTab, isOpen }) {
  const navItems = [
    { id: 'dashboard', label: 'Dashboard',    icon: LayoutDashboard, desc: 'Analytics & history' },
    { id: 'analyzer',  label: 'Analyzer',     icon: Code,            desc: 'AST complexity' },
    { id: 'benchmark', label: 'Sandbox Bench', icon: Activity,        desc: 'Runtime tests' },
  ]

  return (
    <aside style={{
      width: isOpen ? 220 : 0,
      minWidth: isOpen ? 220 : 0,
      overflow: 'hidden',
      transition: 'width 0.25s cubic-bezier(0.4,0,0.2,1), min-width 0.25s cubic-bezier(0.4,0,0.2,1)',
      flexShrink: 0,
    }}>
      <div style={{
        width: 220,
        padding: '12px 10px',
        display: 'flex', flexDirection: 'column', gap: 4,
        background: 'var(--card-bg)',
        backdropFilter: 'blur(12px)',
        border: '1px solid var(--card-border)',
        borderRadius: 16,
        boxShadow: '0 4px 24px rgba(0,0,0,0.15)',
      }}>
        {navItems.map(({ id, label, icon: Icon, desc }) => {
          const isActive = activeTab === id
          return (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              style={{
                width: '100%', textAlign: 'left',
                padding: '10px 12px', borderRadius: 10,
                display: 'flex', alignItems: 'center', gap: 10,
                cursor: 'pointer', transition: 'all 0.2s',
                background: isActive ? 'linear-gradient(to right, rgba(168,85,247,0.12), rgba(59,130,246,0.08))' : 'none',
                border: isActive ? '1px solid rgba(168,85,247,0.3)' : '1px solid transparent',
                color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
                position: 'relative',
              }}
              onMouseEnter={e => { if (!isActive) { e.currentTarget.style.background = 'var(--panel-inner-bg)'; e.currentTarget.style.color = 'var(--text-primary)' } }}
              onMouseLeave={e => { if (!isActive) { e.currentTarget.style.background = 'none'; e.currentTarget.style.color = 'var(--text-secondary)' } }}
            >
              {isActive && (
                <span style={{
                  position: 'absolute', left: 0, top: '25%', bottom: '25%',
                  width: 3, borderRadius: '0 3px 3px 0',
                  background: '#a855f7',
                }} />
              )}
              <div style={{
                padding: 7, borderRadius: 8, flexShrink: 0,
                background: isActive ? 'rgba(168,85,247,0.15)' : 'var(--panel-inner-bg)',
                color: isActive ? '#a855f7' : 'var(--text-secondary)',
                transition: 'all 0.2s',
              }}>
                <Icon size={14} />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 1, minWidth: 0 }}>
                <span style={{ fontSize: 12, fontWeight: 700, fontFamily: 'monospace', letterSpacing: '0.03em', whiteSpace: 'nowrap' }}>
                  {label}
                </span>
                <span style={{ fontSize: 10, fontFamily: 'monospace', color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>
                  {desc}
                </span>
              </div>
            </button>
          )
        })}
      </div>
    </aside>
  )
}
