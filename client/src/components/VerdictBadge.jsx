import React from 'react';
import { CheckCircle2, XCircle, Clock, AlertTriangle, AlertCircle } from 'lucide-react';

export const VerdictBadge = ({ verdict }) => {
  const v = verdict || 'OTHER';

  if (v === 'OK') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-mono">
        <CheckCircle2 className="w-3.5 h-3.5" />
        Accepted (OK)
      </span>
    );
  }

  if (v === 'WRONG_ANSWER') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/20 font-mono">
        <XCircle className="w-3.5 h-3.5" />
        Wrong Answer
      </span>
    );
  }

  if (v === 'TIME_LIMIT_EXCEEDED') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/20 font-mono">
        <Clock className="w-3.5 h-3.5" />
        Time Limit Exceeded
      </span>
    );
  }

  if (v === 'MEMORY_LIMIT_EXCEEDED') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-500/10 text-purple-400 border border-purple-500/20 font-mono">
        <AlertTriangle className="w-3.5 h-3.5" />
        Memory Limit Exceeded
      </span>
    );
  }

  if (v === 'COMPILATION_ERROR' || v === 'RUNTIME_ERROR') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-orange-500/10 text-orange-400 border border-orange-500/20 font-mono">
        <AlertCircle className="w-3.5 h-3.5" />
        {v.replace('_', ' ')}
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-800 text-slate-300 border border-slate-700 font-mono">
      {v}
    </span>
  );
};

export default VerdictBadge;
