import React, { useState, useEffect } from 'react';
import {
  Code2,
  Sparkles,
  ExternalLink,
  Filter,
  CheckCircle2,
  Compass,
  ArrowRight,
} from 'lucide-react';
import { recommendationApi } from '../services/api';
import RatingBadge from '../components/RatingBadge';
import ExplainModal from '../components/ExplainModal';

export const PracticePage = () => {
  const [problems, setProblems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedTag, setSelectedTag] = useState('ALL');
  const [modalProblem, setModalProblem] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    recommendationApi
      .getPractice()
      .then((res) => {
        if (res.data.success && res.data.data.practiceProblems) {
          setProblems(res.data.data.practiceProblems);
        }
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  // Collect unique tags
  const allTags = ['ALL', ...new Set(problems.flatMap((p) => p.tags || []))];

  const filteredProblems =
    selectedTag === 'ALL'
      ? problems
      : problems.filter((p) => (p.tags || []).includes(selectedTag));

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-indigo-400 font-mono text-xs font-semibold uppercase tracking-wider mb-1">
            <Code2 className="w-4 h-4" />
            Curated Problem Set
          </div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight">
            5 Personalized Practice Problems
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Carefully tiered difficulty curve targeting identified skill gaps
          </p>
        </div>

        {/* Filter */}
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-slate-400" />
          <div className="flex flex-wrap gap-1">
            {allTags.slice(0, 6).map((tag) => (
              <button
                key={tag}
                onClick={() => setSelectedTag(tag)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                  selectedTag === tag
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                {tag}
              </button>
            ))}
          </div>
        </div>
      </div>

      {loading ? (
        <div className="py-20 text-center text-slate-400 text-sm">
          Loading practice problems...
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {filteredProblems.map((p, idx) => (
            <div
              key={p.problemId}
              className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 hover:border-slate-700 transition space-y-4"
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-start gap-4">
                  <div className="w-8 h-8 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center font-mono font-bold text-sm text-indigo-400 flex-shrink-0">
                    {idx + 1}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <RatingBadge rating={p.rating} showLabel />
                      <span className="text-xs font-mono text-slate-400">#{p.problemId}</span>
                      <span className="px-2 py-0.5 rounded text-[11px] font-mono bg-indigo-500/10 text-indigo-300 border border-indigo-500/20">
                        {p.tagTargeted}
                      </span>
                    </div>
                    <h3 className="text-lg font-bold text-white mt-1">{p.name}</h3>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      setModalProblem(p);
                      setIsModalOpen(true);
                    }}
                    className="px-3.5 py-2 rounded-xl bg-indigo-600/10 hover:bg-indigo-600/20 text-indigo-400 border border-indigo-500/20 text-xs font-semibold flex items-center gap-1.5 transition"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    AI Hint
                  </button>
                  <a
                    href={p.url}
                    target="_blank"
                    rel="noreferrer"
                    className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-semibold flex items-center gap-1.5 transition border border-slate-700"
                  >
                    Solve
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>

              <div className="text-xs text-slate-300 bg-slate-950/40 p-3 rounded-xl border border-slate-800/80 flex items-center justify-between">
                <span>{p.reason}</span>
                <span className="font-mono text-slate-400">Score: {p.score} pts</span>
              </div>

              <div className="flex flex-wrap gap-1.5 pt-1">
                {(p.tags || []).map((t) => (
                  <span
                    key={t}
                    className="px-2 py-0.5 rounded text-[11px] font-mono bg-slate-950 text-slate-400 border border-slate-800"
                  >
                    #{t}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* AI Modal */}
      <ExplainModal
        problem={modalProblem}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
      />
    </div>
  );
};

export default PracticePage;
