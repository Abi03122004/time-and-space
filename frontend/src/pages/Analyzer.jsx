import React from 'react'
import Editor from '@monaco-editor/react'
import { motion, AnimatePresence } from 'framer-motion'
import { ResponsiveContainer, BarChart, Bar, Cell, XAxis, Tooltip } from 'recharts'
import { 
  Play, 
  Code, 
  AlertTriangle, 
  Cpu, 
  Layers, 
  Sparkles, 
  Zap, 
  Lightbulb, 
  HelpCircle,
  GitFork
} from 'lucide-react'

// Import visual component panels
import InsightsPanel from '../components/InsightsPanel'
import ASTViewer from '../components/ASTViewer'
import RecursionTree from '../components/RecursionTree'
import ComplexityChart from '../components/ComplexityChart'

// Mock histograms representing beats scales
const RUNTIME_HISTOGRAM_DATA = [
  { range: '0-5', count: 120 },
  { range: '6-15', count: 340 },
  { range: '16-50', count: 480 },
  { range: '51-150', count: 210 },
  { range: '150-500', count: 90 },
  { range: '500+', count: 40 }
]

const MEMORY_HISTOGRAM_DATA = [
  { range: '13-14', count: 70 },
  { range: '14-14.2', count: 320 },
  { range: '14.3-14.6', count: 610 },
  { range: '14.7-15.0', count: 190 },
  { range: '15.1-16.0', count: 70 },
  { range: '16.0+', count: 30 }
]

// Custom Tooltip for Beats Histograms that respects Light/Dark theme variables
const CustomTooltip = ({ active, payload, total, unit = '' }) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    const percent = ((data.count / total) * 100).toFixed(1);
    return (
      <div 
        className="p-3 rounded-xl shadow-xl font-mono text-[11px] border backdrop-blur-md"
        style={{
          backgroundColor: 'var(--card-bg)',
          borderColor: 'var(--card-border)',
          color: 'var(--text-primary)'
        }}
      >
        <div className="font-bold mb-1.5 text-purple-400">
          Range: {data.range}{unit}
        </div>
        <div className="flex justify-between gap-6 mt-1">
          <span style={{ color: 'var(--text-secondary)' }}>Submissions:</span>
          <span className="font-bold">{data.count}</span>
        </div>
        <div className="flex justify-between gap-6 mt-0.5">
          <span style={{ color: 'var(--text-secondary)' }}>Percentage:</span>
          <span className="font-bold text-emerald-400">{percent}%</span>
        </div>
      </div>
    );
  }
  return null;
};

export default function Analyzer({
  code,
  setCode,
  presets,
  loadPreset,
  analyzing,
  handleAnalyze,
  results,
  error,
  activePanelTab,
  setActivePanelTab,
  theme = 'dark'
}) {
  const resolvedTheme = theme === 'system'
    ? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
    : theme
  const monacoTheme = resolvedTheme === 'light' ? 'vs' : 'vs-dark'
  
  // Helpers to select correct bar in beats distributions
  const getHighlightIndex = (beats) => {
    if (beats > 90) return 0
    if (beats > 80) return 1
    if (beats > 50) return 2
    if (beats > 30) return 3
    if (beats > 10) return 4
    return 5
  }

  // Pre-calculate totals for percentages
  const runtimeTotal = RUNTIME_HISTOGRAM_DATA.reduce((sum, item) => sum + item.count, 0)
  const memoryTotal = MEMORY_HISTOGRAM_DATA.reduce((sum, item) => sum + item.count, 0)

  // Resizable state and ref hooks
  const [leftWidth, setLeftWidth] = React.useState(58) // Left column percentage
  const [editorHeight, setEditorHeight] = React.useState(360) // Monaco editor height in px
  const [panelHeight, setPanelHeight] = React.useState(300) // Tabs panel content height in px
  const [isDesktop, setIsDesktop] = React.useState(true)

  const containerRef = React.useRef(null)
  const isDragging = React.useRef(false)
  const isDraggingEditor = React.useRef(false)
  const isDraggingPanel = React.useRef(false)

  React.useEffect(() => {
    const handleResize = () => {
      setIsDesktop(window.innerWidth >= 1024)
    }
    handleResize()
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  // 1. Column Split Resizer handlers
  const handleMouseDown = (e) => {
    e.preventDefault()
    isDragging.current = true
    document.addEventListener('mousemove', handleMouseMove)
    document.addEventListener('mouseup', handleMouseUp)
  }

  const handleMouseMove = (e) => {
    if (!isDragging.current || !containerRef.current) return
    const containerRect = containerRef.current.getBoundingClientRect()
    const newWidth = ((e.clientX - containerRect.left) / containerRect.width) * 100
    if (newWidth >= 30 && newWidth <= 75) {
      setLeftWidth(newWidth)
    }
  }

  const handleMouseUp = () => {
    isDragging.current = false
    document.removeEventListener('mousemove', handleMouseMove)
    document.removeEventListener('mouseup', handleMouseUp)
  }

  // 2. Editor Height Resizer handlers
  const handleEditorMouseDown = (e) => {
    e.preventDefault()
    isDraggingEditor.current = true
    document.addEventListener('mousemove', handleEditorMouseMove)
    document.addEventListener('mouseup', handleEditorMouseUp)
  }

  const handleEditorMouseMove = (e) => {
    if (!isDraggingEditor.current) return
    const editorWrapper = document.getElementById('monaco-editor-wrapper')
    if (editorWrapper) {
      const rect = editorWrapper.getBoundingClientRect()
      const newHeight = e.clientY - rect.top
      if (newHeight >= 200 && newHeight <= 800) {
        setEditorHeight(newHeight)
      }
    }
  }

  const handleEditorMouseUp = () => {
    isDraggingEditor.current = false
    document.removeEventListener('mousemove', handleEditorMouseMove)
    document.removeEventListener('mouseup', handleEditorMouseUp)
  }

  // 3. Dynamic Tabs Panel Content Height Resizer handlers
  const handlePanelMouseDown = (e) => {
    e.preventDefault()
    isDraggingPanel.current = true
    document.addEventListener('mousemove', handlePanelMouseMove)
    document.addEventListener('mouseup', handlePanelMouseUp)
  }

  const handlePanelMouseMove = (e) => {
    if (!isDraggingPanel.current) return
    const panelWrapper = document.getElementById('interactive-panel-content-wrapper')
    if (panelWrapper) {
      const rect = panelWrapper.getBoundingClientRect()
      const newHeight = e.clientY - rect.top
      if (newHeight >= 150 && newHeight <= 800) {
        setPanelHeight(newHeight)
      }
    }
  }

  const handlePanelMouseUp = () => {
    isDraggingPanel.current = false
    document.removeEventListener('mousemove', handlePanelMouseMove)
    document.removeEventListener('mouseup', handlePanelMouseUp)
  }

  React.useEffect(() => {
    return () => {
      document.removeEventListener('mousemove', handleMouseMove)
      document.removeEventListener('mouseup', handleMouseUp)
      document.removeEventListener('mousemove', handleEditorMouseMove)
      document.removeEventListener('mouseup', handleEditorMouseUp)
      document.removeEventListener('mousemove', handlePanelMouseMove)
      document.removeEventListener('mouseup', handlePanelMouseUp)
    }
  }, [])

  // Bar colors adapting to theme
  const barFillColor = resolvedTheme === 'light' ? '#cbd5e1' : '#334155'
  const runtimeHighlightColor = '#c084fc'
  const memoryHighlightColor = '#22d3ee'

  return (
    <div ref={containerRef} className="flex flex-col lg:flex-row gap-6 lg:gap-8 items-start w-full relative">
      
      {/* LEFT: Monaco Editor & presets */}
      <div 
        className="w-full flex flex-col gap-6"
        style={{ 
          flex: isDesktop ? `0 0 ${leftWidth}%` : '1 1 auto',
          maxWidth: isDesktop ? `${leftWidth}%` : '100%'
        }}
      >
        
        {/* Presets List */}
        <div className="glass-card rounded-2xl p-4 flex flex-col gap-3 shadow-lg border border-[var(--border-color)]">
          <div className="flex items-center gap-2">
            <Code className="w-4 h-4 text-purple-400" />
            <span className="text-xs font-bold font-mono tracking-wider text-slate-500 dark:text-slate-300 uppercase">
              Complexity Templates:
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {Object.keys(presets).map((key) => (
              <button
                key={key}
                onClick={() => loadPreset(key)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/5 text-xs font-mono text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:border-purple-500/40 bg-slate-100 dark:bg-slate-900/60 hover:bg-slate-200 dark:hover:bg-slate-900/90 transition-all duration-200 cursor-pointer shadow-sm"
              >
                {presets[key].name}
              </button>
            ))}
          </div>
        </div>

        {/* Monaco Container */}
        <div className="glass-card rounded-2xl overflow-hidden shadow-2xl flex flex-col border border-[var(--border-color)]">
          <div className="bg-slate-100 dark:bg-slate-900/80 border-b border-[var(--border-color)] px-4 py-3 flex justify-between items-center">
            <div className="flex items-center gap-2">
              <div className="flex gap-1.5">
                <span className="w-3 h-3 rounded-full bg-red-500/40 border border-red-500/20"></span>
                <span className="w-3 h-3 rounded-full bg-yellow-500/40 border border-yellow-500/20"></span>
                <span className="w-3 h-3 rounded-full bg-green-500/40 border border-green-500/20"></span>
              </div>
              <span className="text-xs font-mono text-slate-700 dark:text-slate-300 ml-4 bg-slate-200 dark:bg-slate-950/80 border border-[var(--border-color)] px-2.5 py-0.5 rounded-md">
                solution.py
              </span>
            </div>
            <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400 tracking-wider">PYTHON 3</span>
          </div>

          {/* Resizable Monaco Wrapper */}
          <div 
            id="monaco-editor-wrapper" 
            style={{ height: `${editorHeight}px` }} 
            className="relative bg-[#1e1e1e] p-2"
          >
            <Editor
              height="100%"
              language="python"
              theme={monacoTheme}
              value={code}
              onChange={(val) => setCode(val || '')}
              options={{
                fontSize: 14,
                fontFamily: "'Fira Code', 'JetBrains Mono', monospace",
                minimap: { enabled: false },
                automaticLayout: true,
                padding: { top: 8, bottom: 8 },
                lineNumbersMinChars: 3,
                scrollBeyondLastLine: false,
                tabSize: 4
              }}
            />
          </div>

          <div className="p-4 bg-slate-100 dark:bg-slate-900/50 flex justify-between items-center border-t border-[var(--border-color)]">
            <span className="text-[11px] text-slate-400 font-mono flex items-center gap-1.5">
              <HelpCircle className="w-3.5 h-3.5 text-slate-500" />
              Analyze semantic AST complexity paths
            </span>
            
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={handleAnalyze}
              disabled={analyzing}
              className={`px-6 py-2.5 rounded-xl flex items-center gap-2 font-mono text-xs font-bold tracking-wider border cursor-pointer transition-all duration-300 ${
                analyzing 
                  ? 'bg-slate-800 border-slate-700 text-slate-500 cursor-not-allowed'
                  : 'bg-gradient-to-r from-purple-500/10 to-blue-500/10 hover:from-purple-500 hover:to-blue-500 hover:text-slate-950 text-purple-400 border-purple-500/40 hover:border-purple-400 hover:shadow-lg hover:shadow-purple-500/15'
              }`}
            >
              {analyzing ? (
                <>
                  <div className="w-4 h-4 border-2 border-purple-500 border-t-transparent rounded-full animate-spin"></div>
                  ANALYZING AST...
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 fill-current" />
                  RUN ANALYZER
                </>
              )}
            </motion.button>
          </div>

          {/* Monaco Editor Bottom Resizer Handle */}
          <div 
            onMouseDown={handleEditorMouseDown}
            className="w-full h-1.5 hover:h-2 hover:bg-purple-500/60 bg-slate-200/50 dark:bg-white/5 hover:shadow-[0_0_15px_rgba(168,85,247,0.5)] cursor-row-resize transition-all relative group flex items-center justify-center"
            title="Drag vertically to resize Editor"
          >
            <div className="w-12 h-1 rounded-full bg-slate-400/30 group-hover:bg-purple-400 transition-colors" />
          </div>
        </div>

      </div>

      {/* Vertical Columns Split Resizer Handle (Desktop only) */}
      <div 
        onMouseDown={handleMouseDown}
        className="hidden lg:block w-1.5 hover:w-2.5 hover:bg-purple-500/60 bg-slate-200/40 dark:bg-white/5 hover:shadow-[0_0_15px_rgba(168,85,247,0.5)] cursor-col-resize transition-all self-stretch rounded-full mx-[-3px] z-10 relative group"
        title="Drag horizontally to resize columns"
      >
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-5 h-10 rounded-full bg-slate-800 border border-slate-700/50 flex flex-col items-center justify-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity shadow-md pointer-events-none">
          <div className="w-0.5 h-3 bg-purple-400 rounded-full" />
          <div className="w-0.5 h-3 bg-purple-400 rounded-full" />
        </div>
      </div>

      {/* RIGHT: Stats and Visual tab views */}
      <div 
        className="w-full flex flex-col gap-6 flex-1"
        style={{
          maxWidth: isDesktop ? `${100 - leftWidth - 2}%` : '100%'
        }}
      >
        
        <AnimatePresence mode="wait">
          {results ? (
            <motion.div
              key="analyzer-results"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              className="flex flex-col gap-6 w-full"
            >
              {/* Complexity Summary Cards */}
              <div className="glass-card rounded-2xl p-4 border border-white/5 flex flex-col gap-4 shadow-md">
                <div className="flex items-center gap-2 border-b border-white/5 pb-2">
                  <Zap className="w-4 h-4 text-purple-400" />
                  <span className="text-[10px] font-bold font-mono tracking-widest text-slate-400 uppercase">
                    Asymptotic Complexity Ratings
                  </span>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-3 bg-slate-900/40 rounded-xl border border-white/5 text-center">
                    <span className="text-[9px] font-mono text-slate-500 block mb-1 uppercase">Time Complexity</span>
                    <span className="text-xl font-extrabold font-mono text-rose-400 glow-text-red">
                      {results.time_complexity}
                    </span>
                  </div>
                  <div className="p-3 bg-slate-900/40 rounded-xl border border-white/5 text-center">
                    <span className="text-[9px] font-mono text-slate-500 block mb-1 uppercase">Space Complexity</span>
                    <span className="text-xl font-extrabold font-mono text-cyan-400 glow-text-blue">
                      {results.space_complexity}
                    </span>
                  </div>
                </div>

                {results.detected_patterns && (
                  <div className="flex flex-wrap gap-2 justify-center">
                    {results.detected_patterns.map((pat) => {
                      if (pat === 'memoized_recursion') {
                        return (
                          <span key={pat} className="text-[10px] font-mono font-bold tracking-wider px-2.5 py-1 rounded-md bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 shadow-sm animate-pulse">
                            Memoized Recursion Detected
                          </span>
                        )
                      }
                      if (pat === 'tabulation_dp') {
                        return (
                          <span key={pat} className="text-[10px] font-mono font-bold tracking-wider px-2.5 py-1 rounded-md bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 shadow-sm animate-pulse">
                            Dynamic Programming Optimization Applied
                          </span>
                        )
                      }
                      return null;
                    })}
                  </div>
                )}

                <div className="text-[11px] font-mono text-slate-400 text-center px-1">
                  {results.details}
                </div>
              </div>

              {/* LeetCode Beats Panel */}
              <div className="glass-card rounded-2xl p-4 border border-white/5 flex flex-col gap-4 shadow-md">
                <div className="flex items-center gap-2 border-b border-white/5 pb-2">
                  <Cpu className="w-4 h-4 text-purple-400" />
                  <span className="text-[10px] font-bold font-mono tracking-widest text-slate-400 uppercase">
                    Estimated Benchbeats
                  </span>
                </div>
                
                {/* Runtimebeats with Hover Effects & Custom Tooltip */}
                <div className="flex flex-col gap-1.5">
                  <div className="flex justify-between items-baseline font-mono text-xs">
                    <span className="text-slate-400">Runtime: {results.runtime}</span>
                    <span className="text-emerald-400 font-semibold">Beats {results.runtime_beats}%</span>
                  </div>
                  <div className="h-12 w-full mt-1">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={RUNTIME_HISTOGRAM_DATA}>
                        <XAxis dataKey="range" hide />
                        <Tooltip 
                          content={<CustomTooltip total={runtimeTotal} unit=" ms" />}
                          cursor={{ fill: 'rgba(255,255,255,0.05)', radius: 6 }}
                        />
                        <Bar dataKey="count" cursor="pointer">
                          {RUNTIME_HISTOGRAM_DATA.map((entry, index) => (
                            <Cell 
                              key={`cell-${index}`}
                              fill={index === getHighlightIndex(results.runtime_beats) ? runtimeHighlightColor : barFillColor}
                              fillOpacity={index === getHighlightIndex(results.runtime_beats) ? 0.95 : 0.4}
                              className="hover:fill-purple-400 hover:fill-opacity-100 transition-all duration-200"
                            />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
                
                {/* Memorybeats with Hover Effects & Custom Tooltip */}
                <div className="flex flex-col gap-1.5 mt-2">
                  <div className="flex justify-between items-baseline font-mono text-xs">
                    <span className="text-slate-400">Memory: {results.memory}</span>
                    <span className="text-cyan-400 font-semibold">Beats {results.memory_beats}%</span>
                  </div>
                  <div className="h-12 w-full mt-1">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={MEMORY_HISTOGRAM_DATA}>
                        <XAxis dataKey="range" hide />
                        <Tooltip 
                          content={<CustomTooltip total={memoryTotal} unit=" MB" />}
                          cursor={{ fill: 'rgba(255,255,255,0.05)', radius: 6 }}
                        />
                        <Bar dataKey="count" cursor="pointer">
                          {MEMORY_HISTOGRAM_DATA.map((entry, index) => (
                            <Cell 
                              key={`cell-${index}`}
                              fill={index === getHighlightIndex(results.memory_beats) ? memoryHighlightColor : barFillColor}
                              fillOpacity={index === getHighlightIndex(results.memory_beats) ? 0.95 : 0.4}
                              className="hover:fill-cyan-400 hover:fill-opacity-100 transition-all duration-200"
                            />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {/* Dynamic Interactive tab panels */}
              <div 
                id="interactive-panel-wrapper"
                className="glass-card rounded-2xl p-4 border border-white/5 flex flex-col gap-4 shadow-md overflow-hidden"
              >
                
                {/* Sub-tab Navigation */}
                <div className="flex border-b border-white/5 pb-2 gap-1 overflow-x-auto">
                  {[
                    { id: 'insights', label: 'Insights', icon: Lightbulb },
                    { id: 'ast', label: 'AST Node', icon: GitFork },
                    { id: 'recursion', label: 'Call Stack', icon: Layers, hidden: !results.recursion_tree },
                    { id: 'curves', label: 'Curves', icon: Sparkles }
                  ].map((tab) => {
                    if (tab.hidden) return null
                    const TabIcon = tab.icon
                    const isTabActive = activePanelTab === tab.id

                    return (
                      <button
                        key={tab.id}
                        onClick={() => setActivePanelTab(tab.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold tracking-wide flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 ${
                          isTabActive 
                            ? 'bg-purple-500/15 border border-purple-500/30 text-purple-400'
                            : 'border border-transparent text-slate-500 hover:text-slate-300'
                        }`}
                      >
                        <TabIcon className="w-3.5 h-3.5" />
                        {tab.label}
                      </button>
                    )
                  })}
                </div>

                {/* Resizable Sub-tab content */}
                <div 
                  id="interactive-panel-content-wrapper"
                  className="mt-1 overflow-y-auto pr-1"
                  style={{ height: `${panelHeight}px` }}
                >
                  {activePanelTab === 'insights' && (
                    <InsightsPanel 
                      suggestions={results.suggestions} 
                      explanation={results.explanation} 
                    />
                  )}
                  {activePanelTab === 'ast' && (
                    <ASTViewer astTree={results.ast_tree} />
                  )}
                  {activePanelTab === 'recursion' && (
                    <RecursionTree recursionTree={results.recursion_tree} />
                  )}
                  {activePanelTab === 'curves' && (
                    <ComplexityChart matchedComplexity={results.time_complexity} />
                  )}
                </div>

                {/* Panel Vertical Resizer Handle */}
                <div 
                  onMouseDown={handlePanelMouseDown}
                  className="w-full h-1.5 hover:h-2 hover:bg-purple-500/60 bg-slate-200/50 dark:bg-white/5 hover:shadow-[0_0_15px_rgba(168,85,247,0.5)] cursor-row-resize transition-all relative group flex items-center justify-center"
                  title="Drag vertically to resize Panel content"
                >
                  <div className="w-12 h-1 rounded-full bg-slate-400/30 group-hover:bg-purple-400 transition-colors" />
                </div>

              </div>

            </motion.div>
          ) : error ? (
            <motion.div
              key="analyzer-error"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              className="glass-card rounded-2xl p-5 border-red-500/20 text-red-400 shadow-xl w-full"
            >
              <div className="flex items-center gap-2 font-bold uppercase tracking-wider text-xs border-b border-red-500/10 pb-3 mb-3">
                <AlertTriangle className="w-4 h-4 text-red-500" />
                {error.type === 'syntax' ? 'Python Compiler Exception' : 'Connection Failure'}
              </div>
              <p className="text-xs font-mono leading-relaxed text-red-300 font-semibold">{error.message}</p>
              
              {error.type === 'syntax' && (
                <div className="mt-3 bg-black/60 p-3 rounded-lg border border-red-500/10 font-mono text-[10px] space-y-1.5 leading-relaxed">
                  {error.line && <div><span className="text-red-400 font-bold">Line:</span> {error.line} | <span className="text-red-400 font-bold">Column:</span> {error.offset}</div>}
                  {error.text && (
                    <pre className="bg-slate-950 p-2 rounded text-red-300 border border-black overflow-x-auto whitespace-pre font-mono">
                      <code>{error.text.trim()}</code>
                    </pre>
                  )}
                </div>
              )}
            </motion.div>
          ) : (
            <div className="glass-card rounded-2xl p-10 text-center text-slate-500 font-mono text-xs border border-white/5 shadow-inner w-full">
              Load an algorithms template and press "Run Analyzer" to evaluate its Big-O performance cards.
            </div>
          )}
        </AnimatePresence>

      </div>

    </div>
  )
}
