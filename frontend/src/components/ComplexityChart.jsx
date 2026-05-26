import React from 'react'
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip } from 'recharts'

// Local fallback coordinate curves for asymptotic references
const DEFAULT_CURVES = [
  { name: 'n=1', 'O(1)': 1, 'O(log n)': 0.0, 'O(n)': 1.0, 'O(n log n)': 0.0, 'O(n²)': 1.0, 'O(2^n)': 2 },
  { name: 'n=2', 'O(1)': 1, 'O(log n)': 1.0, 'O(n)': 2.0, 'O(n log n)': 2.0, 'O(n²)': 4.0, 'O(2^n)': 4 },
  { name: 'n=3', 'O(1)': 1, 'O(log n)': 1.58, 'O(n)': 3.0, 'O(n log n)': 4.75, 'O(n²)': 9.0, 'O(2^n)': 8 },
  { name: 'n=4', 'O(1)': 1, 'O(log n)': 2.0, 'O(n)': 4.0, 'O(n log n)': 8.0, 'O(n²)': 16.0, 'O(2^n)': 16 },
  { name: 'n=5', 'O(1)': 1, 'O(log n)': 2.32, 'O(n)': 5.0, 'O(n log n)': 11.6, 'O(n²)': 25.0, 'O(2^n)': 32 },
  { name: 'n=6', 'O(1)': 1, 'O(log n)': 2.58, 'O(n)': 6.0, 'O(n log n)': 15.5, 'O(n²)': 36.0, 'O(2^n)': 64 },
  { name: 'n=7', 'O(1)': 1, 'O(log n)': 2.81, 'O(n)': 7.0, 'O(n log n)': 19.6, 'O(n²)': 49.0, 'O(2^n)': 128 },
  { name: 'n=8', 'O(1)': 1, 'O(log n)': 3.0, 'O(n)': 8.0, 'O(n log n)': 24.0, 'O(n²)': 64.0, 'O(2^n)': 256 }
]

export default function ComplexityChart({ matchedComplexity, data = DEFAULT_CURVES }) {
  // Normalize complexity class string (e.g. O(n^2) -> O(n²))
  const cleanMatched = (matchedComplexity || '').replace('^2', '²').replace('^3', '³')
  
  const getLineProps = (curveName) => {
    // Check if matched
    const isMatched = cleanMatched === curveName || 
      (curveName === 'O(n²)' && (cleanMatched.includes('n²') || cleanMatched.includes('n³') || cleanMatched.includes('n^')))
      
    const colors = {
      'O(1)': '#a855f7',       // Purple
      'O(log n)': '#06b6d4',   // Cyan
      'O(n)': '#f59e0b',       // Amber
      'O(n log n)': '#10b981', // Emerald
      'O(n²)': '#ef4444',      // Red
      'O(2^n)': '#ec4899'      // Pink
    }

    return {
      stroke: colors[curveName] || '#64748b',
      strokeWidth: isMatched ? 4.5 : 1.5,
      strokeOpacity: isMatched ? 1.0 : 0.2,
      dot: isMatched ? { r: 5, strokeWidth: 2, fill: colors[curveName] } : false
    }
  }

  return (
    <div className="flex flex-col gap-4 h-full">
      <div className="flex-1 w-full min-h-[260px] h-64 mt-2">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 10, right: 10, left: -25, bottom: 5 }}>
            <XAxis 
              dataKey="name" 
              stroke="#475569" 
              fontSize={9} 
              fontFamily="monospace"
              tickLine={false}
            />
            <YAxis 
              stroke="#475569" 
              fontSize={9} 
              fontFamily="monospace"
              tickLine={false}
              domain={[0, 'dataMax']}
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
            
            <Line type="monotone" dataKey="O(1)" {...getLineProps('O(1)')} />
            <Line type="monotone" dataKey="O(log n)" {...getLineProps('O(log n)')} />
            <Line type="monotone" dataKey="O(n)" {...getLineProps('O(n)')} />
            <Line type="monotone" dataKey="O(n log n)" {...getLineProps('O(n log n)')} />
            <Line type="monotone" dataKey="O(n²)" {...getLineProps('O(n²)')} />
            <Line type="monotone" dataKey="O(2^n)" {...getLineProps('O(2^n)')} />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Interactive Legend Grid */}
      <div className="flex flex-wrap justify-center gap-x-4 gap-y-2 border-t border-white/5 pt-3">
        {[
          { label: 'O(1)', color: 'bg-purple-500', text: 'text-purple-400' },
          { label: 'O(log n)', color: 'bg-cyan-500', text: 'text-cyan-400' },
          { label: 'O(n)', color: 'bg-amber-500', text: 'text-amber-400' },
          { label: 'O(n log n)', color: 'bg-emerald-500', text: 'text-emerald-400' },
          { label: 'O(n²)', color: 'bg-red-500', text: 'text-rose-500' },
          { label: 'O(2^n)', color: 'bg-pink-500', text: 'text-pink-400' }
        ].map((item) => {
          const isCurrent = cleanMatched === item.label || (item.label === 'O(n²)' && cleanMatched.includes('n²'))
          return (
            <span 
              key={item.label} 
              className={`flex items-center gap-1.5 text-[10px] font-mono transition-opacity duration-300 ${item.text} ${
                isCurrent ? 'font-bold scale-105' : 'opacity-40'
              }`}
            >
              <span className={`w-2 h-2 rounded-full ${item.color}`}></span>
              {item.label}
            </span>
          )
        })}
      </div>
    </div>
  )
}
