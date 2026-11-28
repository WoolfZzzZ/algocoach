import React, { useState, useEffect } from 'react';
import { X, Sparkles, Lightbulb, Compass, Loader2 } from 'lucide-react';
import { aiApi } from '../services/api';

export const ExplainModal = ({ problem, isOpen, onClose }) => {
  const [loading, setLoading] = useState(false);
  const [explanation, setExplanation] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (isOpen && problem) {
      setLoading(true);
      setError(null);
      setExplanation(null);

      aiApi
        .explainProblem(problem.problemId)
        .then((res) => {
          if (res.data.success) {
            setExplanation(res.data.data);
          }
        })
        .catch((err) => {
          setError(err.response?.data?.message || 'Failed to generate AI explanation.');
        })
        .finally(() => {
          setLoading(false);
        });
    }
  }, [isOpen, problem]);

  if (!isOpen || !problem) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-xl overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/40">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-100 text-sm">AI Coach Guidance</h3>
              <p className="text-xs text-slate-400 font-mono">
                {problem.name} ({problem.problemId})
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-200 p-1.5 rounded-lg hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          {loading && (
            <div className="flex flex-col items-center justify-center py-10 text-slate-400 gap-3">
              <Loader2 className="w-8 h-8 animate-spin text-indigo-500" />
              <p className="text-sm">Synthesizing algorithmic guidance...</p>
            </div>
          )}

          {error && (
            <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-sm">
              {error}
            </div>
          )}

          {explanation && (
            <div className="space-y-4 text-sm">
              {/* Approach Hint */}
              <div className="p-4 rounded-xl bg-indigo-950/20 border border-indigo-900/40 space-y-1.5">
                <div className="flex items-center gap-2 text-indigo-400 font-medium text-xs tracking-wider uppercase">
                  <Lightbulb className="w-4 h-4" />
                  Conceptual Approach Hint
                </div>
                <p className="text-slate-200 leading-relaxed text-sm">
                  {explanation.approachHint}
                </p>
              </div>

              {/* Growth Rationale */}
              <div className="p-4 rounded-xl bg-slate-800/40 border border-slate-800 space-y-1.5">
                <div className="flex items-center gap-2 text-emerald-400 font-medium text-xs tracking-wider uppercase">
                  <Compass className="w-4 h-4" />
                  Skill Growth Rationale
                </div>
                <p className="text-slate-300 leading-relaxed text-sm">
                  {explanation.growthRationale}
                </p>
              </div>

              {/* Tags & Link */}
              <div className="pt-2 flex items-center justify-between border-t border-slate-800/80">
                <div className="flex flex-wrap gap-1.5">
                  {(problem.tags || []).map((t) => (
                    <span
                      key={t}
                      className="px-2 py-0.5 rounded bg-slate-800 text-slate-400 text-xs font-mono"
                    >
                      #{t}
                    </span>
                  ))}
                </div>
                <a
                  href={problem.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs text-indigo-400 hover:text-indigo-300 font-medium hover:underline"
                >
                  Open on Codeforces &rarr;
                </a>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ExplainModal;
