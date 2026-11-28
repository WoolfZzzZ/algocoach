import mongoose from 'mongoose';

const submissionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    cfSubmissionId: {
      type: Number,
      required: true,
      index: true,
    },
    contestId: {
      type: Number,
      default: null,
    },
    problemId: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    problemName: {
      type: String,
      required: true,
      trim: true,
    },
    rating: {
      type: Number,
      default: null,
      index: true,
    },
    tags: {
      type: [String],
      default: [],
      index: true,
    },
    programmingLanguage: {
      type: String,
      default: '',
    },
    verdict: {
      type: String,
      required: true,
      enum: [
        'OK',
        'WRONG_ANSWER',
        'TIME_LIMIT_EXCEEDED',
        'MEMORY_LIMIT_EXCEEDED',
        'COMPILATION_ERROR',
        'RUNTIME_ERROR',
        'CHALLENGED',
        'SKIPPED',
        'TESTING',
        'REJECTED',
        'OTHER',
      ],
      default: 'OTHER',
      index: true,
    },
    passedTestCount: {
      type: Number,
      default: 0,
    },
    timeConsumedMillis: {
      type: Number,
      default: 0,
    },
    memoryConsumedBytes: {
      type: Number,
      default: 0,
    },
    creationTimeSeconds: {
      type: Number,
      required: true,
      index: true,
    },
    submissionDate: {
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

// STRICT DEDUPLICATION: Ensures no duplicate submissions are ever stored per user
submissionSchema.index({ userId: 1, cfSubmissionId: 1 }, { unique: true });

// Query index for solving status and candidate exclusion
submissionSchema.index({ userId: 1, verdict: 1, problemId: 1 });
submissionSchema.index({ userId: 1, creationTimeSeconds: -1 });

export const Submission = mongoose.model('Submission', submissionSchema);
export default Submission;
