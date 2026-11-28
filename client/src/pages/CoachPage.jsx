import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  Award,
  AlertTriangle,
  Lightbulb,
  RotateCw,
  Compass,
  CheckCircle2,
  ShieldCheck,
} from 'lucide-react';
import { aiApi } from '../services/api';

export const CoachPage = () => {
  const [insights, setInsights] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadInsights = async () => {
    setLoading(true);
    try {
      const res = await aiApi.getInsights();
      if (res.data.success) {
        setInsights(res.data.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInsights();
  }, []);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-indigo-400 font-mono text-xs font-semibold uppercase tracking-wider mb-1">
            <Sparkles className="w-4 h-4" />
            Gemini Algorithmic Intelligence
          </div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight">
            AI Grandmaster Coach
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Synthesized evaluation of your competitive trajectory and training priorities
          </p>
        </div>

        <button
          onClick={loadInsights}
          disabled={loading}
          className="px-4 py-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-200 hover:text-white hover:border-slate-700 text-xs font-medium flex items-center gap-2 transition disabled:opacity-50"
        >
          <RotateCw className={`w-3.5 h-3.5 text-indigo-400 ${loading ? 'animate-spin' : ''}`} />
          Refresh Evaluation
        </button>
      </div>

      {loading ? (
        <div className="py-20 text-center text-slate-400 text-sm">
          Consulting AI coach...
        </div>
      ) : insights ? (
        <div className="space-y-6">
          {/* Executive Summary Card */}
          <div className="p-8 rounded-3xl bg-gradient-to-br from-indigo-950/40 via-slate-900 to-slate-950 border border-indigo-500/30 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <span className="px-3 py-1 rounded-full text-xs font-semibold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 font-mono uppercase tracking-wider">
                Trajectory Diagnostic
              </span>
              <span className="text-xs text-slate-400 font-mono">
                Engine: {insights.source || 'gemini-ai'}
              </span>
            </div>

            <p className="text-base text-slate-100 leading-relaxed font-medium">
              "{insights.summary}"
            </p>
          </div>

          {/* Strengths & Weaknesses 2-Column Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Strengths Card */}
            <div className="p-6 rounded-3xl bg-slate-900/60 border border-slate-800 space-y-3">
              <div className="flex items-center gap-2 text-emerald-400 font-bold text-sm tracking-wider uppercase">
                <Award className="w-5 h-5" />
                Demonstrated Strengths
              </div>
              <p className="text-sm text-slate-300 leading-relaxed">
                {insights.strengthsObservation}
              </p>
            </div>

            {/* Weaknesses Card */}
            <div className="p-6 rounded-3xl bg-slate-900/60 border border-slate-800 space-y-3">
              <div className="flex items-center gap-2 text-rose-400 font-bold text-sm tracking-wider uppercase">
                <AlertTriangle className="w-5 h-5" />
                Targeted Weakness Advice
              </div>
              <p className="text-sm text-slate-300 leading-relaxed">
                {insights.weaknessAdvice}
              </p>
            </div>
          </div>

          {/* Actionable Tip Card */}
          <div className="p-6 rounded-3xl bg-slate-900/60 border border-slate-800 space-y-3">
            <div className="flex items-center gap-2 text-amber-400 font-bold text-sm tracking-wider uppercase">
              <Lightbulb className="w-5 h-5" />
              Actionable Training Regimen Tip
            </div>
            <p className="text-sm text-slate-200 leading-relaxed">
              {insights.actionableTip}
            </p>
          </div>
        </div>
      ) : (
        <div className="p-12 text-center text-slate-400 bg-slate-900/40 rounded-3xl border border-slate-800">
          Connect your Codeforces handle to generate AI Coaching Insights.
        </div>
      )}
    </div>
  );
};

export default CoachPage;
