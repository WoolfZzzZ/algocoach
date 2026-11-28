import mongoose from 'mongoose';

const codeforcesProfileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    handle: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    rating: {
      type: Number,
      default: 0,
    },
    maxRating: {
      type: Number,
      default: 0,
    },
    rank: {
      type: String,
      default: 'unrated',
    },
    maxRank: {
      type: String,
      default: 'unrated',
    },
    avatar: {
      type: String,
      default: '',
    },
    titlePhoto: {
      type: String,
      default: '',
    },
    organization: {
      type: String,
      default: '',
    },
    country: {
      type: String,
      default: '',
    },
    city: {
      type: String,
      default: '',
    },
    contribution: {
      type: Number,
      default: 0,
    },
    friendOfCount: {
      type: Number,
      default: 0,
    },
    registrationTimeSeconds: {
      type: Number,
      default: 0,
    },
    lastOnlineTimeSeconds: {
      type: Number,
      default: 0,
    },
    lastFetchedAt: {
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

export const CodeforcesProfile = mongoose.model('CodeforcesProfile', codeforcesProfileSchema);
export default CodeforcesProfile;
