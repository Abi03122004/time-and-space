import React from 'react'
import { motion } from 'framer-motion'
import { Sparkles, Lightbulb, Zap, HelpCircle } from 'lucide-react'

export default function InsightsPanel({ suggestions = [], explanation = null }) {
  return (
    <div className="flex flex-col gap-6">
      
      {/* 1. Offline Educational Explainer Card */}
      {explanation && (
        <div className="glass-card rounded-2xl p-5 border-l-4 border-l-purple-500 shadow-md">
          <div className="flex items-center gap-2 border-b border-white/5 pb-2.5">
            <Sparkles className="w-4 h-4 text-purple-400" />
            <span className="text-xs font-bold font-mono tracking-widest text-slate-300 uppercase">
              Complexity Explainer Card
            </span>
          </div>

          <div className="mt-4 flex flex-col gap-4 font-mono text-xs leading-relaxed text-slate-300">
            {/* Beginner representation */}
            <div className="bg-slate-900/60 p-3 rounded-lg border border-white/5">
              <span className="text-[10px] text-cyan-400 font-bold block mb-0.5 tracking-wider uppercase">
                Plain English Explanation
              </span>
              <p className="text-slate-200 font-sans leading-normal">{explanation.beginner_description}</p>
            </div>

            {/* Asymptotic reasoning */}
            <div className="bg-slate-900/60 p-3 rounded-lg border border-white/5">
              <span className="text-[10px] text-purple-400 font-bold block mb-0.5 tracking-wider uppercase">
                Asymptotic Analysis
              </span>
              <p>{explanation.reasoning}</p>
            </div>

            {/* Platform Insights */}
            <div className="bg-slate-900/60 p-3 rounded-lg border border-white/5">
              <span className="text-[10px] text-amber-400 font-bold block mb-0.5 tracking-wider uppercase">
                Developer Recommendation
              </span>
              <p>{explanation.insights}</p>
            </div>

            {/* AST Diagnostics */}
            {explanation.diagnostics && (
              <div className="text-[9px] text-slate-500 font-mono tracking-wide">
                {explanation.diagnostics}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2. Static Optimizations Suggestion Lists */}
      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-2 text-slate-400 font-mono text-xs">
          <Lightbulb className="w-4 h-4 text-amber-400" />
          <span>Actionable Refactoring Recommendations ({suggestions.length})</span>
        </div>

        <div className="flex flex-col gap-4">
          {suggestions.map((item, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.1 }}
              className="glass-card rounded-2xl p-5 border border-white/5 flex flex-col gap-3 relative overflow-hidden"
            >
              {/* Impact Badge */}
              <div className="flex justify-between items-center border-b border-white/5 pb-2">
                <span className="text-xs font-bold text-white font-mono">{item.title}</span>
                <span className={`text-[9px] font-bold font-mono tracking-widest px-2 py-0.5 rounded ${
                  item.impact === 'CRITICAL'
                    ? 'bg-rose-950/60 border border-rose-500/30 text-rose-400'
                    : item.impact === 'HIGH'
                    ? 'bg-amber-950/60 border border-amber-500/30 text-amber-400'
                    : 'bg-slate-900 border border-white/5 text-slate-400'
                }`}>
                  {item.impact} IMPACT
                </span>
              </div>

              {/* Message */}
              <p className="text-xs text-slate-300 font-sans leading-normal">
                {item.message}
              </p>

              {/* Comparison badge */}
              {item.original_complexity !== 'N/A' && (
                <div className="flex items-center gap-4 text-xs font-mono py-1">
                  <span className="text-slate-400">Time Complexity:</span>
                  <div className="flex items-center gap-2">
                    <span className="text-rose-400 font-bold">{item.original_complexity}</span>
                    <span className="text-slate-600">&rarr;</span>
                    <span className="text-emerald-400 font-bold">{item.improved_complexity}</span>
                  </div>
                </div>
              )}

              {/* Code Snippet Box */}
              {item.refactored_code && (
                <div className="mt-2 flex flex-col gap-1.5">
                  <span className="text-[9px] font-mono tracking-widest text-slate-500 uppercase">
                    Suggested Refactored Template
                  </span>
                  <pre className="bg-slate-950 p-3 rounded-lg border border-white/5 text-emerald-400 text-[10px] font-mono overflow-x-auto whitespace-pre select-text">
                    <code>{item.refactored_code}</code>
                  </pre>
                </div>
              )}

            </motion.div>
          ))}
        </div>
      </div>

    </div>
  )
}
