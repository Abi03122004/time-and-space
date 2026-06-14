import React, { useState, useEffect } from 'react'
import axios from 'axios'
import Navbar from './components/Navbar'
import Sidebar from './components/Sidebar'
import Dashboard from './pages/Dashboard'
import Analyzer from './pages/Analyzer'
import Benchmark from './pages/Benchmark'

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:8000'

const PRESETS = {
  constant: {
    name: 'Constant O(1)',
    code: `# O(1) Complexity Example\ndef lookup_value(data_dict, key):\n    if key in data_dict:\n        return data_dict[key]\n    return None\n`
  },
  logarithmic: {
    name: 'Logarithmic O(log n)',
    code: `# O(log n) Complexity Example\nwhile n > 1:\n    n //= 2\n`
  },
  linear: {
    name: 'Linear O(n)',
    code: `# O(n) Complexity Example\ndef find_max(numbers):\n    max_val = numbers[0]\n    for num in numbers:\n        if num > max_val:\n            max_val = num\n    return max_val\n`
  },
  nlogn: {
    name: 'Linearithmic O(n log n)',
    code: `# O(n log n) Complexity Example\ndef split(n):\n    if n <= 2:\n        return\n    split(n // 2)\n    split(n // 2)\n`
  },
  quadratic: {
    name: 'Quadratic O(n²)',
    code: `# O(n²) Complexity Example\nfor i in range(n):\n    for j in range(n):\n        print(i, j)\n`
  },
  exponential: {
    name: 'Exponential O(2^n)',
    code: `# O(2^n) Complexity Example\ndef fibonacci(n):\n    if n <= 1:\n        return n\n    return fibonacci(n - 1) + fibonacci(n - 2)\n`
  },
  syntax_error: {
    name: 'Syntax Error',
    code: `# Syntax Error Example\ndef broken_loop(n)\n    for i in range(n)\n    print(i)\n`
  }
}

export default function App() {
  const [activeTab, setActiveTab]     = useState('analyzer')
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [code, setCode]               = useState(PRESETS.quadratic.code)
  const [analyzing, setAnalyzing]     = useState(false)
  const [error, setError]             = useState(null)
  const [results, setResults]         = useState(null)
  const [historyList, setHistoryList] = useState([])
  const [theme, setTheme]             = useState(() => localStorage.getItem('theme') || 'dark')

  // Theme
  useEffect(() => {
    const root = document.documentElement
    const apply = (t) => {
      root.classList.remove('dark', 'light')
      const resolved = t === 'system'
        ? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
        : t
      root.classList.add(resolved)
    }
    apply(theme)
    localStorage.setItem('theme', theme)
    if (theme === 'system') {
      const m = window.matchMedia('(prefers-color-scheme: dark)')
      const h = () => apply('system')
      m.addEventListener('change', h)
      return () => m.removeEventListener('change', h)
    }
  }, [theme])

  // History
  const fetchHistory = async () => {
    try { const res = await axios.get(`${BACKEND_URL}/history`); setHistoryList(res.data || []) } catch {}
  }
  useEffect(() => { fetchHistory() }, [])

  const getBeatsEstimates = (c = '') => {
    if (c.includes('O(1)'))                           return { runtime: '0 ms',    runtime_beats: 99.8, memory: '14.1 MB', memory_beats: 98.2 }
    if (c.includes('log n') && !c.includes('n log'))  return { runtime: '1 ms',    runtime_beats: 94.6, memory: '14.3 MB', memory_beats: 89.4 }
    if (c.includes('O(n)') && !c.includes('log'))     return { runtime: '4 ms',    runtime_beats: 88.5, memory: '14.6 MB', memory_beats: 82.1 }
    if (c.includes('n log n'))                        return { runtime: '12 ms',   runtime_beats: 76.3, memory: '14.9 MB', memory_beats: 71.5 }
    if (c.includes('n²') || c.includes('n^2'))        return { runtime: '112 ms',  runtime_beats: 41.7, memory: '15.2 MB', memory_beats: 51.2 }
    if (c.includes('2^n'))                            return { runtime: '1240 ms', runtime_beats: 1.8,  memory: '18.4 MB', memory_beats: 12.6 }
    return                                                   { runtime: '240 ms',  runtime_beats: 24.5, memory: '16.1 MB', memory_beats: 38.4 }
  }

  const triggerAnalysis = async (codeContent) => {
    setAnalyzing(true); setError(null); setResults(null)
    try {
      const res = await axios.post(`${BACKEND_URL}/analyze`, { code: codeContent })
      if (res.data.success) { setResults({ ...res.data, ...getBeatsEstimates(res.data.time_complexity) }); fetchHistory() }
      else setError({ type: 'syntax', message: res.data.message, line: res.data.line, offset: res.data.offset, text: res.data.text })
    } catch { setError({ type: 'network', message: 'Could not reach the Python AST API. Check the backend console.' }) }
    finally { setAnalyzing(false) }
  }

  const handleAnalyze      = () => triggerAnalysis(code)
  const loadPreset         = (key) => { setCode(PRESETS[key].code); setError(null); setResults(null) }
  const handleSelectRecord = (rec) => { setCode(rec.code); setActiveTab('analyzer'); triggerAnalysis(rec.code) }
  const handleDeleteRecord = async (id) => { try { await axios.delete(`${BACKEND_URL}/history/${id}`); fetchHistory() } catch {} }

  return (
    <div style={{
      height: '100vh',
      background: 'var(--bg-primary)',
      color: 'var(--text-primary)',
      fontFamily: "Calibri, 'Calibri Light', system-ui, sans-serif",
      display: 'flex', flexDirection: 'column',
      overflow: 'hidden',
    }}>
      <Navbar theme={theme} setTheme={setTheme} sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />

      <div style={{ display: 'flex', flex: 1, height: 'calc(100vh - 52px)', overflow: 'hidden' }}>

        {/* Collapsible sidebar */}
        <div style={{ display: 'flex', flexDirection: 'column', padding: sidebarOpen ? '12px 0 12px 12px' : 0, transition: 'padding 0.25s', flexShrink: 0 }}>
          <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} isOpen={sidebarOpen} />
        </div>

        {/* Main content */}
        <main style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>

          {activeTab === 'dashboard' && (
            <div style={{ flex: 1, overflowY: 'auto', padding: '20px' }}>
              <Dashboard historyList={historyList} onSelectRecord={handleSelectRecord} onDeleteRecord={handleDeleteRecord} />
            </div>
          )}

          {activeTab === 'analyzer' && (
            <Analyzer
              code={code} setCode={setCode}
              presets={PRESETS} loadPreset={loadPreset}
              analyzing={analyzing} handleAnalyze={handleAnalyze}
              results={results} error={error}
              theme={theme}
            />
          )}

          {activeTab === 'benchmark' && (
            <div style={{ flex: 1, overflowY: 'auto', padding: '20px' }}>
              <Benchmark code={code} complexityClass={results ? results.time_complexity : 'O(n)'} />
            </div>
          )}

        </main>
      </div>
    </div>
  )
}
