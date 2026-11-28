import mongoose from 'mongoose';

const weakTagSchema = new mongoose.Schema(
  {
    tag: { type: String, required: true },
    attempts: { type: Number, default: 0 },
    solved: { type: Number, default: 0 },
    failureRate: { type: Number, default: 0 }, // e.g. 0.65 for 65%
  },
  { _id: false }
);

const strongTagSchema = new mongoose.Schema(
  {
    tag: { type: String, required: true },
    attempts: { type: Number, default: 0 },
    solved: { type: Number, default: 0 },
    successRate: { type: Number, default: 0 },
  },
  { _id: false }
);

const analyticsSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    currentRating: {
      type: Number,
      default: 0,
    },
    maxRating: {
      type: Number,
      default: 0,
    },
    totalSubmissions: {
      type: Number,
      default: 0,
    },
    totalSolved: {
      type: Number,
      default: 0,
    },
    acceptanceRate: {
      type: Number,
      default: 0, // Percentage, e.g. 58.4
    },
    solvedByRating: {
      type: Map,
      of: Number,
      default: {}, // e.g. { "800": 15, "1200": 32, "1600": 10 }
    },
    solvedByTag: {
      type: Map,
      of: Number,
      default: {}, // e.g. { "dp": 12, "greedy": 25, "graphs": 8 }
    },
    verdictDistribution: {
      type: Map,
      of: Number,
      default: {}, // e.g. { "OK": 45, "WRONG_ANSWER": 20 }
    },
    weakTags: [weakTagSchema],
    strongTags: [strongTagSchema],
    recommendedDifficultyMin: {
      type: Number,
      default: 800,
    },
    recommendedDifficultyMax: {
      type: Number,
      default: 1200,
    },
    lastAnalyzedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (doc, ret) => {
        ret.id = ret._id;
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

export const Analytics = mongoose.model('Analytics', analyticsSchema);
export default Analytics;
