import React, { useState } from 'react'
import axios from 'axios'
import { motion } from 'framer-motion'
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, Legend } from 'recharts'
import { Activity, Play, AlertTriangle, CheckCircle, Clock } from 'lucide-react'

const BACKEND_URL = 'http://localhost:8000'

export default function SandboxPanel({ code, complexityClass = 'O(n)' }) {
  const [running, setRunning] = useState(false)
  const [results, setResults] = useState(null)
  const [error, setError] = useState(null)

  const handleBenchmark = async () => {
    setRunning(true)
    setError(null)
    setResults(null)

    try {
      const response = await axios.post(`${BACKEND_URL}/benchmark`, { code })
      const data = response.data

      if (data.success) {
        // Map points and merge normalized theoretical curve for dual Y-axis
        const points = data.points
        const chartData = points.map((p) => {
          const n = p.n
          let theoretical = 1
          
          if (complexityClass.includes('log n') && complexityClass.includes('n')) {
            theoretical = n * Math.log2(n)
          } else if (complexityClass.includes('log n')) {
            theoretical = Math.log2(n)
          } else if (complexityClass.includes('n²')) {
            theoretical = n * n
          } else if (complexityClass.includes('n³')) {
            theoretical = n * n * n
          } else if (complexityClass.includes('2^n')) {
            theoretical = Math.pow(2, Math.min(n, 12)) // capped to prevent overflow
          } else if (complexityClass.includes('n')) {
            theoretical = n
          } else {
            theoretical = 1 // O(1)
          }

          return {
            name: `N=${n}`,
            'Empirical (ms)': p.runtime_ms,
            'Theoretical Growth': parseFloat(theoretical.toFixed(2)),
            n: n
          }
        })

        setResults({
          points: points,
          chartData: chartData,
          timeoutHalted: data.timeout_halted,
          errorMessage: data.error_message
        })
      } else {
        setError(data.error_message || 'Sandbox compilation execution failed.')
      }
    } catch (err) {
      console.error(err)
      const errorMsg = err.response?.data?.message || err.response?.data?.detail || err.message || 'Could not connect to the sandboxed runner environment. Check that the backend is online.'
      setError(errorMsg)
    } finally {
      setRunning(false)
    }
  }

  return (
    <div className="glass-card rounded-2xl p-5 shadow-lg border border-white/5 flex flex-col gap-6">
      
      {/* Panel Header */}
      <div className="flex justify-between items-center border-b border-white/5 pb-3">
        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4 text-purple-400" />
          <span className="text-xs font-bold font-mono tracking-widest text-slate-300 uppercase">
            Performance Sandbox Bench
          </span>
        </div>
        <button
          onClick={handleBenchmark}
          disabled={running || !code}
          className={`px-5 py-2 rounded-xl flex items-center gap-2 font-mono text-xs font-bold border transition-all duration-300 cursor-pointer ${
            running
              ? 'bg-slate-800 border-slate-700 text-slate-500 cursor-not-allowed'
              : 'bg-gradient-to-r from-purple-500/10 to-blue-500/10 hover:from-purple-500 hover:to-blue-500 hover:text-slate-950 text-purple-400 border-purple-500/40 hover:shadow-lg'
          }`}
        >
          {running ? (
            <>
              <div className="w-3.5 h-3.5 border-2 border-purple-500 border-t-transparent rounded-full animate-spin"></div>
              BENCHMARKING...
            </>
          ) : (
            <>
              <Play className="w-3 h-3 fill-current" />
              RUN BENCHMARK
            </>
          )}
        </button>
      </div>

      {/* Execution Alert / Status */}
      {!results && !error && !running && (
        <div className="text-center py-10 bg-slate-950/40 border border-dashed border-white/5 rounded-xl text-slate-500 font-mono text-xs">
          Click "Run Benchmark" to execute this code inside isolated subprocess bounds across N=[10, 50, 100, 200, 500].
        </div>
      )}

      {error && (
        <div className="p-4 rounded-xl bg-red-950/30 border border-red-500/20 text-red-400 flex gap-3 text-xs leading-relaxed font-mono">
          <AlertTriangle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
          <div>
            <div className="font-bold uppercase tracking-wider mb-1">Sandbox Execution Fault</div>
            {error}
          </div>
        </div>
      )}

      {/* Results grid */}
      {results && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Table list of points */}
          <div className="lg:col-span-5 flex flex-col gap-4">
            <div className="bg-slate-950/60 border border-white/5 rounded-xl p-3.5 flex flex-col gap-3">
              <div className="text-[10px] font-bold font-mono tracking-widest text-slate-400 uppercase flex justify-between">
                <span>Empirical Measurements</span>
                <span className="text-purple-400 lowercase">{complexityClass}</span>
              </div>
              
              <div className="flex flex-col gap-2 font-mono text-xs">
                {results.points.map((p, idx) => (
                  <div key={idx} className="flex justify-between items-center bg-slate-900/60 p-2.5 rounded border border-white/5">
                    <span className="text-slate-400 font-semibold">N = {p.n}</span>
                    <div className="flex items-center gap-3">
                      <span className="text-slate-200">{p.runtime_ms} ms</span>
                      <Clock className="w-3.5 h-3.5 text-slate-600" />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {results.timeoutHalted && (
              <div className="p-3.5 rounded-xl bg-amber-950/20 border border-amber-500/20 text-amber-400 flex gap-2.5 text-xs font-mono leading-normal">
                <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold block mb-0.5">Benchmark Halted Prematurely</span>
                  {results.errorMessage}
                </div>
              </div>
            )}

            {!results.timeoutHalted && (
              <div className="p-3.5 rounded-xl bg-emerald-950/20 border border-emerald-500/25 text-emerald-400 flex gap-2.5 text-xs font-mono">
                <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0" />
                <div>Completed successfully within the 1.5s timeout.</div>
              </div>
            )}
          </div>

          {/* Graph view */}
          <div className="lg:col-span-7 bg-slate-950/40 border border-white/5 rounded-xl p-4 flex flex-col gap-3">
            <span className="text-[10px] font-bold font-mono tracking-widest text-slate-400 uppercase">
              Sandbox Curve vs Theory (Dual Y-Axis)
            </span>
            
            <div className="w-full h-56 mt-2">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={results.chartData} margin={{ top: 10, right: -15, left: -25, bottom: 5 }}>
                  <XAxis 
                    dataKey="name" 
                    stroke="#475569" 
                    fontSize={9} 
                    fontFamily="monospace"
                    tickLine={false}
                  />
                  <YAxis 
                    yAxisId="left"
                    stroke="#8b5cf6" 
                    fontSize={9} 
                    fontFamily="monospace"
                    tickLine={false}
                  />
                  <YAxis 
                    yAxisId="right"
                    orientation="right"
                    stroke="#10b981" 
                    fontSize={9} 
                    fontFamily="monospace"
                    tickLine={false}
                  />
                  <Tooltip 
                    contentStyle={{ 
                      background: 'var(--card-bg)', 
                      border: '1px solid var(--card-border)', 
                      fontSize: 10, 
                      fontFamily: 'monospace', 
                      borderRadius: '8px',
                      backdropFilter: 'blur(8px)'
                    }}
                    itemStyle={{
                      color: 'var(--text-primary)'
                    }}
                    labelStyle={{
                      color: 'var(--text-secondary)',
                      fontWeight: 'bold'
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: 9, fontFamily: 'monospace' }} />
                  
                  <Line 
                    yAxisId="left"
                    type="monotone" 
                    dataKey="Empirical (ms)" 
                    stroke="#8b5cf6" 
                    strokeWidth={3} 
                    dot={{ r: 4, fill: '#8b5cf6' }}
                  />
                  <Line 
                    yAxisId="right"
                    type="monotone" 
                    dataKey="Theoretical Growth" 
                    stroke="#10b981" 
                    strokeWidth={2} 
                    strokeDasharray="4 4"
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

        </div>
      )}

    </div>
  )
}
