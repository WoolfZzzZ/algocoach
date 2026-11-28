import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Trophy,
  Target,
  Sparkles,
  ArrowUpRight,
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  RotateCw,
  ExternalLink,
  ChevronRight,
  Flame,
  Award,
  BookOpen,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  codeforcesApi,
  analyticsApi,
  recommendationApi,
  aiApi,
} from '../services/api';
import RatingBadge from '../components/RatingBadge';
import VerdictBadge from '../components/VerdictBadge';
import ExplainModal from '../components/ExplainModal';

export const Dashboard = () => {
  const { user, refreshUser } = useAuth();

  const [cfProfile, setCfProfile] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [recommendations, setRecommendations] = useState(null);
  const [aiInsights, setAiInsights] = useState(null);
  const [recentSubs, setRecentSubs] = useState([]);
  const [loading, setLoading] = useState(true);

  // Connect handle input state
  const [handleInput, setHandleInput] = useState('');
  const [connecting, setConnecting] = useState(false);
  const [connectError, setConnectError] = useState(null);

  // Explain modal state
  const [modalProblem, setModalProblem] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const loadDashboardData = async () => {
    setLoading(true);
    try {
      // 1. Load recommendations
      try {
        const recRes = await recommendationApi.getDaily();
        if (recRes.data.success) {
          setRecommendations(recRes.data.data);
        }
      } catch (e) {
        console.warn('Could not load recommendations yet');
      }

      // 2. Load CF profile if connected
      if (user?.codeforcesHandle) {
        try {
          const profileRes = await codeforcesApi.getProfile();
          if (profileRes.data.success) {
            setCfProfile(profileRes.data.data);
          }
        } catch (e) {
          console.warn('Could not load profile');
        }

        // 3. Load analytics
        try {
          const analyticsRes = await analyticsApi.getAnalytics();
          if (analyticsRes.data.success) {
            setAnalytics(analyticsRes.data.data);
          }
        } catch (e) {
          console.warn('Could not load analytics');
        }

        // 4. Load recent submissions
        try {
          const subsRes = await codeforcesApi.getSubmissions({ page: 1, limit: 5 });
          if (subsRes.data.success) {
            setRecentSubs(subsRes.data.data.submissions);
          }
        } catch (e) {
          console.warn('Could not load submissions');
        }

        // 5. Load AI coaching insights
        try {
          const aiRes = await aiApi.getInsights();
          if (aiRes.data.success) {
            setAiInsights(aiRes.data.data);
          }
        } catch (e) {
          console.warn('Could not load AI insights');
        }
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, [user]);

  const handleConnectHandle = async (e) => {
    e.preventDefault();
    if (!handleInput.trim()) return;

    setConnecting(true);
    setConnectError(null);
    try {
      const res = await codeforcesApi.connectHandle(handleInput.trim());
      if (res.data.success) {
        await refreshUser();
        setHandleInput('');
      }
    } catch (err) {
      setConnectError(err.response?.data?.message || err.message || 'Failed to link Codeforces handle');
    } finally {
      setConnecting(false);
    }
  };

  const handleOpenExplain = (problem) => {
    setModalProblem(problem);
    setIsModalOpen(true);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* 1. Header & Welcome */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white flex items-center gap-2.5">
            <span>Welcome back, {user?.name}</span>
            <span className="text-xl">👋</span>
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Personalized coaching and algorithmic training regimen
          </p>
        </div>

        {user?.codeforcesHandle && (
          <div className="flex items-center gap-2">
            <button
              onClick={loadDashboardData}
              className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-white hover:border-slate-700 text-xs font-medium flex items-center gap-1.5 transition"
            >
              <RotateCw className="w-3.5 h-3.5 text-indigo-400" />
              Refresh Dashboard
            </button>
            <Link
              to="/recommendations"
              className="px-4 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium flex items-center gap-1.5 transition shadow-sm"
            >
              <Target className="w-3.5 h-3.5" />
              Today's Regimen
            </Link>
          </div>
        )}
      </div>

      {/* 2. Handle Connection Banner (if not connected) */}
      {!user?.codeforcesHandle && (
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-950/60 via-slate-900 to-slate-950 border border-indigo-500/30 p-8 shadow-2xl">
          <div className="max-w-2xl space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5" />
              Initial Setup Required
            </div>
            <h2 className="text-2xl font-bold text-white tracking-tight">
              Connect your Codeforces handle to unlock AI Coaching
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              AlgoCoach synchronizes your submission history, evaluates your acceptance rate, detects algorithmic weaknesses (e.g. Dynamic Programming, Graph Theory), and calibrates targeted daily practice problems.
            </p>

            {connectError && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                <span>{connectError}</span>
              </div>
            )}

            <form onSubmit={handleConnectHandle} className="flex flex-col sm:flex-row gap-3 pt-2">
              <input
                type="text"
                value={handleInput}
                onChange={(e) => setHandleInput(e.target.value)}
                placeholder="Enter Codeforces handle (e.g. tourist, Benq)"
                className="px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-slate-100 placeholder-slate-500 text-sm font-mono focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 flex-1"
              />
              <button
                type="submit"
                disabled={connecting}
                className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-sm transition disabled:opacity-50 flex items-center justify-center gap-2 shadow-lg shadow-indigo-600/30"
              >
                {connecting ? <RotateCw className="w-4 h-4 animate-spin" /> : 'Connect & Sync'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* 3. Performance Metrics Grid */}
      {user?.codeforcesHandle && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {/* Rating Card */}
          <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800 flex flex-col justify-between backdrop-blur-sm">
            <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
              <span>Codeforces Rating</span>
              <Trophy className="w-4 h-4 text-amber-400" />
            </div>
            <div className="mt-4 flex items-baseline gap-2">
              <span className="text-3xl font-extrabold font-mono text-white">
                {cfProfile?.rating || analytics?.currentRating || 0}
              </span>
              <RatingBadge rating={cfProfile?.rating || analytics?.currentRating || 0} />
            </div>
            <div className="mt-2 text-xs text-slate-400 flex items-center gap-1 font-mono">
              <span>Max:</span>
              <span className="font-semibold text-slate-300">
                {cfProfile?.maxRating || analytics?.maxRating || 0}
              </span>
              <span className="capitalize text-slate-500 ml-1">
                ({cfProfile?.rank || 'Unrated'})
              </span>
            </div>
          </div>

          {/* Solved Problems Card */}
          <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800 flex flex-col justify-between backdrop-blur-sm">
            <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
              <span>Problems Solved</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="mt-4 flex items-baseline gap-2">
              <span className="text-3xl font-extrabold font-mono text-white">
                {analytics?.totalSolved || 0}
              </span>
              <span className="text-xs text-emerald-400 font-medium">Unique</span>
            </div>
            <div className="mt-2 text-xs text-slate-400 font-mono">
              From {analytics?.totalSubmissions || 0} total submissions
            </div>
          </div>

          {/* Acceptance Rate Card */}
          <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800 flex flex-col justify-between backdrop-blur-sm">
            <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
              <span>Accuracy / AC Rate</span>
              <TrendingUp className="w-4 h-4 text-cyan-400" />
            </div>
            <div className="mt-4 flex items-baseline gap-2">
              <span className="text-3xl font-extrabold font-mono text-white">
                {analytics?.acceptanceRate || 0}%
              </span>
              <span className="text-xs text-cyan-400 font-medium font-mono">Acceptance</span>
            </div>
            <div className="mt-2 text-xs text-slate-400 font-mono">
              Passed tests ratio
            </div>
          </div>

          {/* Calibrated Target Card */}
          <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800 flex flex-col justify-between backdrop-blur-sm">
            <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
              <span>Target Difficulty</span>
              <Target className="w-4 h-4 text-indigo-400" />
            </div>
            <div className="mt-4 flex items-baseline gap-2">
              <span className="text-2xl font-extrabold font-mono text-indigo-300">
                {analytics?.recommendedDifficultyMin || 800} – {analytics?.recommendedDifficultyMax || 1400}
              </span>
            </div>
            <div className="mt-2 text-xs text-slate-400 font-mono">
              Active training sweet spot
            </div>
          </div>
        </div>
      )}

      {/* 4. AI Coaching Insight Banner */}
      {aiInsights && (
        <div className="p-6 rounded-3xl bg-indigo-950/20 border border-indigo-500/20 relative overflow-hidden backdrop-blur-md">
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 rounded-2xl bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400 flex-shrink-0 mt-0.5">
              <Sparkles className="w-5 h-5" />
            </div>
            <div className="space-y-2 flex-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-indigo-400 tracking-wider uppercase">
                  Daily AI Coach Assessment
                </span>
                <Link
                  to="/coach"
                  className="text-xs text-indigo-400 hover:text-indigo-300 font-medium flex items-center gap-1"
                >
                  Full Coaching Report &rarr;
                </Link>
              </div>
              <p className="text-slate-200 text-sm leading-relaxed">{aiInsights.summary}</p>
              {aiInsights.actionableTip && (
                <div className="pt-2 text-xs text-slate-300 flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded-md bg-indigo-500/20 text-indigo-300 font-semibold font-mono">
                    Today's Regimen Tip
                  </span>
                  <span>{aiInsights.actionableTip}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 5. Main Split View: POTD + Weakness Radar */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left: Problem of the Day (2 cols) */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Flame className="w-5 h-5 text-amber-500" />
              Problem of the Day
            </h2>
            <Link
              to="/recommendations"
              className="text-xs text-indigo-400 hover:text-indigo-300 font-medium flex items-center gap-1"
            >
              View Analysis &rarr;
            </Link>
          </div>

          {recommendations?.problemOfTheDay ? (
            <div className="p-6 rounded-3xl bg-slate-900/60 border border-slate-800 space-y-5 hover:border-slate-700 transition">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <RatingBadge rating={recommendations.problemOfTheDay.rating} showLabel />
                    <span className="text-xs font-mono text-slate-400">
                      #{recommendations.problemOfTheDay.problemId}
                    </span>
                  </div>
                  <h3 className="text-xl font-bold text-white mt-1.5">
                    {recommendations.problemOfTheDay.name}
                  </h3>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleOpenExplain(recommendations.problemOfTheDay)}
                    className="px-3.5 py-2 rounded-xl bg-indigo-600/10 hover:bg-indigo-600/20 text-indigo-400 border border-indigo-500/20 text-xs font-medium flex items-center gap-1.5 transition"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    AI Hint
                  </button>
                  <a
                    href={recommendations.problemOfTheDay.url}
                    target="_blank"
                    rel="noreferrer"
                    className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium flex items-center gap-1.5 transition shadow-sm"
                  >
                    Solve on Codeforces
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>

              <p className="text-sm text-slate-300 bg-slate-950/40 p-4 rounded-2xl border border-slate-800/80">
                {recommendations.problemOfTheDay.reason}
              </p>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800">
                <div className="flex flex-wrap gap-1.5">
                  {(recommendations.problemOfTheDay.tags || []).map((t) => (
                    <span
                      key={t}
                      className="px-2.5 py-1 rounded-lg text-xs font-mono bg-slate-800 text-slate-300 border border-slate-700/60"
                    >
                      {t}
                    </span>
                  ))}
                </div>
                <div className="text-xs text-slate-400 font-mono">
                  Calibrated Match Score: {recommendations.problemOfTheDay.score} pts
                </div>
              </div>
            </div>
          ) : (
            <div className="p-8 rounded-3xl bg-slate-900/40 border border-slate-800 text-center text-slate-400 text-sm">
              Connect your Codeforces handle to generate today's Problem of the Day.
            </div>
          )}

          {/* 5 Practice Problems Preview */}
          <div className="pt-4 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-indigo-400" />
                Personalized Practice Problems
              </h3>
              <Link
                to="/practice"
                className="text-xs text-indigo-400 hover:text-indigo-300 font-medium"
              >
                View all 5 &rarr;
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-2.5">
              {(recommendations?.practiceProblems || []).slice(0, 3).map((p) => (
                <div
                  key={p.problemId}
                  className="p-4 rounded-2xl bg-slate-900/40 border border-slate-800/80 hover:border-slate-700 flex items-center justify-between gap-4 transition"
                >
                  <div className="flex items-center gap-3">
                    <RatingBadge rating={p.rating} />
                    <div>
                      <a
                        href={p.url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-sm font-semibold text-slate-200 hover:text-indigo-400 transition"
                      >
                        {p.name}
                      </a>
                      <div className="text-xs text-slate-400 flex items-center gap-2 mt-0.5">
                        <span className="font-mono">#{p.problemId}</span>
                        <span>•</span>
                        <span>{p.tagTargeted}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleOpenExplain(p)}
                      className="p-2 rounded-lg text-slate-400 hover:text-indigo-400 hover:bg-slate-800 transition"
                      title="AI Approach Hint"
                    >
                      <Sparkles className="w-4 h-4" />
                    </button>
                    <a
                      href={p.url}
                      target="_blank"
                      rel="noreferrer"
                      className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Weakness Radar & Tags (1 col) */}
        <div className="space-y-6">
          {/* Weak Tags Alert Box */}
          <div className="p-6 rounded-3xl bg-slate-900/60 border border-slate-800 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-white text-sm flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-400" />
                Detected Weak Areas
              </h3>
              <Link to="/analytics" className="text-xs text-indigo-400 hover:text-indigo-300">
                Details &rarr;
              </Link>
            </div>

            {analytics?.weakTags && analytics.weakTags.length > 0 ? (
              <div className="space-y-3">
                {analytics.weakTags.map((wt) => (
                  <div
                    key={wt.tag}
                    className="p-3.5 rounded-xl bg-slate-950/60 border border-rose-500/20 space-y-1.5"
                  >
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span className="text-slate-200 capitalize">{wt.tag}</span>
                      <span className="text-rose-400 font-mono">
                        {(wt.failureRate * 100).toFixed(0)}% Error Rate
                      </span>
                    </div>
                    <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
                      <div
                        className="bg-rose-500 h-1.5 rounded-full"
                        style={{ width: `${wt.failureRate * 100}%` }}
                      ></div>
                    </div>
                    <div className="text-[11px] text-slate-400 flex justify-between font-mono">
                      <span>{wt.attempts} attempts</span>
                      <span>{wt.solved} solved</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-slate-950/40 text-center text-xs text-slate-400">
                No acute weak tags flagged. Keep solving varied problems!
              </div>
            )}
          </div>

          {/* Strong Tags */}
          <div className="p-6 rounded-3xl bg-slate-900/60 border border-slate-800 space-y-4">
            <h3 className="font-bold text-white text-sm flex items-center gap-2">
              <Award className="w-4 h-4 text-emerald-400" />
              Demonstrated Strengths
            </h3>

            {analytics?.strongTags && analytics.strongTags.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {analytics.strongTags.map((st) => (
                  <span
                    key={st.tag}
                    className="px-3 py-1.5 rounded-xl text-xs font-mono font-medium bg-emerald-500/10 border border-emerald-500/20 text-emerald-400"
                  >
                    ✓ {st.tag} ({(st.successRate * 100).toFixed(0)}% AC)
                  </span>
                ))}
              </div>
            ) : (
              <div className="text-xs text-slate-400">
                Continue submitting to establish verified strong tags.
              </div>
            )}
          </div>

          {/* Recent Submissions Snippet */}
          <div className="p-6 rounded-3xl bg-slate-900/60 border border-slate-800 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-white text-sm">Recent Activity</h3>
              <Link to="/submissions" className="text-xs text-indigo-400 hover:text-indigo-300">
                View all &rarr;
              </Link>
            </div>

            <div className="space-y-2">
              {recentSubs.length > 0 ? (
                recentSubs.map((sub) => (
                  <div
                    key={sub._id}
                    className="p-3 rounded-xl bg-slate-950/40 border border-slate-800/60 flex items-center justify-between text-xs"
                  >
                    <div className="truncate max-w-[140px] text-slate-300 font-medium">
                      {sub.problemName}
                    </div>
                    <VerdictBadge verdict={sub.verdict} />
                  </div>
                ))
              ) : (
                <div className="text-xs text-slate-400 text-center py-2">
                  No submissions recorded yet.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* AI Explanation Modal */}
      <ExplainModal
        problem={modalProblem}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
      />
    </div>
  );
};

export default Dashboard;
