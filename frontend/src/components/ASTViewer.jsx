import React, { useState } from 'react'
import { GitFork, ChevronDown, ChevronRight } from 'lucide-react'

// Recursive subcomponent for rendering AST Tree Nodes
function ASTNode({ node }) {
  const [expanded, setExpanded] = useState(true)
  const hasChildren = node.children && node.children.length > 0

  return (
    <div className="pl-4 border-l border-purple-500/10 mt-1.5 font-mono text-xs select-none">
      <div 
        onClick={() => hasChildren && setExpanded(!expanded)}
        className={`flex items-center gap-2.5 py-1 px-2 rounded-md transition-colors ${
          hasChildren ? 'cursor-pointer hover:bg-purple-500/5' : 'hover:bg-white/5'
        }`}
      >
        {hasChildren ? (
          expanded ? (
            <ChevronDown className="w-3.5 h-3.5 text-purple-400" />
          ) : (
            <ChevronRight className="w-3.5 h-3.5 text-purple-400" />
          )
        ) : (
          <span className="w-1.5 h-1.5 rounded-full bg-slate-700 ml-1.5 mr-0.5"></span>
        )}
        
        <span className={`${
          node.name.startsWith('def') 
            ? 'text-emerald-400 font-semibold' 
            : node.name.startsWith('for') || node.name.startsWith('while')
            ? 'text-amber-400 font-semibold'
            : node.name.startsWith('call')
            ? 'text-cyan-400'
            : 'text-slate-300'
        }`}>
          {node.name}
        </span>
      </div>
      
      {hasChildren && expanded && (
        <div className="ml-1 pl-1">
          {node.children.map((child, idx) => (
            <ASTNode key={idx} node={child} />
          ))}
        </div>
      )}
    </div>
  )
}

export default function ASTViewer({ astTree }) {
  if (!astTree) {
    return (
      <div className="text-slate-500 text-center py-8 font-mono text-xs">
        No AST compilation loaded.
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2 text-slate-400 font-mono text-xs border-b border-white/5 pb-2.5">
        <GitFork className="w-4 h-4 text-purple-400" />
        <span>AST Syntax Tree (Click nodes to collapse)</span>
      </div>
      
      <div className="bg-slate-950/80 p-4 rounded-xl border border-white/5 max-h-[300px] overflow-y-auto shadow-inner">
        <ASTNode node={astTree} />
      </div>
    </div>
  )
}
