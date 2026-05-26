import React from 'react'
import { motion } from 'framer-motion'
import { BarChart3, Award, FileCode, TrendingUp } from 'lucide-react'
import HistoryPanel from '../components/HistoryPanel'

export default function Dashboard({ historyList = [], onSelectRecord, onDeleteRecord }) {
  const totalRuns = historyList.length

  const averageConfidence = totalRuns > 0
    ? Math.round(historyList.reduce((sum, item) => sum + (item.confidence || 0), 0) / totalRuns)
    : 0

  const getCommonComplexity = () => {
    if (totalRuns === 0) return 'N/A'
    const counts = {}
    historyList.forEach((item) => {
      counts[item.time_complexity] = (counts[item.time_complexity] || 0) + 1
    })
    return Object.keys(counts).reduce((a, b) => (counts[a] > counts[b] ? a : b))
  }

  const commonComplexity = getCommonComplexity()

  const stats = [
    {
      label: 'Total Analyses',
      value: totalRuns,
      icon: FileCode,
      color: 'text-purple-400',
      bg: 'bg-purple-500/10',
      border: 'border-purple-500/15',
      glow: 'shadow-purple-500/5'
    },
    {
      label: 'Most Common',
      value: commonComplexity,
      icon: BarChart3,
      color: 'text-amber-400',
      bg: 'bg-amber-500/10',
      border: 'border-amber-500/15',
      glow: 'shadow-amber-500/5'
    },
    {
      label: 'Avg Confidence',
      value: totalRuns > 0 ? `${averageConfidence}%` : '—',
      icon: Award,
      color: 'text-cyan-400',
      bg: 'bg-cyan-500/10',
      border: 'border-cyan-500/15',
      glow: 'shadow-cyan-500/5'
    },
    {
      label: 'Last 7 Days',
      value: historyList.filter(item => {
        const d = new Date(item.created_at)
        return (Date.now() - d.getTime()) < 7 * 24 * 60 * 60 * 1000
      }).length,
      icon: TrendingUp,
      color: 'text-emerald-400',
      bg: 'bg-emerald-500/10',
      border: 'border-emerald-500/15',
      glow: 'shadow-emerald-500/5'
    }
  ]

  return (
    <div className="flex flex-col gap-6">

      {/* Page heading */}
      <div className="flex flex-col gap-1">
        <h1 className="text-lg font-extrabold font-mono tracking-tight text-slate-100">
          Dashboard
        </h1>
        <p className="text-xs font-mono text-slate-500">
          Complexity analysis history and aggregate statistics
        </p>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat, idx) => {
          const Icon = stat.icon
          return (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.07, duration: 0.3 }}
              className={`glass-card rounded-xl p-4 border ${stat.border} shadow-lg ${stat.glow} flex flex-col gap-3`}
            >
              <div className={`self-start p-2 rounded-lg ${stat.bg} ${stat.color}`}>
                <Icon className="w-4 h-4" />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <span style={{ fontSize: 22, fontWeight: 800, fontFamily: 'monospace', letterSpacing: '-0.02em', lineHeight: 1, color: 'var(--text-primary)' }}>
                  {stat.value}
                </span>
                <span style={{ fontSize: 10, fontFamily: 'monospace', letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>
                  {stat.label}
                </span>
              </div>
            </motion.div>
          )
        })}
      </div>

      {/* History Panel */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3, duration: 0.35 }}
        className="glass-card rounded-2xl p-5 border border-white/5 shadow-xl"
      >
        <HistoryPanel
          historyList={historyList}
          onSelectRecord={onSelectRecord}
          onDeleteRecord={onDeleteRecord}
        />
      </motion.div>

    </div>
  )
}
