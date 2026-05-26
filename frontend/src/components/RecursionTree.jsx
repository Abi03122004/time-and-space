import React from 'react'
import { Layers } from 'lucide-react'

// Recursive subcomponent to render call stack frames
function StackFrame({ frame, depth = 0 }) {
  const hasBranches = frame.children && frame.children.length > 0

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2.5">
        <span className="font-mono text-[9px] font-bold text-cyan-400 bg-cyan-950/65 border border-cyan-500/20 px-2 py-0.5 rounded shadow-sm">
          Frame D-{depth}
        </span>
        <span className="font-mono text-xs font-semibold text-slate-100 bg-slate-900 border border-white/5 px-3 py-1 rounded-md shadow-sm">
          {frame.name}
        </span>
      </div>
      
      {hasBranches && (
        <div className="pl-6 border-l-2 border-dashed border-purple-500/20 ml-[36px] flex flex-col gap-3 my-1">
          {frame.children.map((child, idx) => (
            <StackFrame key={idx} frame={child} depth={depth + 1} />
          ))}
        </div>
      )}
    </div>
  )
}

export default function RecursionTree({ recursionTree }) {
  if (!recursionTree) {
    return (
      <div className="text-slate-500 text-center py-8 font-mono text-xs">
        No recursive call stacks active for this complexity class.
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2 text-slate-400 font-mono text-xs border-b border-white/5 pb-2.5">
        <Layers className="w-4 h-4 text-purple-400" />
        <span>Recursive Call Stack Simulation</span>
      </div>
      
      <div className="bg-slate-950/80 p-4 rounded-xl border border-white/5 max-h-[300px] overflow-y-auto shadow-inner flex flex-col gap-3">
        <StackFrame frame={recursionTree} />
      </div>
    </div>
  )
}
