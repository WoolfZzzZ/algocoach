import React, { useState, useEffect } from 'react';
import {
  Target,
  Flame,
  Sparkles,
  ExternalLink,
  RotateCw,
  Award,
  Compass,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
} from 'lucide-react';
import { recommendationApi } from '../services/api';
import RatingBadge from '../components/RatingBadge';
import ExplainModal from '../components/ExplainModal';

export const RecommendationsPage = () => {
  const [recommendation, setRecommendation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [modalProblem, setModalProblem] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const loadData = async (force = false) => {
    if (force) setRefreshing(true);
    else setLoading(true);

    try {
      const res = force
        ? await recommendationApi.refresh()
        : await recommendationApi.getDaily();

      if (res.data.success) {
        setRecommendation(res.data.data);
      }
    } catch (err) {
      console.error('Failed to load recommendation:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const potd = recommendation?.problemOfTheDay;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-indigo-400 font-mono text-xs font-semibold uppercase tracking-wider mb-1">
            <Target className="w-4 h-4" />
            Deterministic Recommendation Engine
          </div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight">
            Problem of the Day
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Date: <span className="font-mono text-slate-300">{recommendation?.date || 'Today'}</span> • Calibrated specifically to your Codeforces rating & weak tags
          </p>
        </div>

        <button
          onClick={() => loadData(true)}
          disabled={refreshing}
          className="px-4 py-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-200 hover:text-white hover:border-slate-700 text-xs font-medium flex items-center gap-2 transition disabled:opacity-50"
        >
          <RotateCw className={`w-3.5 h-3.5 text-indigo-400 ${refreshing ? 'animate-spin' : ''}`} />
          Recalibrate Regimen
        </button>
      </div>

      {loading ? (
        <div className="py-20 text-center text-slate-400 text-sm">
          Loading today's recommendation...
        </div>
      ) : potd ? (
        <div className="space-y-6">
          {/* Main POTD Spotlight Card */}
          <div className="p-8 rounded-3xl bg-gradient-to-br from-indigo-950/40 via-slate-900 to-slate-950 border border-indigo-500/30 shadow-2xl space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2.5">
                  <span className="px-3 py-1 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/20 flex items-center gap-1.5 font-mono">
                    <Flame className="w-3.5 h-3.5" />
                    Daily Pick
                  </span>
                  <RatingBadge rating={potd.rating} showLabel size="lg" />
                  <span className="text-xs font-mono text-slate-400">
                    Contest {potd.contestId} • Problem {potd.index}
                  </span>
                </div>
                <h2 className="text-2xl sm:text-3xl font-bold text-white mt-3 tracking-tight">
                  {potd.name}
                </h2>
              </div>

              <div className="flex items-center gap-3">
                <button
                  onClick={() => {
                    setModalProblem(potd);
                    setIsModalOpen(true);
                  }}
                  className="px-4 py-2.5 rounded-xl bg-indigo-600/10 hover:bg-indigo-600/20 text-indigo-400 border border-indigo-500/20 text-xs font-semibold flex items-center gap-2 transition"
                >
                  <Sparkles className="w-4 h-4" />
                  AI Coaching Hint
                </button>
                <a
                  href={potd.url}
                  target="_blank"
                  rel="noreferrer"
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center gap-2 transition shadow-lg shadow-indigo-600/25"
                >
                  Solve on Codeforces
                  <ExternalLink className="w-4 h-4" />
                </a>
              </div>
            </div>

            {/* Why Recommended Box */}
            <div className="p-5 rounded-2xl bg-slate-950/60 border border-slate-800 space-y-2">
              <div className="text-xs font-semibold text-indigo-400 tracking-wider uppercase flex items-center gap-1.5">
                <Compass className="w-4 h-4" />
                Recommendation Engine Formulation
              </div>
              <p className="text-sm text-slate-200 leading-relaxed">{potd.reason}</p>
            </div>

            {/* Tags and Match Score */}
            <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-slate-800/80">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-slate-400">Algorithmic Tags:</span>
                {(potd.tags || []).map((t) => (
                  <span
                    key={t}
                    className="px-2.5 py-1 rounded-lg text-xs font-mono bg-slate-800 text-slate-300 border border-slate-700"
                  >
                    #{t}
                  </span>
                ))}
              </div>

              <div className="text-xs text-emerald-400 font-mono flex items-center gap-1">
                <ShieldCheck className="w-4 h-4" />
                Deduplication & Solved Exclusion Verified
              </div>
            </div>
          </div>

          {/* AI Insights Card */}
          {recommendation.aiInsights && (
            <div className="p-6 rounded-3xl bg-slate-900/60 border border-slate-800 space-y-4">
              <h3 className="font-bold text-white text-base flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-indigo-400" />
                Today's Coaching Commentary
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div className="p-4 rounded-xl bg-slate-950/40 border border-slate-800 space-y-1">
                  <div className="text-xs font-medium text-slate-400 uppercase tracking-wider">
                    Executive Summary
                  </div>
                  <p className="text-slate-200">{recommendation.aiInsights.summary}</p>
                </div>
                <div className="p-4 rounded-xl bg-slate-950/40 border border-slate-800 space-y-1">
                  <div className="text-xs font-medium text-amber-400 uppercase tracking-wider">
                    Actionable Advice
                  </div>
                  <p className="text-slate-200">{recommendation.aiInsights.weaknessAdvice}</p>
                </div>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="p-12 text-center text-slate-400 bg-slate-900/40 rounded-3xl border border-slate-800">
          No recommendations available yet. Connect your Codeforces handle on the Dashboard.
        </div>
      )}

      {/* AI Explanation Modal */}
      <ExplainModal
        problem={modalProblem}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
      />
    </div>
  );
};

export default RecommendationsPage;
