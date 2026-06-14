import React, { useRef, useState, useEffect, useCallback } from 'react'
import Editor from '@monaco-editor/react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Play, Code, AlertTriangle, Cpu, Zap, HelpCircle, Database,
  TrendingDown, Lightbulb, CheckCircle, GitFork, Sparkles
} from 'lucide-react'

// Sub-panel components
import InsightsPanel from '../components/InsightsPanel'
import ASTViewer from '../components/ASTViewer'
import ComplexityChart from '../components/ComplexityChart'

// ─── Complexity → colour (green = best → red = worst) ────────────────────────
function getComplexityColor(c = '') {
  if (c.includes('O(1)'))                                    return { color: '#10b981', glow: 'rgba(16,185,129,0.25)',  label: 'Optimal' }
  if (c.includes('O(log n)'))                                return { color: '#22d3ee', glow: 'rgba(34,211,238,0.25)',  label: 'Excellent' }
  if (c.includes('O(n)') && !c.includes('log') && !c.includes('²')) return { color: '#60a5fa', glow: 'rgba(96,165,250,0.25)',  label: 'Good' }
  if (c.includes('n log n'))                                 return { color: '#818cf8', glow: 'rgba(129,140,248,0.25)', label: 'Fair' }
  if (c.includes('n²') || c.includes('n^2'))                return { color: '#fbbf24', glow: 'rgba(251,191,36,0.25)',  label: 'Poor' }
  if (c.includes('2^n') || c.includes('exponential'))        return { color: '#f87171', glow: 'rgba(248,113,113,0.25)', label: 'Critical' }
  if (c.includes('n!'))                                      return { color: '#ef4444', glow: 'rgba(239,68,68,0.25)',   label: 'Extreme' }
  return                                                            { color: '#c084fc', glow: 'rgba(192,132,252,0.25)', label: 'Analyzed' }
}

function getApproachSuggestions(timeComp = '', spaceComp = '') {
  const s = []
  if (timeComp.includes('2^n') || timeComp.includes('exponential')) {
    s.push({ type: 'critical', text: 'Apply memoization or bottom-up DP to reduce to O(n) or O(n²).' })
    s.push({ type: 'tip',      text: 'Use a hash map / dp[] table to cache overlapping subproblems.' })
  } else if (timeComp.includes('n²') || timeComp.includes('n^2')) {
    s.push({ type: 'warning',  text: 'Sort + two-pointer or a hash map can often reduce this to O(n log n) or O(n).' })
    s.push({ type: 'tip',      text: 'Nested loops over the same data usually signal an opportunity for a single pass with auxiliary structure.' })
  } else if (timeComp.includes('n log n')) {
    s.push({ type: 'ok',       text: 'Optimal for comparison-based sorting. Radix sort may apply if your data range is bounded.' })
  } else if (timeComp.includes('O(n)') && !timeComp.includes('log')) {
    s.push({ type: 'ok',       text: 'Linear time — generally optimal for unsorted input.' })
  } else if (timeComp.includes('O(log n)')) {
    s.push({ type: 'ok',       text: 'Excellent! Logarithmic — typical of binary search or divide & conquer.' })
  } else if (timeComp.includes('O(1)')) {
    s.push({ type: 'ok',       text: 'Constant time — as efficient as it gets!' })
  }
  if (spaceComp.includes('n²') || spaceComp.includes('2^n')) {
    s.push({ type: 'warning', text: 'High space usage. Consider in-place algorithms or iterative DP to reduce memory.' })
  } else if (spaceComp.includes('O(n)')) {
    s.push({ type: 'tip', text: 'Space may be reducible with a sliding window or in-place mutation if the data structure allows.' })
  }
  if (s.length === 0) s.push({ type: 'ok', text: 'Complexity looks reasonable for this pattern.' })
  return s
}

function SuggestionIcon({ type }) {
  if (type === 'critical') return <AlertTriangle size={12} style={{ color: '#f87171', flexShrink: 0 }} />
  if (type === 'warning')  return <TrendingDown  size={12} style={{ color: '#fbbf24', flexShrink: 0 }} />
  if (type === 'tip')      return <Lightbulb     size={12} style={{ color: '#c084fc', flexShrink: 0 }} />
  return                          <CheckCircle   size={12} style={{ color: '#10b981', flexShrink: 0 }} />
}

// Right-panel tabs
const RIGHT_TABS = [
  { id: 'result',   label: 'Results',   icon: Zap },
  { id: 'insights', label: 'Insights',  icon: Lightbulb },
  { id: 'ast',      label: 'AST Nodes', icon: GitFork },
  { id: 'curves',   label: 'Curves',    icon: Sparkles },
]

// ─── Main Component ───────────────────────────────────────────────────────────
export default function Analyzer({
  code, setCode, presets, loadPreset,
  analyzing, handleAnalyze,
  results, error, theme = 'dark'
}) {
  const resolvedTheme = theme === 'system'
    ? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
    : theme
  const monacoTheme = resolvedTheme === 'light' ? 'vs' : 'vs-dark'

  // Active tab on the right panel
  const [rightTab, setRightTab] = useState('result')

  // Smart editor focus / scroll
  const [editorFocused, setEditorFocused] = useState(false)
  const editorRef  = useRef(null)
  const editorWrap = useRef(null)

  const handleEditorScroll = useCallback(() => {
    if (!editorRef.current) return
    const model   = editorRef.current.getModel()
    const lineCount = model ? model.getLineCount() : 0
    const vis = editorRef.current.getVisibleRanges()
    if (vis.length && vis[0].endLineNumber >= lineCount) {
      setEditorFocused(false)
    }
  }, [])

  const handleWheelOnEditor = useCallback((e) => {
    if (!editorFocused) {
      e.preventDefault()
      // pass scroll to parent scroll container
      const scrollable = document.querySelector('[data-scroll-main]')
      if (scrollable) scrollable.scrollTop += e.deltaY
    }
  }, [editorFocused])

  useEffect(() => {
    const onDocClick = (e) => {
      if (editorWrap.current && !editorWrap.current.contains(e.target)) {
        setEditorFocused(false)
      }
    }
    document.addEventListener('mousedown', onDocClick)
    return () => document.removeEventListener('mousedown', onDocClick)
  }, [])

  // Column split resizer
  const [leftPct, setLeftPct] = useState(52)
  const containerRef = useRef(null)
  const dragging = useRef(false)

  const onSplitDown = (e) => {
    e.preventDefault()
    dragging.current = true
    const onMove = (e) => {
      if (!dragging.current || !containerRef.current) return
      const rect = containerRef.current.getBoundingClientRect()
      const pct  = ((e.clientX - rect.left) / rect.width) * 100
      if (pct >= 30 && pct <= 72) setLeftPct(pct)
    }
    const onUp = () => { dragging.current = false; document.removeEventListener('mousemove', onMove); document.removeEventListener('mouseup', onUp) }
    document.addEventListener('mousemove', onMove)
    document.addEventListener('mouseup', onUp)
  }

  // Right-panel vertical split (only for Results tab)
  const [topPct, setTopPct] = useState(48)
  const rightRef   = useRef(null)
  const draggingV  = useRef(false)

  const onVSplitDown = (e) => {
    e.preventDefault()
    draggingV.current = true
    const onMove = (e) => {
      if (!draggingV.current || !rightRef.current) return
      const rect = rightRef.current.getBoundingClientRect()
      const pct  = ((e.clientY - rect.top) / rect.height) * 100
      if (pct >= 20 && pct <= 78) setTopPct(pct)
    }
    const onUp = () => { draggingV.current = false; document.removeEventListener('mousemove', onMove); document.removeEventListener('mouseup', onUp) }
    document.addEventListener('mousemove', onMove)
    document.addEventListener('mouseup', onUp)
  }

  useEffect(() => () => { dragging.current = false; draggingV.current = false }, [])

  const timeStyle  = results ? getComplexityColor(results.time_complexity)  : null
  const spaceStyle = results ? getComplexityColor(results.space_complexity) : null
  const suggestions = results ? getApproachSuggestions(results.time_complexity, results.space_complexity) : []

  const FONT = "Calibri, 'Calibri Light', system-ui, sans-serif"
  const FONT_MONO = "'Fira Code', 'Cascadia Code', Consolas, monospace"

  return (
    <div
      ref={containerRef}
      style={{
        display: 'flex', height: 'calc(100vh - 52px)', width: '100%', overflow: 'hidden',
        contain: 'strict',    /* isolate layout from rest of page → no repaint cascade */
        fontFamily: FONT,
      }}
    >
      {/* ══ LEFT: Editor ════════════════════════════════════════════════════════ */}
      <div style={{ width: `${leftPct}%`, display: 'flex', flexDirection: 'column', borderRight: '1px solid var(--border-color)', overflow: 'hidden', flexShrink: 0 }}>

        {/* Templates bar */}
        <div style={{ padding: '6px 12px', borderBottom: '1px solid var(--border-color)', background: 'var(--panel-inner-bg)', display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', flexShrink: 0 }}>
          <Code size={12} style={{ color: '#a855f7', flexShrink: 0 }} />
          <span style={{ fontSize: 11, fontFamily: FONT, fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.08em', flexShrink: 0 }}>Templates:</span>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
            {Object.keys(presets).map((key) => (
              <button
                key={key}
                onClick={() => loadPreset(key)}
                style={{ padding: '2px 9px', borderRadius: 5, cursor: 'pointer', fontSize: 11, fontFamily: FONT, background: 'var(--card-bg)', border: '1px solid var(--border-color)', color: 'var(--text-secondary)', transition: 'border-color 0.12s, color 0.12s' }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = 'rgba(168,85,247,0.5)'; e.currentTarget.style.color = '#a855f7' }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border-color)'; e.currentTarget.style.color = 'var(--text-secondary)' }}
              >{presets[key].name}</button>
            ))}
          </div>
        </div>

        {/* Editor title bar */}
        <div style={{ padding: '5px 12px', borderBottom: '1px solid var(--border-color)', background: resolvedTheme === 'light' ? '#f8fafc' : '#1e1e1e', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <div style={{ display: 'flex', gap: 4 }}>
              {['#ff5f56','#ffbd2e','#27c93f'].map(c => <span key={c} style={{ width: 10, height: 10, borderRadius: '50%', background: c, display: 'inline-block' }} />)}
            </div>
            <span style={{ fontSize: 11, fontFamily: FONT, color: resolvedTheme === 'light' ? '#475569' : '#94a3b8', background: resolvedTheme === 'light' ? '#e2e8f0' : '#0f172a', padding: '1px 7px', borderRadius: 4, border: '1px solid var(--border-color)' }}>solution.py</span>
          </div>
          <span style={{ fontSize: 10, fontFamily: FONT_MONO, color: 'var(--text-secondary)', letterSpacing: '0.07em' }}>PYTHON 3</span>
        </div>

        {/* Monaco — fills remaining space */}
        <div
          ref={editorWrap}
          onClick={() => setEditorFocused(true)}
          onWheel={handleWheelOnEditor}
          style={{
            flex: 1, overflow: 'hidden',
            background: resolvedTheme === 'light' ? '#ffffff' : '#1e1e1e',
            outline: editorFocused ? '2px solid rgba(168,85,247,0.45)' : 'none',
            outlineOffset: -2, transition: 'outline 0.12s',
          }}
        >
          <Editor
            height="100%"
            language="python"
            theme={monacoTheme}
            value={code}
            onChange={(val) => setCode(val || '')}
            onMount={(editor) => { editorRef.current = editor; editor.onDidScrollChange(handleEditorScroll) }}
            options={{
              fontSize: 14,
              fontFamily: FONT_MONO,
              minimap: { enabled: false },
              automaticLayout: true,
              padding: { top: 10, bottom: 10 },
              lineNumbersMinChars: 3,
              scrollBeyondLastLine: false,
              tabSize: 4,
              renderWhitespace: 'none',
              scrollbar: {
                vertical: editorFocused ? 'auto' : 'hidden',
                horizontal: 'auto',
                handleMouseWheel: editorFocused,
              },
            }}
          />
        </div>

        {/* Analyze bar */}
        <div style={{ padding: '7px 12px', borderTop: '1px solid var(--border-color)', background: 'var(--panel-inner-bg)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
          <span style={{ fontSize: 11, fontFamily: FONT, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 5 }}>
            <HelpCircle size={11} />
            {editorFocused ? 'Click active — code scrolls' : 'Click editor to scroll code'}
          </span>
          <button
            onClick={handleAnalyze}
            disabled={analyzing}
            style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 18px', borderRadius: 8, cursor: analyzing ? 'not-allowed' : 'pointer', fontFamily: FONT, fontWeight: 700, fontSize: 12, letterSpacing: '0.07em', background: analyzing ? 'var(--panel-inner-bg)' : 'linear-gradient(to right, rgba(168,85,247,0.15), rgba(59,130,246,0.1))', border: analyzing ? '1px solid var(--border-color)' : '1px solid rgba(168,85,247,0.4)', color: analyzing ? 'var(--text-secondary)' : '#a855f7', transition: 'all 0.15s' }}
            onMouseEnter={e => { if (!analyzing) { e.currentTarget.style.background = 'linear-gradient(to right,#a855f7,#3b82f6)'; e.currentTarget.style.color = '#fff' } }}
            onMouseLeave={e => { if (!analyzing) { e.currentTarget.style.background = 'linear-gradient(to right,rgba(168,85,247,0.15),rgba(59,130,246,0.1))'; e.currentTarget.style.color = '#a855f7' } }}
          >
            {analyzing
              ? <><div style={{ width: 12, height: 12, border: '2px solid #a855f7', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }} />ANALYZING…</>
              : <><Play size={12} style={{ fill: 'currentColor' }} />RUN ANALYZER</>
            }
          </button>
        </div>
      </div>

      {/* ══ Column Split Handle ════════════════════════════════════════════════ */}
      <div
        onMouseDown={onSplitDown}
        style={{ width: 4, flexShrink: 0, cursor: 'col-resize', background: 'var(--border-color)', transition: 'background 0.12s' }}
        onMouseEnter={e => { e.currentTarget.style.background = 'rgba(168,85,247,0.7)' }}
        onMouseLeave={e => { e.currentTarget.style.background = 'var(--border-color)' }}
      />

      {/* ══ RIGHT: Tab-based panel ════════════════════════════════════════════ */}
      <div ref={rightRef} style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', contain: 'layout style' }}>

        {/* Tab header row — always visible */}
        <div style={{ display: 'flex', alignItems: 'center', borderBottom: '1px solid var(--border-color)', background: 'var(--panel-inner-bg)', padding: '0 14px', flexShrink: 0, height: 40 }}>
          {RIGHT_TABS.map(({ id, label, icon: Icon }) => {
            const isActive = rightTab === id
            return (
              <button
                key={id}
                onClick={() => setRightTab(id)}
                style={{
                  display: 'flex', alignItems: 'center', gap: 6,
                  padding: '0 14px', height: '100%', cursor: 'pointer',
                  fontFamily: FONT, fontSize: 12, fontWeight: isActive ? 700 : 400,
                  background: 'none', border: 'none',
                  borderBottom: isActive ? '2px solid #a855f7' : '2px solid transparent',
                  color: isActive ? '#a855f7' : 'var(--text-secondary)',
                  transition: 'color 0.12s, border-color 0.12s',
                  letterSpacing: '0.03em',
                  marginBottom: -1,   // align border-bottom with container border
                }}
                onMouseEnter={e => { if (!isActive) e.currentTarget.style.color = 'var(--text-primary)' }}
                onMouseLeave={e => { if (!isActive) e.currentTarget.style.color = 'var(--text-secondary)' }}
              >
                <Icon size={12} />
                {label}
              </button>
            )
          })}
        </div>

        {/* Tab content */}
        <div style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>

          {/* ── RESULTS TAB ── */}
          {rightTab === 'result' && (
            <AnimatePresence mode="wait">
              {results ? (
                <motion.div key="res" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                  style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>

                  {/* TOP: Time + Space cards */}
                  <div style={{ height: `${topPct}%`, display: 'flex', flexShrink: 0, borderBottom: '1px solid var(--border-color)' }}>

                    {/* Time */}
                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 10, padding: 20, borderRight: '1px solid var(--border-color)', background: `radial-gradient(ellipse at center, ${timeStyle.glow} 0%, transparent 68%)` }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                        <Zap size={13} style={{ color: timeStyle.color }} />
                        <span style={{ fontSize: 10, fontFamily: FONT, fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Time Complexity</span>
                      </div>
                      <div style={{ fontSize: 38, fontWeight: 900, fontFamily: FONT_MONO, color: timeStyle.color, textShadow: `0 0 24px ${timeStyle.glow}`, letterSpacing: '-0.02em', textAlign: 'center', lineHeight: 1.05 }}>
                        {results.time_complexity}
                      </div>
                      <span style={{ padding: '3px 12px', borderRadius: 99, background: `${timeStyle.color}18`, border: `1px solid ${timeStyle.color}40`, fontSize: 11, fontFamily: FONT, fontWeight: 700, color: timeStyle.color, letterSpacing: '0.07em' }}>
                        {timeStyle.label}
                      </span>
                      {results.detected_patterns?.some(p => p === 'memoized_recursion' || p === 'tabulation_dp') && (
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'center' }}>
                          {results.detected_patterns.map(p => (
                            (p === 'memoized_recursion' || p === 'tabulation_dp') ? (
                              <span key={p} style={{ fontSize: 10, fontFamily: FONT, fontWeight: 700, padding: '2px 9px', borderRadius: 5, background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.3)', color: '#10b981' }}>
                                {p === 'memoized_recursion' ? 'Memoization' : 'Tabulation DP'}
                              </span>
                            ) : null
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Space */}
                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 10, padding: 20, background: `radial-gradient(ellipse at center, ${spaceStyle.glow} 0%, transparent 68%)` }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                        <Database size={13} style={{ color: spaceStyle.color }} />
                        <span style={{ fontSize: 10, fontFamily: FONT, fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Space Complexity</span>
                      </div>
                      <div style={{ fontSize: 38, fontWeight: 900, fontFamily: FONT_MONO, color: spaceStyle.color, textShadow: `0 0 24px ${spaceStyle.glow}`, letterSpacing: '-0.02em', textAlign: 'center', lineHeight: 1.05 }}>
                        {results.space_complexity}
                      </div>
                      <span style={{ padding: '3px 12px', borderRadius: 99, background: `${spaceStyle.color}18`, border: `1px solid ${spaceStyle.color}40`, fontSize: 11, fontFamily: FONT, fontWeight: 700, color: spaceStyle.color, letterSpacing: '0.07em' }}>
                        {spaceStyle.label}
                      </span>
                      <span style={{ fontSize: 11, fontFamily: FONT, color: 'var(--text-secondary)', textAlign: 'center', maxWidth: 220, lineHeight: 1.6 }}>
                        Confidence: <strong style={{ color: timeStyle.color }}>{results.confidence}%</strong>
                      </span>
                    </div>
                  </div>

                  {/* Vertical split handle */}
                  <div
                    onMouseDown={onVSplitDown}
                    style={{ height: 4, flexShrink: 0, cursor: 'row-resize', background: 'var(--border-color)', transition: 'background 0.12s' }}
                    onMouseEnter={e => { e.currentTarget.style.background = 'rgba(168,85,247,0.6)' }}
                    onMouseLeave={e => { e.currentTarget.style.background = 'var(--border-color)' }}
                  />

                  {/* BOTTOM: Approach & suggestions */}
                  <div style={{ flex: 1, overflow: 'auto', padding: '14px 18px', display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                      <Lightbulb size={13} style={{ color: '#a855f7' }} />
                      <span style={{ fontSize: 11, fontFamily: FONT, fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Approach &amp; Optimization</span>
                    </div>

                    {/* Confidence bar */}
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                        <span style={{ fontSize: 11, fontFamily: FONT, color: 'var(--text-secondary)' }}>Analysis Confidence</span>
                        <span style={{ fontSize: 11, fontFamily: FONT, fontWeight: 700, color: timeStyle.color }}>{results.confidence}%</span>
                      </div>
                      <div style={{ height: 4, borderRadius: 99, background: 'var(--border-color)', overflow: 'hidden' }}>
                        <motion.div
                          initial={{ width: 0 }} animate={{ width: `${results.confidence}%` }} transition={{ duration: 0.7, ease: 'easeOut' }}
                          style={{ height: '100%', borderRadius: 99, background: timeStyle.color }}
                        />
                      </div>
                    </div>

                    {suggestions.map((s, i) => (
                      <motion.div key={i} initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.06 }}
                        style={{ display: 'flex', alignItems: 'flex-start', gap: 9, padding: '9px 11px', borderRadius: 9, background: 'var(--card-bg)', border: '1px solid var(--border-color)' }}>
                        <SuggestionIcon type={s.type} />
                        <span style={{ fontSize: 12, fontFamily: FONT, color: 'var(--text-secondary)', lineHeight: 1.6 }}>{s.text}</span>
                      </motion.div>
                    ))}

                    {results.details && (
                      <div style={{ padding: '9px 12px', borderRadius: 8, background: 'var(--panel-inner-bg)', border: '1px solid var(--border-color)', fontSize: 11, fontFamily: FONT, color: 'var(--text-secondary)', lineHeight: 1.7 }}>
                        {results.details}
                      </div>
                    )}
                  </div>
                </motion.div>

              ) : error ? (
                <motion.div key="err" initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontFamily: FONT, fontSize: 13, fontWeight: 700, color: '#f87171' }}>
                    <AlertTriangle size={14} />
                    {error.type === 'syntax' ? 'Python Compiler Exception' : 'Connection Failure'}
                  </div>
                  <p style={{ fontSize: 12, fontFamily: FONT, color: '#fca5a5', lineHeight: 1.6 }}>{error.message}</p>
                  {error.type === 'syntax' && (
                    <div style={{ background: 'rgba(0,0,0,0.35)', padding: 12, borderRadius: 8, border: '1px solid rgba(248,113,113,0.2)', fontFamily: 'monospace', fontSize: 11 }}>
                      {error.line && <div style={{ color: '#f87171', marginBottom: 5 }}>Line: {error.line} | Column: {error.offset}</div>}
                      {error.text && <pre style={{ color: '#fca5a5', margin: 0, overflowX: 'auto' }}>{error.text.trim()}</pre>}
                    </div>
                  )}
                </motion.div>
              ) : (
                <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                  style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12, padding: 28, textAlign: 'center' }}>
                  <div style={{ padding: 18, borderRadius: 18, background: 'var(--panel-inner-bg)', border: '1px solid var(--border-color)' }}>
                    <Cpu size={30} style={{ color: 'var(--text-secondary)', opacity: 0.4 }} />
                  </div>
                  <p style={{ fontSize: 13, fontFamily: FONT, color: 'var(--text-secondary)', lineHeight: 1.7, maxWidth: 260 }}>
                    Choose a template or write Python code, then press <strong style={{ color: '#a855f7' }}>RUN ANALYZER</strong>.
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          )}

          {/* ── INSIGHTS TAB ── fills full right panel */}
          {rightTab === 'insights' && (
            <div style={{ flex: 1, overflow: 'auto', padding: '18px 20px' }}>
              {results
                ? <InsightsPanel suggestions={results.suggestions} explanation={results.explanation} />
                : <Empty label="Run the analyzer to see Insights." />
              }
            </div>
          )}

          {/* ── AST NODES TAB ── */}
          {rightTab === 'ast' && (
            <div style={{ flex: 1, overflow: 'auto', padding: '18px 20px' }}>
              {results
                ? <ASTViewer astTree={results.ast_tree} />
                : <Empty label="Run the analyzer to see AST nodes." />
              }
            </div>
          )}

          {/* ── CURVES TAB ── */}
          {rightTab === 'curves' && (
            <div style={{ flex: 1, overflow: 'hidden', padding: '18px 20px' }}>
              {results
                ? <ComplexityChart matchedComplexity={results.time_complexity} />
                : <Empty label="Run the analyzer to see Curves." />
              }
            </div>
          )}

        </div>
      </div>

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  )
}

function Empty({ label }) {
  const FONT = "Calibri, 'Calibri Light', system-ui, sans-serif"
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', padding: 32, textAlign: 'center', fontFamily: FONT, fontSize: 13, color: 'var(--text-secondary)' }}>
      {label}
    </div>
  )
}
