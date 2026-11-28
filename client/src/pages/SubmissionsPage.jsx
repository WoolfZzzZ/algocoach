import React, { useState, useEffect } from 'react';
import {
  History,
  Filter,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  RotateCw,
} from 'lucide-react';
import { codeforcesApi } from '../services/api';
import VerdictBadge from '../components/VerdictBadge';
import RatingBadge from '../components/RatingBadge';

export const SubmissionsPage = () => {
  const [submissions, setSubmissions] = useState([]);
  const [pagination, setPagination] = useState({ currentPage: 1, totalPages: 1 });
  const [verdictFilter, setVerdictFilter] = useState('');
  const [loading, setLoading] = useState(true);

  const loadSubmissions = async (page = 1, verdict = '') => {
    setLoading(true);
    try {
      const params = { page, limit: 20 };
      if (verdict) params.verdict = verdict;

      const res = await codeforcesApi.getSubmissions(params);
      if (res.data.success) {
        setSubmissions(res.data.data.submissions);
        setPagination(res.data.data.pagination);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSubmissions(pagination.currentPage, verdictFilter);
  }, [pagination.currentPage, verdictFilter]);

  const verdicts = [
    { label: 'All Verdicts', value: '' },
    { label: 'Accepted (OK)', value: 'OK' },
    { label: 'Wrong Answer', value: 'WRONG_ANSWER' },
    { label: 'Time Limit', value: 'TIME_LIMIT_EXCEEDED' },
    { label: 'Memory Limit', value: 'MEMORY_LIMIT_EXCEEDED' },
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-indigo-400 font-mono text-xs font-semibold uppercase tracking-wider mb-1">
            <History className="w-4 h-4" />
            Audit & Traceability
          </div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight">
            Submission History
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Deduplicated log of Codeforces attempts tracked by AlgoCoach
          </p>
        </div>

        {/* Filter */}
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-slate-400" />
          <select
            value={verdictFilter}
            onChange={(e) => {
              setVerdictFilter(e.target.value);
              setPagination((prev) => ({ ...prev, currentPage: 1 }));
            }}
            className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-200 text-xs font-medium focus:outline-none focus:border-indigo-500"
          >
            {verdicts.map((v) => (
              <option key={v.value} value={v.value}>
                {v.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950/80 border-b border-slate-800 text-slate-400 font-mono uppercase tracking-wider">
              <tr>
                <th className="py-3 px-4"># ID</th>
                <th className="py-3 px-4">Problem</th>
                <th className="py-3 px-4">Rating</th>
                <th className="py-3 px-4">Verdict</th>
                <th className="py-3 px-4">Time</th>
                <th className="py-3 px-4">Memory</th>
                <th className="py-3 px-4">Submitted</th>
                <th className="py-3 px-4 text-right">CF Link</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {loading ? (
                <tr>
                  <td colSpan="8" className="py-12 text-center text-slate-400">
                    Loading submissions...
                  </td>
                </tr>
              ) : submissions.length > 0 ? (
                submissions.map((sub) => (
                  <tr key={sub._id} className="hover:bg-slate-800/40 transition">
                    <td className="py-3 px-4 font-mono text-slate-400">
                      {sub.cfSubmissionId}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-200">{sub.problemName}</div>
                      <div className="text-[11px] font-mono text-slate-400">{sub.problemId}</div>
                    </td>
                    <td className="py-3 px-4">
                      <RatingBadge rating={sub.rating} />
                    </td>
                    <td className="py-3 px-4">
                      <VerdictBadge verdict={sub.verdict} />
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-300">
                      {sub.timeConsumedMillis} ms
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-300">
                      {(sub.memoryConsumedBytes / 1024 / 1024).toFixed(1)} MB
                    </td>
                    <td className="py-3 px-4 text-slate-400 font-mono text-[11px]">
                      {new Date(sub.creationTimeSeconds * 1000).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <a
                        href={`https://codeforces.com/contest/${sub.contestId}/submission/${sub.cfSubmissionId}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-indigo-400 hover:text-indigo-300 transition"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="8" className="py-12 text-center text-slate-400">
                    No submissions found matching filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
        <div className="px-6 py-4 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400 bg-slate-950/40">
          <div>
            Page {pagination.currentPage} of {pagination.totalPages} (
            {pagination.totalSubmissions || 0} total)
          </div>
          <div className="flex items-center gap-2">
            <button
              disabled={pagination.currentPage <= 1}
              onClick={() =>
                setPagination((p) => ({ ...p, currentPage: Math.max(1, p.currentPage - 1) }))
              }
              className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 disabled:opacity-40 hover:bg-slate-800 text-slate-300 transition"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              disabled={pagination.currentPage >= pagination.totalPages}
              onClick={() =>
                setPagination((p) => ({
                  ...p,
                  currentPage: Math.min(pagination.totalPages, p.currentPage + 1),
                }))
              }
              className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 disabled:opacity-40 hover:bg-slate-800 text-slate-300 transition"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SubmissionsPage;
