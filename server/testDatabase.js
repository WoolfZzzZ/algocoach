import mongoose from 'mongoose';
import { connectDB, disconnectDB } from './config/db.js';
import {
  User,
  CodeforcesProfile,
  Problem,
  Submission,
  Analytics,
  Recommendation,
} from './models/index.js';

const runDatabaseTests = async () => {
  console.log('========================================================');
  console.log('   STAGE 3: MONGODB DATABASE SCHEMA & INDEX TESTS       ');
  console.log('========================================================\n');

  try {
    await connectDB();

    console.log('[Setup] Synchronizing schema indexes on MongoDB...');
    await User.syncIndexes();
    await CodeforcesProfile.syncIndexes();
    await Problem.syncIndexes();
    await Submission.syncIndexes();
    await Analytics.syncIndexes();
    await Recommendation.syncIndexes();
    console.log('✓ All 6 collection indexes successfully synchronized.\n');

    // Clean prior test artifacts
    const testEmail = 'db_tester@algocoach.test';
    await User.deleteMany({ email: testEmail });
    await Problem.deleteMany({ problemId: '9999-Z' });

    // Test 1: User creation
    console.log('[Test 1] Creating User...');
    const user = await User.create({
      name: 'Test Coder',
      email: testEmail,
      passwordHash: '$2a$10$abcdefghijklmnopqrstuvwxyz1234567890',
      codeforcesHandle: 'tourist',
    });
    console.log(`✓ User created with ID: ${user._id}`);

    // Test 2: CodeforcesProfile creation
    console.log('[Test 2] Creating CodeforcesProfile...');
    const profile = await CodeforcesProfile.create({
      userId: user._id,
      handle: 'tourist',
      rating: 3800,
      maxRating: 4009,
      rank: 'legendary grandmaster',
      maxRank: 'tourist',
      avatar: 'https://userpic.codeforces.org/avatar.jpg',
    });
    console.log(`✓ CodeforcesProfile created for handle: ${profile.handle}`);

    // Test 3: Problem creation
    console.log('[Test 3] Creating Canonical Problem...');
    const problem = await Problem.create({
      problemId: '9999-Z',
      contestId: 9999,
      index: 'Z',
      name: 'Algorithm Mastery Challenge',
      rating: 1900,
      tags: ['dp', 'greedy', 'trees'],
    });
    console.log(`✓ Problem stored: ${problem.problemId} (${problem.name})`);

    // Test 4: Submission creation
    console.log('[Test 4] Storing initial Submission...');
    const sub = await Submission.create({
      userId: user._id,
      cfSubmissionId: 88812345,
      contestId: 9999,
      problemId: problem.problemId,
      problemName: problem.name,
      rating: problem.rating,
      tags: problem.tags,
      verdict: 'OK',
      creationTimeSeconds: Math.floor(Date.now() / 1000),
    });
    console.log(`✓ Submission stored: cfSubmissionId ${sub.cfSubmissionId}`);

    // Test 5: STRICT DEDUPLICATION Enforcement
    console.log('[Test 5] Testing Submission Deduplication Enforcement...');
    try {
      await Submission.create({
        userId: user._id,
        cfSubmissionId: 88812345, // Duplicate submission ID for same user
        contestId: 9999,
        problemId: problem.problemId,
        problemName: problem.name,
        verdict: 'OK',
        creationTimeSeconds: Math.floor(Date.now() / 1000),
      });
      throw new Error('FAILED: Duplicate submission was allowed!');
    } catch (err) {
      if (err.code === 11000) {
        console.log('✓ Successfully caught duplicate submission via compound unique index (E11000)!');
      } else {
        throw err;
      }
    }

    // Test 6: Analytics creation
    console.log('[Test 6] Creating Analytics document...');
    const analytics = await Analytics.create({
      userId: user._id,
      currentRating: 3800,
      maxRating: 4009,
      totalSubmissions: 1,
      totalSolved: 1,
      acceptanceRate: 100,
      solvedByRating: { '1900': 1 },
      solvedByTag: { dp: 1, greedy: 1 },
      weakTags: [{ tag: 'geometry', attempts: 5, solved: 1, failureRate: 0.8 }],
    });
    console.log(`✓ Analytics document created with weak tag: ${analytics.weakTags[0].tag}`);

    // Test 7: Recommendation creation
    console.log('[Test 7] Creating Recommendation document...');
    const todayStr = '2026-10-04';
    const rec = await Recommendation.create({
      userId: user._id,
      date: todayStr,
      problemOfTheDay: {
        problemId: '9999-Z',
        contestId: 9999,
        index: 'Z',
        name: 'Algorithm Mastery Challenge',
        rating: 1900,
        tags: ['dp'],
        url: 'https://codeforces.com/problemset/problem/9999/Z',
        score: 95,
        reason: 'Targeting DP dynamic programming growth',
      },
      practiceProblems: [
        { problemId: '1001-A', contestId: 1001, index: 'A', name: 'P1', rating: 1800, tags: ['dp'], url: 'https://cf.com', score: 90 },
        { problemId: '1002-B', contestId: 1002, index: 'B', name: 'P2', rating: 1850, tags: ['graphs'], url: 'https://cf.com', score: 85 },
        { problemId: '1003-C', contestId: 1003, index: 'C', name: 'P3', rating: 1900, tags: ['trees'], url: 'https://cf.com', score: 80 },
        { problemId: '1004-D', contestId: 1004, index: 'D', name: 'P4', rating: 1950, tags: ['greedy'], url: 'https://cf.com', score: 75 },
        { problemId: '1005-E', contestId: 1005, index: 'E', name: 'P5', rating: 2000, tags: ['math'], url: 'https://cf.com', score: 70 },
      ],
      aiInsights: {
        summary: 'Excellent work in DP, focus on geometry next.',
      },
    });
    console.log(`✓ Recommendation document created for date: ${rec.date}`);

    // Test 8: Recommendation Idempotency
    console.log('[Test 8] Testing Recommendation Daily Idempotency...');
    try {
      await Recommendation.create({
        userId: user._id,
        date: todayStr,
        problemOfTheDay: rec.problemOfTheDay,
        practiceProblems: rec.practiceProblems,
      });
      throw new Error('FAILED: Duplicate daily recommendation was allowed!');
    } catch (err) {
      if (err.code === 11000) {
        console.log('✓ Successfully caught duplicate daily recommendation bundle via compound unique index (E11000)!');
      } else {
        throw err;
      }
    }

    // Cleanup
    await User.deleteMany({ email: testEmail });
    await CodeforcesProfile.deleteMany({ userId: user._id });
    await Problem.deleteMany({ problemId: '9999-Z' });
    await Submission.deleteMany({ userId: user._id });
    await Analytics.deleteMany({ userId: user._id });
    await Recommendation.deleteMany({ userId: user._id });
    console.log('✓ Test cleanup complete.\n');

    console.log('========================================================');
    console.log(' ALL STAGE 3 DATABASE CHECKS PASSED SUCCESSFULLY!       ');
    console.log('========================================================\n');
  } catch (error) {
    console.error('Database Test Failed:', error);
    process.exit(1);
  } finally {
    await disconnectDB();
  }
};

runDatabaseTests();
