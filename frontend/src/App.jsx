import React, { useState, useEffect } from 'react'
import axios from 'axios'
import Navbar from './components/Navbar'
import Sidebar from './components/Sidebar'

// Page Components
import Dashboard from './pages/Dashboard'
import Analyzer from './pages/Analyzer'
import Benchmark from './pages/Benchmark'

const BACKEND_URL = 'http://localhost:8000'

const PRESETS = {
  constant: {
    name: 'Constant O(1)',
    description: 'Constant time lookup operations',
    code: `# O(1) Complexity Example
def lookup_value(data_dict, key):
    # Constant-time dictionary lookup
    if key in data_dict:
        return data_dict[key]
    return None
`
  },
  logarithmic: {
    name: 'Logarithmic O(log n)',
    description: 'While loops reducing search space logarithmically',
    code: `# O(log n) Complexity Example
while n > 1:
    n //= 2
`
  },
  linear: {
    name: 'Linear O(n)',
    description: 'Single traversal loops',
    code: `# O(n) Complexity Example
def find_max(numbers):
    max_val = numbers[0]
    for num in numbers:
        if num > max_val:
            max_val = num
    return max_val
`
  },
  nlogn: {
    name: 'Linearithmic O(n log n)',
    description: 'Recursive divide and conquer divisions',
    code: `# O(n log n) Complexity Example
def split(n):
    if n <= 2:
        return
    split(n // 2)
    split(n // 2)
`
  },
  quadratic: {
    name: 'Quadratic O(n²)',
    description: 'Double nested loop traversals',
    code: `# O(n²) Complexity Example
for i in range(n):
    for j in range(n):
        print(i, j)
`
  },
  exponential: {
    name: 'Exponential O(2^n)',
    description: 'Branching recursion calls',
    code: `# O(2^n) Complexity Example
def fibonacci(n):
    if n <= 1:
        return n
    return fibonacci(n - 1) + fibonacci(n - 2)
`
  },
  syntax_error: {
    name: 'Syntax Error',
    description: 'Broken python code structure',
    code: `# Syntax Error Example
def broken_loop(n)
    for i in range(n)
    print(i)
`
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState('analyzer')
  const [code, setCode] = useState(PRESETS.quadratic.code)
  const [analyzing, setAnalyzing] = useState(false)
  const [error, setError] = useState(null)
  
  // Complexity results state
  const [results, setResults] = useState(null)
  
  // SQLite histories
  const [historyList, setHistoryList] = useState([])
  
  // Right side tab active state
  const [activePanelTab, setActivePanelTab] = useState('insights')

  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('theme') || 'system'
  })

  useEffect(() => {
    const root = document.documentElement
    const applyTheme = (t) => {
      root.classList.remove('dark', 'light')
      if (t === 'system') {
        const systemTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
        root.classList.add(systemTheme)
      } else {
        root.classList.add(t)
      }
    }
    
    applyTheme(theme)
    localStorage.setItem('theme', theme)
    
    if (theme === 'system') {
      const media = window.matchMedia('(prefers-color-scheme: dark)')
      const listener = () => applyTheme('system')
      media.addEventListener('change', listener)
      return () => media.removeEventListener('change', listener)
    }
  }, [theme])

  // Fetch SQLite history runs
  const fetchHistory = async () => {
    try {
      const res = await axios.get(`${BACKEND_URL}/history`)
      setHistoryList(res.data || [])
    } catch (err) {
      console.error('Error fetching SQLite histories:', err)
    }
  }

  // Load history on mount
  useEffect(() => {
    fetchHistory()
  }, [])

  // Analyze runner logic
  const triggerAnalysis = async (codeContent) => {
    setAnalyzing(true)
    setError(null)
    setResults(null)

    try {
      const response = await axios.post(`${BACKEND_URL}/analyze`, { code: codeContent })
      const data = response.data

      if (data.success) {
        // Map mock execution beats stats to fit current complexity context
        const beats = getBeatsEstimates(data.time_complexity)
        
        setResults({
          time_complexity: data.time_complexity,
          space_complexity: data.space_complexity,
          confidence: data.confidence,
          details: data.details,
          suggestions: data.suggestions,
          ast_tree: data.ast_tree,
          recursion_tree: data.recursion_tree,
          explanation: data.explanation,
          ...beats
        })
        
        // Refresh history log list
        fetchHistory()
      } else {
        setError({
          type: 'syntax',
          message: data.message,
          line: data.line,
          offset: data.offset,
          text: data.text
        })
      }
    } catch (err) {
      console.error(err)
      setError({
        type: 'network',
        message: 'Could not communicate with the Python AST API server. Please check the backend console.'
      })
    } finally {
      setAnalyzing(false)
    }
  }

  const handleAnalyze = () => {
    triggerAnalysis(code)
  }

  // Preset loader helper
  const loadPreset = (key) => {
    setCode(PRESETS[key].code)
    setError(null)
    setResults(null)
  }

  // Select a database report run
  const handleSelectRecord = (record) => {
    setCode(record.code)
    setActiveTab('analyzer')
    triggerAnalysis(record.code)
  }

  // Delete a history entry
  const handleDeleteRecord = async (recordId) => {
    try {
      await axios.delete(`${BACKEND_URL}/history/${recordId}`)
      fetchHistory()
    } catch (err) {
      console.error('Failed to delete history record:', err)
    }
  }

  // Performance beats generator mapping
  const getBeatsEstimates = (complexityClass) => {
    if (complexityClass.includes('O(1)')) {
      return {
        runtime: '0 ms',
        runtime_beats: 99.8,
        memory: '14.1 MB',
        memory_beats: 98.2
      }
    } else if (complexityClass.includes('log n') && !complexityClass.includes('n')) {
      return {
        runtime: '1 ms',
        runtime_beats: 94.6,
        memory: '14.3 MB',
        memory_beats: 89.4
      }
    } else if (complexityClass.includes('O(n)') && !complexityClass.includes('log')) {
      return {
        runtime: '4 ms',
        runtime_beats: 88.5,
        memory: '14.6 MB',
        memory_beats: 82.1
      }
    } else if (complexityClass.includes('n log n')) {
      return {
        runtime: '12 ms',
        runtime_beats: 76.3,
        memory: '14.9 MB',
        memory_beats: 71.5
      }
    } else if (complexityClass.includes('O(n²)')) {
      return {
        runtime: '112 ms',
        runtime_beats: 41.7,
        memory: '15.2 MB',
        memory_beats: 51.2
      }
    } else if (complexityClass.includes('2^n')) {
      return {
        runtime: '1240 ms',
        runtime_beats: 1.8,
        memory: '18.4 MB',
        memory_beats: 12.6
      }
    } else {
      return {
        runtime: '240 ms',
        runtime_beats: 24.5,
        memory: '16.1 MB',
        memory_beats: 38.4
      }
    }
  }

  return (
    <div className="min-h-screen bg-grid-pattern pb-12 font-sans text-slate-100 select-none selection:bg-purple-900/60 selection:text-purple-300">
      
      {/* Top Navbar */}
      <Navbar theme={theme} setTheme={setTheme} />

      {/* Main Layout Workspace Grid */}
      <main className="max-w-7xl mx-auto px-6 mt-8">
        <div className="flex flex-col lg:flex-row gap-8 items-start">
          
          {/* Side Tabs controller */}
          <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />

          {/* Active Panel View */}
          <div className="flex-1 w-full">
            {activeTab === 'dashboard' && (
              <Dashboard 
                historyList={historyList} 
                onSelectRecord={handleSelectRecord} 
                onDeleteRecord={handleDeleteRecord} 
              />
            )}
            
            {activeTab === 'analyzer' && (
              <Analyzer 
                code={code}
                setCode={setCode}
                presets={PRESETS}
                loadPreset={loadPreset}
                analyzing={analyzing}
                handleAnalyze={handleAnalyze}
                results={results}
                error={error}
                activePanelTab={activePanelTab}
                setActivePanelTab={setActivePanelTab}
                theme={theme}
              />
            )}
            
            {activeTab === 'benchmark' && (
              <Benchmark 
                code={code} 
                complexityClass={results ? results.time_complexity : 'O(n)'} 
              />
            )}
          </div>

        </div>
      </main>

    </div>
  )
}
