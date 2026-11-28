import axios from 'axios';
import { Problem, Submission, Analytics, Recommendation, CodeforcesProfile } from '../../models/index.js';

/**
 * Ensure sufficient candidate problems exist in the local database
 */
export const ensureProblemCatalog = async () => {
  const count = await Problem.countDocuments({ rating: { $ne: null } });
  if (count >= 30) {
    return count;
  }

  console.log('[Recommendation Engine] Populating problem catalog from Codeforces API...');
  try {
    const res = await axios.get('https://codeforces.com/api/problemset.problems', {
      timeout: 10000,
    });

    if (res.data.status === 'OK' && res.data.result && res.data.result.problems) {
      const rawProblems = res.data.result.problems;
      const ops = [];

      for (const p of rawProblems.slice(0, 300)) {
        if (!p.contestId || !p.index || !p.rating) continue;
        const problemId = `${p.contestId}-${p.index}`;
        ops.push({
          updateOne: {
            filter: { problemId },
            update: {
              $set: {
                contestId: p.contestId,
                index: p.index,
                name: p.name,
                type: p.type || 'PROGRAMMING',
                points: p.points || null,
                rating: p.rating,
                tags: p.tags || [],
                url: `https://codeforces.com/problemset/problem/${p.contestId}/${p.index}`,
              },
            },
            upsert: true,
          },
        });
      }

      if (ops.length > 0) {
        await Problem.bulkWrite(ops, { ordered: false });
        console.log(`[Recommendation Engine] Ingested ${ops.length} catalog problems.`);
      }
    }
  } catch (err) {
    console.warn(`[Recommendation Engine] Codeforces problemset fetch skipped: ${err.message}`);
  }

  return await Problem.countDocuments();
};

/**
 * Format today's date as YYYY-MM-DD
 */
export const getTodayDateString = () => {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

/**
 * Deterministic scoring algorithm for candidate problem
 */
export const scoreCandidateProblem = ({
  problem,
  targetRating,
  weakTagsSet,
  strongTagsSet,
  recentAttemptIdsSet,
}) => {
  let score = 100;

  // 1. Difficulty suitability (max 40 pts)
  const diff = Math.abs((problem.rating || 1200) - targetRating);
  const difficultyScore = Math.max(0, 40 - diff * 0.1);
  score += difficultyScore;

  // 2. Weak tag relevance (+50 pts)
  const problemTags = Array.isArray(problem.tags) ? problem.tags : [];
  const hitsWeakTag = problemTags.some((tag) => weakTagsSet.has(tag));
  if (hitsWeakTag) {
    score += 50;
  }

  // 3. Diversity/familiarity bonus (+15 pts for strong tags)
  const hitsStrongTag = problemTags.some((tag) => strongTagsSet.has(tag));
  if (hitsStrongTag && !hitsWeakTag) {
    score += 15;
  }

  // 4. Penalty for recently attempted but unsolved (-30 pts)
  if (recentAttemptIdsSet.has(problem.problemId)) {
    score -= 30;
  }

  return Math.round(score);
};

/**
 * Generate personalized recommendations (1 POTD + 5 practice problems)
 * @param {string} userId
 * @param {boolean} forceRefresh
 * @returns {Promise<object>} Recommendation document
 */
export const generateRecommendations = async (userId, forceRefresh = false) => {
  const todayStr = getTodayDateString();

  // Check if today's recommendation already exists
  if (!forceRefresh) {
    const existing = await Recommendation.findOne({ userId, date: todayStr });
    if (existing) {
      return existing;
    }
  }

  // 1. Ensure problem catalog is populated
  await ensureProblemCatalog();

  // 2. Fetch user profile, analytics, and solved problems
  const [profile, analytics, solvedSubmissions, recentSubmissions] = await Promise.all([
    CodeforcesProfile.findOne({ userId }),
    Analytics.findOne({ userId }),
    Submission.find({ userId, verdict: 'OK' }).select('problemId').lean(),
    Submission.find({ userId }).sort({ creationTimeSeconds: -1 }).limit(30).select('problemId').lean(),
  ]);

  const currentRating = profile?.rating || analytics?.currentRating || 1200;
  const solvedProblemIds = new Set(solvedSubmissions.map((s) => s.problemId));
  const recentAttemptIds = new Set(recentSubmissions.map((s) => s.problemId));

  const weakTagsList = (analytics?.weakTags || []).map((t) => t.tag);
  const strongTagsList = (analytics?.strongTags || []).map((t) => t.tag);
  const weakTagsSet = new Set(weakTagsList);
  const strongTagsSet = new Set(strongTagsList);

  const primaryWeakTag = weakTagsList[0] || 'implementation';
  const secondaryWeakTag = weakTagsList[1] || 'dp';

  // 3. Query candidate problems from DB that are NOT already solved
  const candidatePool = await Problem.find({
    problemId: { $nin: Array.from(solvedProblemIds) },
    rating: { $ne: null, $gte: Math.max(800, currentRating - 300), $lte: currentRating + 400 },
  }).lean();

  if (candidatePool.length < 6) {
    // If pool is limited, widen rating bounds
    const fallbackPool = await Problem.find({
      problemId: { $nin: Array.from(solvedProblemIds) },
    })
      .limit(50)
      .lean();
    candidatePool.push(...fallbackPool);
  }

  // 4. Score all candidates
  const scoredCandidates = candidatePool.map((problem) => ({
    problem,
    score: scoreCandidateProblem({
      problem,
      targetRating: currentRating,
      weakTagsSet,
      strongTagsSet,
      recentAttemptIdsSet: recentAttemptIds,
    }),
  }));

  // Sort descending by score
  scoredCandidates.sort((a, b) => b.score - a.score);

  // 5. Select Problem of the Day (Target rating: currentRating + 100, targeting weak tag if possible)
  const potdTargetRating = currentRating + 100;
  let potdCandidate = scoredCandidates.find(
    (c) =>
      c.problem.tags.includes(primaryWeakTag) &&
      Math.abs((c.problem.rating || currentRating) - potdTargetRating) <= 200
  );

  if (!potdCandidate && scoredCandidates.length > 0) {
    potdCandidate = scoredCandidates[0];
  }

  const potd = {
    problemId: potdCandidate.problem.problemId,
    contestId: potdCandidate.problem.contestId,
    index: potdCandidate.problem.index,
    name: potdCandidate.problem.name,
    rating: potdCandidate.problem.rating,
    tags: potdCandidate.problem.tags,
    url: potdCandidate.problem.url,
    score: potdCandidate.score,
    reason: `Problem of the Day: Targets your growth in ${primaryWeakTag} at ${potdCandidate.problem.rating || potdTargetRating} rating.`,
    tagTargeted: primaryWeakTag,
    difficultyDelta: (potdCandidate.problem.rating || currentRating) - currentRating,
  };

  // 6. Select 5 Distinct Practice Problems
  const chosenProblemIds = new Set([potd.problemId]);
  const practiceProblems = [];

  const practiceTargets = [
    { label: 'Confidence Builder', delta: -100, tag: strongTagsList[0] || 'greedy' },
    { label: 'Weakness Target (Primary)', delta: 0, tag: primaryWeakTag },
    { label: 'Weakness Target (Secondary)', delta: 100, tag: secondaryWeakTag },
    { label: 'Skill Expander', delta: 150, tag: 'data structures' },
    { label: 'Grand Challenge', delta: 200, tag: primaryWeakTag },
  ];

  for (const target of practiceTargets) {
    const targetRating = Math.max(800, currentRating + target.delta);

    // Find best match not yet chosen
    let best = null;
    let bestDiff = Infinity;

    for (const item of scoredCandidates) {
      if (chosenProblemIds.has(item.problem.problemId)) continue;

      const pRating = item.problem.rating || targetRating;
      const tagMatch = item.problem.tags.includes(target.tag) ? 0 : 50;
      const ratingDiff = Math.abs(pRating - targetRating) + tagMatch;

      if (ratingDiff < bestDiff) {
        bestDiff = ratingDiff;
        best = item;
      }
    }

    if (!best) {
      // Pick any remaining available candidate
      best = scoredCandidates.find((c) => !chosenProblemIds.has(c.problem.problemId)) || scoredCandidates[0];
    }

    chosenProblemIds.add(best.problem.problemId);

    practiceProblems.push({
      problemId: best.problem.problemId,
      contestId: best.problem.contestId,
      index: best.problem.index,
      name: best.problem.name,
      rating: best.problem.rating,
      tags: best.problem.tags,
      url: best.problem.url,
      score: best.score,
      reason: `${target.label}: ${target.tag} problem at rating ${best.problem.rating || targetRating}`,
      tagTargeted: target.tag,
      difficultyDelta: (best.problem.rating || currentRating) - currentRating,
    });
  }

  // 7. Upsert Recommendation document with unique (userId, date) index
  const recommendationDoc = await Recommendation.findOneAndUpdate(
    { userId, date: todayStr },
    {
      $set: {
        problemOfTheDay: potd,
        practiceProblems,
        aiInsights: {
          summary: `Focus on mastering ${primaryWeakTag} today. You have a curated set of 5 problems calibrated from ${Math.max(800, currentRating - 100)} to ${currentRating + 200}.`,
          strengthsObservation: strongTagsList.length > 0 ? `Strong performance observed in ${strongTagsList.join(', ')}.` : 'Building foundational competencies across tag domains.',
          weaknessAdvice: `Detected elevated error rates on ${weakTagsList.slice(0, 2).join(' & ')}. Practice breaking problems down before coding.`,
          actionableTip: 'Attempt the Problem of the Day under a strict 40-minute simulated contest window.',
        },
        generatedAt: new Date(),
      },
    },
    { new: true, upsert: true }
  );

  return recommendationDoc;
};

export default {
  ensureProblemCatalog,
  scoreCandidateProblem,
  generateRecommendations,
};
