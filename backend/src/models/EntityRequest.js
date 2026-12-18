const mongoose = require('mongoose');
const crypto = require('crypto');

const entityRequestSchema = new mongoose.Schema(
  {
    _id: { type: String, default: () => 'ereq-' + crypto.randomBytes(5).toString('hex') },
    name: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: ['organization', 'institute', 'company'],
      required: true,
      index: true,
    },
    officialDomain: { type: String, default: '', lowercase: true, trim: true },
    website: { type: String, default: '', trim: true },
    city: { type: String, default: '', trim: true },
    state: { type: String, default: '', trim: true },
    country: { type: String, default: 'India', trim: true },
    requesterName: { type: String, required: true, trim: true },
    requesterEmail: { type: String, required: true, lowercase: true, trim: true },
    requesterPhone: { type: String, default: '', trim: true },
    requesterRole: { type: String, default: 'Representative', trim: true },
    reason: { type: String, default: '' },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
      index: true,
    },
    rejectionReason: { type: String, default: '' },
    reviewedBy: { type: String, ref: 'User', default: '' },
    reviewedAt: { type: Date },
    createdEntityId: { type: String, ref: 'Entity', default: '' },
  },
  { timestamps: true }
);

module.exports = mongoose.models.EntityRequest || mongoose.model('EntityRequest', entityRequestSchema);
