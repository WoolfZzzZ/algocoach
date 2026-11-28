import { GoogleGenerativeAI } from '@google/generative-ai';
import { ENV } from '../../config/env.js';

let genAI = null;
if (ENV.GEMINI_API_KEY && ENV.GEMINI_API_KEY.trim() !== '') {
  genAI = new GoogleGenerativeAI(ENV.GEMINI_API_KEY);
}

/**
 * Generate fallback coaching insights when API key is missing or service is offline
 */
const getFallbackInsights = ({ user, profile, analytics, weakTags }) => {
  const handle = profile?.handle || user?.codeforcesHandle || user?.name || 'Competitor';
  const rating = profile?.rating || analytics?.currentRating || 'Unrated';
  const primaryWeakness = weakTags && weakTags.length > 0 ? weakTags[0].tag : 'Dynamic Programming';
  const secondaryWeakness = weakTags && weakTags.length > 1 ? weakTags[1].tag : 'Graph Algorithms';

  return {
    summary: `Welcome back, ${handle}! At rating ${rating}, our system has targeted today's regimen to boost your problem-solving accuracy on ${primaryWeakness}.`,
    strengthsObservation:
      analytics?.strongTags?.length > 0
        ? `You display steady proficiency in ${analytics.strongTags.map((t) => t.tag).join(', ')}. Keep capitalizing on pattern recognition in these areas.`
        : 'Solid core implementation speed and consistent contest participation.',
    weaknessAdvice: `Your submissions show elevated struggle rates on ${primaryWeakness} and ${secondaryWeakness}. Prioritize invariant identification and state transitions before committing code.`,
    actionableTip: `Solve today's Problem of the Day without looking at the editorial for at least 35 minutes. Work through sample inputs by hand on paper first.`,
    source: 'deterministic-coach',
  };
};

/**
 * Generate personalized AI coaching insights for user
 * @param {object} params
 * @returns {Promise<object>}
 */
export const generateCoachingInsights = async ({ user, profile, analytics, recommendations }) => {
  const weakTags = analytics?.weakTags || [];

  if (!genAI || !ENV.GEMINI_API_KEY) {
    return getFallbackInsights({ user, profile, analytics, weakTags });
  }

  try {
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

    const prompt = `
You are AlgoCoach, an elite competitive programming mentor and Grandmaster coach.
Analyze the following competitive programming student profile:
- Handle: ${profile?.handle || user?.codeforcesHandle || user?.name}
- Current Rating: ${profile?.rating || 'Unrated'} (Max: ${profile?.maxRating || 'Unrated'})
- Total Solved Problems: ${analytics?.totalSolved || 0}
- Acceptance Rate: ${analytics?.acceptanceRate || 0}%
- Identified Weak Algorithmic Tags: ${weakTags.map((w) => `${w.tag} (${(w.failureRate * 100).toFixed(0)}% fail rate)`).join(', ') || 'None specifically flagged'}
- Strong Tags: ${(analytics?.strongTags || []).map((s) => s.tag).join(', ') || 'General implementation'}
- Today's Recommended POTD: ${recommendations?.problemOfTheDay?.name || 'Curated Challenge'} (Rating: ${recommendations?.problemOfTheDay?.rating || 1200})

Respond strictly with valid JSON conforming to this schema (do not wrap in markdown quotes if possible, or use standard json block):
{
  "summary": "1-2 sentence executive assessment of their competitive trajectory",
  "strengthsObservation": "1-2 sentences highlighting where they excel",
  "weaknessAdvice": "Actionable, rigorous algorithmic advice on conquering their primary weakness",
  "actionableTip": "One highly specific training exercise for today's session"
}
`;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();

    const cleanJson = text.replace(/```json/g, '').replace(/```/g, '').trim();
    const parsed = JSON.parse(cleanJson);

    return {
      ...parsed,
      source: 'gemini-ai',
    };
  } catch (error) {
    console.warn(`[Gemini Service] AI generation failed or timed out: ${error.message}. Returning fallback insights.`);
    return getFallbackInsights({ user, profile, analytics, weakTags });
  }
};

/**
 * Explain why a specific problem is recommended and give an algorithmic approach hint
 * @param {object} problem
 * @param {object} userStats
 * @returns {Promise<object>}
 */
export const explainProblemRecommendation = async (problem, userStats = {}) => {
  const fallback = {
    problemId: problem.problemId,
    name: problem.name,
    rating: problem.rating,
    tags: problem.tags,
    approachHint: `Break down the problem constraints. With N ≤ ${problem.rating > 1600 ? '10^5' : '10^3'}, observe whether greedy choice property or overlapping subproblems apply.`,
    growthRationale: `Selected to train pattern recognition on [${(problem.tags || []).join(', ')}] calibrated directly to your current skill boundary.`,
  };

  if (!genAI || !ENV.GEMINI_API_KEY) {
    return fallback;
  }

  try {
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
    const prompt = `
You are AlgoCoach, an algorithmic mentor.
The student has been assigned problem "${problem.name}" (Codeforces ID: ${problem.problemId}, Rating: ${problem.rating || 'unrated'}, Tags: ${(problem.tags || []).join(', ')}).
Provide an algorithmic coaching hint without giving away the full solution.

Respond strictly with JSON:
{
  "approachHint": "A conceptual hint guiding them toward the correct invariant or data structure",
  "growthRationale": "Why solving this specific problem will elevate their rating"
}
`;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const cleanJson = response.text().replace(/```json/g, '').replace(/```/g, '').trim();
    const parsed = JSON.parse(cleanJson);

    return {
      problemId: problem.problemId,
      name: problem.name,
      rating: problem.rating,
      tags: problem.tags,
      ...parsed,
    };
  } catch (err) {
    return fallback;
  }
};

export default {
  generateCoachingInsights,
  explainProblemRecommendation,
};
