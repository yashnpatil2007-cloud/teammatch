const mongoose = require('mongoose');
const crypto = require('crypto');

const otpVerificationSchema = new mongoose.Schema(
  {
    _id: { type: String, default: () => 'otp-' + crypto.randomBytes(6).toString('hex') },
    email: { type: String, required: true, lowercase: true, trim: true, index: true },
    entityId: { type: String, ref: 'Entity', required: true, index: true },
    otpHash: { type: String, required: true },
    purpose: { type: String, default: 'official_email_verify' },
    expiresAt: { type: Date, required: true },
    attempts: { type: Number, default: 0 },
    verified: { type: Boolean, default: false },
    verifiedAt: { type: Date },
    verificationToken: { type: String, default: '' },
  },
  { timestamps: true }
);

otpVerificationSchema.index({ email: 1, entityId: 1 });

module.exports = mongoose.models.OtpVerification || mongoose.model('OtpVerification', otpVerificationSchema);
