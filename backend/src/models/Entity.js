const mongoose = require('mongoose');
const crypto = require('crypto');

const entitySchema = new mongoose.Schema(
  {
    _id: { type: String, default: () => 'ent-' + crypto.randomBytes(5).toString('hex') },
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    category: {
      type: String,
      enum: ['organization', 'institute', 'company'],
      required: true,
      index: true,
    },
    logoUrl: { type: String, default: '' },
    bannerUrl: { type: String, default: '' },
    logoAdjust: {
      zoom: { type: Number, default: 1 },
      x: { type: Number, default: 50 },
      y: { type: Number, default: 50 },
      fit: { type: String, enum: ['contain', 'cover'], default: 'contain' },
    },
    bannerAdjust: {
      zoom: { type: Number, default: 1 },
      x: { type: Number, default: 50 },
      y: { type: Number, default: 50 },
      fit: { type: String, enum: ['contain', 'cover'], default: 'cover' },
    },
    description: { type: String, default: '' },
    tagline: { type: String, default: 'Connect. Collaborate. Build Better Teams.' },
    website: { type: String, default: '' },
    city: { type: String, default: '' },
    state: { type: String, default: '' },
    country: { type: String, default: 'India' },
    approvedDomains: [{ type: String, lowercase: true, trim: true }],
    registrationPolicy: {
      type: String,
      enum: ['open', 'official_email_required', 'admin_approval_required'],
      default: 'open',
      index: true,
    },
    studentIdRequired: { type: Boolean, default: false },
    isVerified: { type: Boolean, default: false, index: true },
    status: {
      type: String,
      enum: ['active', 'inactive', 'pending'],
      default: 'active',
      index: true,
    },
    approvalStatus: {
      type: String,
      enum: ['approved', 'pending', 'rejected'],
      default: 'approved',
      index: true,
    },
    adminUserId: { type: String, ref: 'User', default: '' },
    settings: {
      maxTeamSize: { type: Number, default: 5 },
      allowTeamCreation: { type: Boolean, default: true },
      allowExternalCompetitions: { type: Boolean, default: false },
      requireOfficialEmailOtp: { type: Boolean, default: false },
    },
    createdBy: { type: String, ref: 'User', default: 'system' },
  },
  { timestamps: true }
);

entitySchema.index({ category: 1, status: 1, approvalStatus: 1 });

module.exports = mongoose.models.Entity || mongoose.model('Entity', entitySchema);
