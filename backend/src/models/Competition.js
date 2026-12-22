const mongoose = require('mongoose');
const crypto = require('crypto');

const judgeSchema = new mongoose.Schema({
  userId: { type: String, ref: 'User', required: true },
  name: { type: String, default: '' },
  email: { type: String, default: '' },
  expertise: { type: String, default: '' },
  assignedAt: { type: Date, default: Date.now },
});

const winnerSchema = new mongoose.Schema({
  rank: { type: Number, required: true },
  teamId: { type: String, ref: 'Team', required: true },
  teamName: { type: String, default: '' },
  submissionId: { type: String, ref: 'Submission', default: '' },
  projectTitle: { type: String, default: '' },
  score: { type: Number, default: 0 },
  prize: { type: String, default: '' },
  notes: { type: String, default: '' },
});

const roundSchema = new mongoose.Schema({
  _id: { type: String },
  name: { type: String, default: '' },
  description: { type: String, default: '' },
  startDate: { type: Date },
  endDate: { type: Date },
  status: { type: String, enum: ['upcoming', 'active', 'completed'], default: 'upcoming' },
  link: { type: String, default: '' },
});

const faqSchema = new mongoose.Schema({
  _id: { type: String },
  question: { type: String, default: '' },
  answer: { type: String, default: '' },
});

const replySchema = new mongoose.Schema({
  _id: { type: String },
  authorId: { type: String, default: '' },
  authorName: { type: String, default: '' },
  authorRole: { type: String, default: '' },
  text: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now },
});

const discussionSchema = new mongoose.Schema({
  _id: { type: String },
  authorId: { type: String, default: '' },
  authorName: { type: String, default: '' },
  authorRole: { type: String, default: '' },
  text: { type: String, default: '' },
  tag: { type: String, default: 'question' },
  createdAt: { type: Date, default: Date.now },
  replies: [replySchema],
});

const reviewSchema = new mongoose.Schema({
  _id: { type: String },
  userId: { type: String, default: '' },
  userName: { type: String, default: '' },
  userAvatar: { type: String, default: '' },
  rating: { type: Number, min: 1, max: 5, default: 5 },
  comment: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now },
});

const postCommentSchema = new mongoose.Schema({
  _id: { type: String },
  authorId: { type: String, default: '' },
  authorName: { type: String, default: '' },
  authorRole: { type: String, default: '' },
  authorAvatar: { type: String, default: '' },
  text: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now },
});

const postSchema = new mongoose.Schema({
  _id: { type: String },
  authorId: { type: String, default: '' },
  authorName: { type: String, default: '' },
  authorRole: { type: String, default: 'organizer' },
  authorAvatar: { type: String, default: '' },
  caption: { type: String, default: '' },
  imageUrl: { type: String, default: '' },
  tags: [{ type: String }],
  likes: [{ type: String }],
  comments: [postCommentSchema],
  sharesCount: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

const competitionSchema = new mongoose.Schema(
  {
    _id: { type: String, default: () => 'comp-' + crypto.randomBytes(5).toString('hex') },
    entityId: { type: String, ref: 'Entity', default: '', index: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    bannerUrl: { type: String, default: '' },
    rules: { type: String, default: '' },
    eligibility: { type: String, default: 'Open to verified university students and innovators' },
    category: { type: String, default: 'Innovation Challenge', index: true },
    prizePool: { type: String, default: '' },
    isOpen: { type: Boolean, default: false, index: true },
    visibility: { type: String, enum: ['entity', 'open'], default: 'entity' },
    mode: { type: String, enum: ['Online', 'Offline', 'Hybrid'], default: 'Online' },
    fee: { type: String, default: 'Free' },
    contactEmail: { type: String, default: '' },
    contactPhone: { type: String, default: '' },
    whatsappGroupUrl: { type: String, default: '' },
    registrationStart: { type: Date },
    registrationEnd: { type: Date },
    startDate: { type: Date },
    endDate: { type: Date },
    teamSizeMin: { type: Number, default: 2, min: 1 },
    teamSizeMax: { type: Number, default: 5, min: 1 },
    status: {
      type: String,
      enum: ['draft', 'published', 'ongoing', 'closed'],
      default: 'published',
      index: true,
    },
    organizer: { type: String, ref: 'User', index: true },
    assignedOrganizers: [{ type: String, ref: 'User' }],
    judges: [judgeSchema],
    resultsPublished: { type: Boolean, default: false },
    winners: [winnerSchema],
    rounds: [roundSchema],
    faqs: [faqSchema],
    discussions: [discussionSchema],
    likes: [{ type: String }],
    sharesCount: { type: Number, default: 0 },
    reviews: [reviewSchema],
    posts: [postSchema],
    createdBy: { type: String, ref: 'User' },
  },
  { timestamps: true }
);

competitionSchema.index({ status: 1, organizer: 1 });
competitionSchema.index({ isOpen: 1, status: 1 });

module.exports = mongoose.models.Competition || mongoose.model('Competition', competitionSchema);
