import mongoose from 'mongoose';

const recommendedProblemSchema = new mongoose.Schema(
  {
    problemId: { type: String, required: true },
    contestId: { type: Number, required: true },
    index: { type: String, required: true },
    name: { type: String, required: true },
    rating: { type: Number, default: null },
    tags: [String],
    url: { type: String, required: true },
    score: { type: Number, default: 0 },
    reason: { type: String, default: '' },
    tagTargeted: { type: String, default: null },
    difficultyDelta: { type: Number, default: 0 },
  },
  { _id: false }
);

const recommendationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    date: {
      type: String, // Format: YYYY-MM-DD
      required: true,
      index: true,
    },
    problemOfTheDay: {
      type: recommendedProblemSchema,
      required: true,
    },
    practiceProblems: {
      type: [recommendedProblemSchema],
      validate: {
        validator: function (val) {
          return val.length === 5;
        },
        message: 'Must provide exactly 5 practice problems',
      },
    },
    aiInsights: {
      summary: { type: String, default: '' },
      strengthsObservation: { type: String, default: '' },
      weaknessAdvice: { type: String, default: '' },
      actionableTip: { type: String, default: '' },
    },
    generatedAt: {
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

// Idempotency: 1 recommendation bundle per user per calendar day
recommendationSchema.index({ userId: 1, date: 1 }, { unique: true });

export const Recommendation = mongoose.model('Recommendation', recommendationSchema);
export default Recommendation;
