import React from 'react'
import SandboxPanel from '../components/SandboxPanel'
import { Shield, Server, Terminal, Lock } from 'lucide-react'

export default function Benchmark({ code, complexityClass = 'O(n)' }) {
  return (
    <div className="flex flex-col gap-8">
      
      {/* Informational Sandbox Banner */}
      <div className="glass-card rounded-2xl p-5 border-l-4 border-l-cyan-500 shadow-md">
        <div className="flex items-center gap-2 border-b border-white/5 pb-2.5">
          <Shield className="w-4.5 h-4.5 text-cyan-400" />
          <span className="text-xs font-bold font-mono tracking-widest text-slate-300 uppercase">
            Isolated Subprocess Sandbox Environments
          </span>
        </div>
        
        <p className="mt-3 text-xs leading-relaxed text-slate-400 font-sans">
          To ensure security and safety, code benchmarks are executed in a distinct OS-level process bounds.
          We limit execution with specific constraints to safely test algorithm runtime curves.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4 text-[10px] font-mono">
          <div className="flex items-center gap-2 bg-slate-900/60 p-2.5 rounded border border-white/5">
            <Lock className="w-4 h-4 text-cyan-400 shrink-0" />
            <span>Process Sandboxing: Active</span>
          </div>
          <div className="flex items-center gap-2 bg-slate-900/60 p-2.5 rounded border border-white/5">
            <Terminal className="w-4 h-4 text-cyan-400 shrink-0" />
            <span>Execution Timeout: 1.5s Max</span>
          </div>
          <div className="flex items-center gap-2 bg-slate-900/60 p-2.5 rounded border border-white/5">
            <Server className="w-4 h-4 text-cyan-400 shrink-0" />
            <span>Memory Boundary: 20MB Capped</span>
          </div>
        </div>
      </div>

      {/* Main Sandbox Interactive Console */}
      <SandboxPanel code={code} complexityClass={complexityClass} />

      {/* Code preview display */}
      <div className="glass-card rounded-2xl p-5 border border-white/5 flex flex-col gap-3">
        <span className="text-[10px] font-bold font-mono tracking-widest text-slate-500 uppercase">
          Source code being tested in the Sandbox
        </span>
        <pre className="bg-slate-950 p-4 rounded-xl border border-white/5 text-slate-400 text-xs font-mono overflow-x-auto max-h-[180px]">
          <code>{code}</code>
        </pre>
      </div>

    </div>
  )
}
