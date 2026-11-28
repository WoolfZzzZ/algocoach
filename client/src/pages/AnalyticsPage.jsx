import React, { useState, useEffect } from 'react';
import {
  BarChart2,
  TrendingUp,
  AlertTriangle,
  Award,
  RotateCw,
  PieChart,
  CheckCircle2,
} from 'lucide-react';
import { analyticsApi } from '../services/api';
import RatingBadge from '../components/RatingBadge';

export const AnalyticsPage = () => {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [recomputing, setRecomputing] = useState(false);

  const loadAnalytics = async () => {
    setLoading(true);
    try {
      const res = await analyticsApi.getAnalytics();
      if (res.data.success) {
        setAnalytics(res.data.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAnalytics();
  }, []);

  const handleRecompute = async () => {
    setRecomputing(true);
    try {
      const res = await analyticsApi.recomputeAnalytics();
      if (res.data.success) {
        setAnalytics(res.data.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setRecomputing(false);
    }
  };

  const solvedByRating = analytics?.solvedByRating || {};
  const ratingKeys = Object.keys(solvedByRating).sort((a, b) => Number(a) - Number(b));
  const maxSolvedAtAnyRating = Math.max(1, ...Object.values(solvedByRating));

  const solvedByTag = analytics?.solvedByTag || {};
  const tagEntries = Object.entries(solvedByTag).sort((a, b) => b[1] - a[1]);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-indigo-400 font-mono text-xs font-semibold uppercase tracking-wider mb-1">
            <BarChart2 className="w-4 h-4" />
            Performance Diagnostic
          </div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight">
            Competitive Programming Analytics
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Data-driven insights into your problem difficulty frontiers and tag masteries
          </p>
        </div>

        <button
          onClick={handleRecompute}
          disabled={recomputing}
          className="px-4 py-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-200 hover:text-white hover:border-slate-700 text-xs font-medium flex items-center gap-2 transition disabled:opacity-50"
        >
          <RotateCw className={`w-3.5 h-3.5 text-indigo-400 ${recomputing ? 'animate-spin' : ''}`} />
          Recompute Metrics
        </button>
      </div>

      {loading ? (
        <div className="py-20 text-center text-slate-400 text-sm">
          Loading analytics...
        </div>
      ) : (
        <div className="space-y-8">
          {/* Top Summary Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800">
              <span className="text-xs text-slate-400 font-medium">Total Solved</span>
              <div className="text-3xl font-extrabold font-mono text-white mt-2">
                {analytics?.totalSolved || 0}
              </div>
              <span className="text-xs text-emerald-400 mt-1 block">Unique problems</span>
            </div>

            <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800">
              <span className="text-xs text-slate-400 font-medium">Accuracy Rate</span>
              <div className="text-3xl font-extrabold font-mono text-cyan-400 mt-2">
                {analytics?.acceptanceRate || 0}%
              </div>
              <span className="text-xs text-slate-400 mt-1 block">Accepted submissions</span>
            </div>

            <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800">
              <span className="text-xs text-slate-400 font-medium">Weak Tags Flagged</span>
              <div className="text-3xl font-extrabold font-mono text-rose-400 mt-2">
                {(analytics?.weakTags || []).length}
              </div>
              <span className="text-xs text-slate-400 mt-1 block">Actionable focus areas</span>
            </div>

            <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800">
              <span className="text-xs text-slate-400 font-medium">Verified Strengths</span>
              <div className="text-3xl font-extrabold font-mono text-indigo-400 mt-2">
                {(analytics?.strongTags || []).length}
              </div>
              <span className="text-xs text-slate-400 mt-1 block">Tags &gt; 60% AC</span>
            </div>
          </div>

          {/* Solved by Rating Histogram */}
          <div className="p-6 rounded-3xl bg-slate-900/60 border border-slate-800 space-y-6">
            <div>
              <h2 className="text-lg font-bold text-white">Problems Solved by Difficulty Rating</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Histogram of unique problems solved at each Codeforces rating tier
              </p>
            </div>

            {ratingKeys.length > 0 ? (
              <div className="space-y-3">
                {ratingKeys.map((rKey) => {
                  const count = solvedByRating[rKey];
                  const percent = Math.round((count / maxSolvedAtAnyRating) * 100);

                  return (
                    <div key={rKey} className="flex items-center gap-3 text-xs">
                      <div className="w-16 text-right font-mono font-semibold">
                        <RatingBadge rating={Number(rKey)} />
                      </div>
                      <div className="flex-1 bg-slate-950 rounded-lg h-7 p-1 border border-slate-800/80 overflow-hidden flex items-center">
                        <div
                          className="bg-indigo-600/70 h-full rounded-md transition-all duration-500 flex items-center px-2 font-mono font-bold text-white text-[11px]"
                          style={{ width: `${Math.max(8, percent)}%` }}
                        >
                          {count}
                        </div>
                      </div>
                      <span className="w-10 text-right font-mono text-slate-400">
                        {count} sol
                      </span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-6 text-xs text-slate-400">
                No rated solves available yet.
              </div>
            )}
          </div>

          {/* Weak vs Strong Tags Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Weak Tags */}
            <div className="p-6 rounded-3xl bg-slate-900/60 border border-slate-800 space-y-4">
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-400" />
                Algorithmic Weakness Diagnostic
              </h2>
              <p className="text-xs text-slate-400">
                Topics with elevated failure rates where deliberate practice will yield maximum rating gains:
              </p>

              <div className="space-y-3">
                {(analytics?.weakTags || []).map((wt) => (
                  <div
                    key={wt.tag}
                    className="p-4 rounded-xl bg-slate-950/60 border border-rose-500/20 space-y-2"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-200 capitalize">{wt.tag}</span>
                      <span className="text-rose-400 font-mono font-semibold">
                        {(wt.failureRate * 100).toFixed(0)}% Error Rate
                      </span>
                    </div>
                    <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden">
                      <div
                        className="bg-rose-500 h-2 rounded-full"
                        style={{ width: `${wt.failureRate * 100}%` }}
                      ></div>
                    </div>
                    <div className="flex justify-between text-[11px] text-slate-400 font-mono">
                      <span>{wt.attempts} attempts</span>
                      <span>{wt.solved} accepted</span>
                    </div>
                  </div>
                ))}
                {(analytics?.weakTags || []).length === 0 && (
                  <div className="text-xs text-slate-400 text-center py-4">
                    No critical weaknesses detected.
                  </div>
                )}
              </div>
            </div>

            {/* Solved by Tag Breakdown */}
            <div className="p-6 rounded-3xl bg-slate-900/60 border border-slate-800 space-y-4">
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <PieChart className="w-4 h-4 text-indigo-400" />
                Problem Volume by Tag
              </h2>
              <p className="text-xs text-slate-400">
                Breakdown of unique accepted problems across algorithmic categories:
              </p>

              <div className="flex flex-wrap gap-2 max-h-[300px] overflow-y-auto pr-2">
                {tagEntries.map(([tag, count]) => (
                  <div
                    key={tag}
                    className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs flex items-center gap-2"
                  >
                    <span className="text-slate-300 font-medium">#{tag}</span>
                    <span className="px-1.5 py-0.5 rounded bg-indigo-500/10 text-indigo-400 font-mono font-bold text-[11px]">
                      {count}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AnalyticsPage;
