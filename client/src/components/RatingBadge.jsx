import React from 'react';

export const getRatingColor = (rating) => {
  if (!rating || rating === 0) return { text: 'text-gray-400', bg: 'bg-gray-800/60', border: 'border-gray-700', label: 'Unrated' };
  if (rating < 1200) return { text: 'text-gray-300', bg: 'bg-gray-800/80', border: 'border-gray-600', label: 'Newbie' };
  if (rating < 1400) return { text: 'text-emerald-400', bg: 'bg-emerald-950/50', border: 'border-emerald-800', label: 'Pupil' };
  if (rating < 1600) return { text: 'text-cyan-400', bg: 'bg-cyan-950/50', border: 'border-cyan-800', label: 'Specialist' };
  if (rating < 1900) return { text: 'text-blue-400', bg: 'bg-blue-950/50', border: 'border-blue-800', label: 'Expert' };
  if (rating < 2100) return { text: 'text-purple-400', bg: 'bg-purple-950/50', border: 'border-purple-800', label: 'Candidate Master' };
  if (rating < 2400) return { text: 'text-amber-400', bg: 'bg-amber-950/50', border: 'border-amber-700', label: 'Master' };
  return { text: 'text-rose-500', bg: 'bg-rose-950/50', border: 'border-rose-800', label: 'Grandmaster' };
};

export const RatingBadge = ({ rating, showLabel = false, size = 'sm' }) => {
  const { text, bg, border, label } = getRatingColor(rating);
  const sizeClasses = size === 'lg' ? 'px-3 py-1 text-sm' : 'px-2 py-0.5 text-xs';

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-mono font-semibold rounded-md border ${bg} ${border} ${text} ${sizeClasses}`}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-current"></span>
      {rating || 'Unrated'}
      {showLabel && <span className="font-sans font-normal opacity-75 ml-1">({label})</span>}
    </span>
  );
};

export default RatingBadge;
