import React from 'react'
import { History, Trash2, Clock, ChevronRight, Database, Zap } from 'lucide-react'

// Complexity → accent color (these stay consistent in both modes)
function getComplexityStyle(complexity = '') {
  if (complexity.includes('O(1)'))
    return { color: '#10b981', bg: 'rgba(16,185,129,0.12)', border: 'rgba(16,185,129,0.3)' }
  if (complexity.includes('log n') && !complexity.includes('n log'))
    return { color: '#22d3ee', bg: 'rgba(34,211,238,0.12)', border: 'rgba(34,211,238,0.3)' }
  if (complexity.includes('O(n)') && !complexity.includes('log') && !complexity.includes('²') && !complexity.includes('^'))
    return { color: '#60a5fa', bg: 'rgba(96,165,250,0.12)', border: 'rgba(96,165,250,0.3)' }
  if (complexity.includes('n log n'))
    return { color: '#818cf8', bg: 'rgba(129,140,248,0.12)', border: 'rgba(129,140,248,0.3)' }
  if (complexity.includes('n²') || complexity.includes('n^2'))
    return { color: '#fbbf24', bg: 'rgba(251,191,36,0.12)', border: 'rgba(251,191,36,0.3)' }
  if (complexity.includes('2^n') || complexity.includes('exponential'))
    return { color: '#f87171', bg: 'rgba(248,113,113,0.12)', border: 'rgba(248,113,113,0.3)' }
  return { color: '#c084fc', bg: 'rgba(192,132,252,0.12)', border: 'rgba(192,132,252,0.3)' }
}

export default function HistoryPanel({ historyList = [], onSelectRecord, onDeleteRecord }) {
  const formatDate = (isoStr) => {
    try {
      const d = new Date(isoStr)
      return (
        d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) +
        ' · ' +
        d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      )
    } catch {
      return isoStr
    }
  }

  if (historyList.length === 0) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '64px 0', gap: 16 }}>
        <div style={{ padding: 16, borderRadius: 16, background: 'var(--panel-inner-bg)', border: '1px solid var(--border-color)' }}>
          <Database style={{ width: 28, height: 28, color: 'var(--text-secondary)' }} />
        </div>
        <div style={{ textAlign: 'center' }}>
          <p style={{ fontFamily: 'monospace', fontSize: 13, color: 'var(--text-secondary)', margin: 0 }}>No analysis records yet</p>
          <p style={{ fontFamily: 'monospace', fontSize: 11, color: 'var(--text-secondary)', opacity: 0.6, margin: '4px 0 0' }}>
            Run the analyzer to create entries
          </p>
        </div>
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>

      {/* ── Panel Header ─────────────────────────────── */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            padding: '6px',
            borderRadius: 8,
            background: 'rgba(168,85,247,0.12)',
            border: '1px solid rgba(168,85,247,0.28)'
          }}>
            <History style={{ width: 14, height: 14, color: '#a855f7' }} />
          </div>
          <div>
            <div style={{
              fontFamily: 'monospace', fontSize: 11, fontWeight: 700,
              letterSpacing: '0.1em', textTransform: 'uppercase',
              color: 'var(--text-primary)'
            }}>
              Analysis History
            </div>
            <div style={{ fontFamily: 'monospace', fontSize: 10, color: 'var(--text-secondary)' }}>
              {historyList.length} record{historyList.length !== 1 ? 's' : ''} in database
            </div>
          </div>
        </div>
        <span style={{
          fontFamily: 'monospace', fontSize: 10,
          padding: '4px 10px', borderRadius: 999,
          background: 'var(--panel-inner-bg)',
          border: '1px solid var(--border-color)',
          color: 'var(--text-secondary)'
        }}>
          Latest {historyList.length}
        </span>
      </div>

      {/* ── Log List ─────────────────────────────────── */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {historyList.map((item) => {
          const ts = getComplexityStyle(item.time_complexity)
          const ss = getComplexityStyle(item.space_complexity)
          const rawCode = (item.code || '').replace(/\n/g, '  ').trim()
          const preview = rawCode.length > 130 ? rawCode.substring(0, 130) + '…' : rawCode

          return (
            <div
              key={item.id}
              style={{
                display: 'flex',
                flexDirection: 'row',
                alignItems: 'stretch',
                borderRadius: 12,
                border: '1px solid var(--card-border)',
                background: 'var(--card-bg)',
                overflow: 'hidden',
                minHeight: 68,
                transition: 'border-color 0.2s, background 0.2s',
              }}
              onMouseEnter={e => {
                e.currentTarget.style.borderColor = 'rgba(168,85,247,0.35)'
                e.currentTarget.style.background = 'var(--panel-inner-bg)'
              }}
              onMouseLeave={e => {
                e.currentTarget.style.borderColor = 'var(--card-border)'
                e.currentTarget.style.background = 'var(--card-bg)'
              }}
            >
              {/* Left accent stripe */}
              <div style={{ width: 3, flexShrink: 0, background: ts.color, opacity: 0.7 }} />

              {/* Clickable main content */}
              <div
                onClick={() => onSelectRecord(item)}
                style={{
                  flex: 1, padding: '12px 16px',
                  display: 'flex', flexDirection: 'column', gap: 8,
                  cursor: 'pointer', minWidth: 0
                }}
              >
                {/* Row 1: badges + timestamp */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'nowrap' }}>
                  {/* Time complexity badge */}
                  <span style={{
                    display: 'inline-flex', alignItems: 'center', gap: 4,
                    fontFamily: 'monospace', fontSize: 10, fontWeight: 700,
                    padding: '3px 8px', borderRadius: 6,
                    color: ts.color, background: ts.bg, border: `1px solid ${ts.border}`,
                    whiteSpace: 'nowrap', flexShrink: 0
                  }}>
                    <Zap style={{ width: 9, height: 9 }} />
                    {item.time_complexity}
                  </span>

                  {/* Space complexity badge */}
                  <span style={{
                    display: 'inline-flex', alignItems: 'center', gap: 4,
                    fontFamily: 'monospace', fontSize: 10, fontWeight: 700,
                    padding: '3px 8px', borderRadius: 6,
                    color: ss.color, background: ss.bg, border: `1px solid ${ss.border}`,
                    whiteSpace: 'nowrap', flexShrink: 0
                  }}>
                    <Database style={{ width: 9, height: 9 }} />
                    {item.space_complexity}
                  </span>

                  {/* Spacer */}
                  <div style={{ flex: 1 }} />

                  {/* Timestamp */}
                  <span style={{
                    display: 'inline-flex', alignItems: 'center', gap: 4,
                    fontFamily: 'monospace', fontSize: 10,
                    color: 'var(--text-secondary)',
                    whiteSpace: 'nowrap', flexShrink: 0
                  }}>
                    <Clock style={{ width: 9, height: 9 }} />
                    {formatDate(item.created_at)}
                  </span>
                </div>

                {/* Row 2: Code preview */}
                <div style={{
                  fontFamily: 'monospace', fontSize: 11,
                  color: 'var(--text-secondary)',
                  overflow: 'hidden', whiteSpace: 'nowrap',
                  textOverflow: 'ellipsis', lineHeight: 1.5
                }}>
                  {preview}
                </div>
              </div>

              {/* Right action buttons */}
              <div style={{
                display: 'flex', alignItems: 'center',
                padding: '0 8px', flexShrink: 0,
                borderLeft: '1px solid var(--border-color)'
              }}>
                <button
                  onClick={(e) => { e.stopPropagation(); onDeleteRecord(item.id) }}
                  title="Delete record"
                  style={{
                    background: 'none', border: 'none', cursor: 'pointer',
                    padding: 8, borderRadius: 8,
                    color: 'var(--text-secondary)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    transition: 'color 0.2s, background 0.2s'
                  }}
                  onMouseEnter={e => {
                    e.currentTarget.style.color = '#f87171'
                    e.currentTarget.style.background = 'rgba(248,113,113,0.1)'
                  }}
                  onMouseLeave={e => {
                    e.currentTarget.style.color = 'var(--text-secondary)'
                    e.currentTarget.style.background = 'none'
                  }}
                >
                  <Trash2 style={{ width: 14, height: 14 }} />
                </button>

                <button
                  onClick={() => onSelectRecord(item)}
                  title="Load into workspace"
                  style={{
                    background: 'none', border: 'none', cursor: 'pointer',
                    padding: 8, borderRadius: 8,
                    color: 'var(--text-secondary)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    transition: 'color 0.2s, background 0.2s'
                  }}
                  onMouseEnter={e => {
                    e.currentTarget.style.color = '#a855f7'
                    e.currentTarget.style.background = 'rgba(168,85,247,0.1)'
                  }}
                  onMouseLeave={e => {
                    e.currentTarget.style.color = 'var(--text-secondary)'
                    e.currentTarget.style.background = 'none'
                  }}
                >
                  <ChevronRight style={{ width: 14, height: 14 }} />
                </button>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
