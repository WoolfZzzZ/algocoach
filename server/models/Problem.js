import mongoose from 'mongoose';

const problemSchema = new mongoose.Schema(
  {
    problemId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true, // Format: `${contestId}-${index}` e.g. "1850-A"
    },
    contestId: {
      type: Number,
      required: true,
      index: true,
    },
    index: {
      type: String,
      required: true,
      trim: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    type: {
      type: String,
      default: 'PROGRAMMING',
    },
    points: {
      type: Number,
      default: null,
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
    solvedCount: {
      type: Number,
      default: 0,
    },
    url: {
      type: String,
      default: '',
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

// Compound index for high performance recommendation queries
problemSchema.index({ rating: 1, tags: 1 });

export const Problem = mongoose.model('Problem', problemSchema);
export default Problem;
