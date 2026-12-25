const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const { db, save, uid, now } = require('../data/store');
const { isEmailDomainAllowed } = require('../middleware/tenant');

const OTP_EXPIRY_MINUTES = 10;
const MAX_OTP_ATTEMPTS = 5;

const hashOtp = (otp) =>
  crypto.createHash('sha256').update(String(otp)).digest('hex');

/**
 * Generates a 6-digit OTP, stores a SHA-256 hash in otpVerifications,
 * and dispatches email via configured SMTP or secure dev preview mode.
 */
async function sendOfficialEmailOtp({ email, entity }) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(cleanEmail)) {
    throw Object.assign(new Error('Please enter a valid official email address.'), { status: 400 });
  }

  if (entity.approvedDomains && entity.approvedDomains.length > 0) {
    if (!isEmailDomainAllowed(cleanEmail, entity.approvedDomains)) {
      throw Object.assign(
        new Error(`Email domain is not in ${entity.name}'s approved domains (${entity.approvedDomains.join(', ')}).`),
        { status: 400 }
      );
    }
  }

  db.otpVerifications = db.otpVerifications || [];

  // Rate limit: 30 seconds cooldown between OTP requests for same email+entity
  const recent = db.otpVerifications
    .filter((o) => o.email === cleanEmail && o.entityId === entity._id && !o.verified)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))[0];

  if (recent && Date.now() - new Date(recent.createdAt).getTime() < 25 * 1000) {
    throw Object.assign(new Error('Please wait a few seconds before requesting another OTP.'), { status: 429 });
  }

  const otpCode = String(crypto.randomInt(100000, 1000000));
  const record = {
    _id: 'otp-' + uid().slice(0, 10),
    email: cleanEmail,
    entityId: entity._id,
    otpHash: hashOtp(otpCode),
    purpose: 'official_email_verify',
    expiresAt: new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000).toISOString(),
    attempts: 0,
    verified: false,
    verificationToken: '',
    createdAt: now(),
  };

  // Invalidate prior unverified records for same email/entity
  db.otpVerifications = db.otpVerifications.filter(
    (o) => !(o.email === cleanEmail && o.entityId === entity._id && !o.verified)
  );
  db.otpVerifications.push(record);
  save();

  // Attempt SMTP dispatch if configured
  let deliveredVia = 'dev_preview';
  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    try {
      const nodemailer = require('nodemailer');
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT || 587),
        secure: process.env.SMTP_SECURE === 'true',
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
      });
      await transporter.sendMail({
        from: process.env.SMTP_FROM || `"TeamMatch (${entity.name})" <${process.env.SMTP_USER}>`,
        to: cleanEmail,
        subject: `${otpCode} is your TeamMatch official email verification code`,
        text: `Your TeamMatch verification code for ${entity.name} is: ${otpCode}. It expires in ${OTP_EXPIRY_MINUTES} minutes.`,
        html: `<p>Your TeamMatch verification code for <strong>${entity.name}</strong> is:</p><h2 style="letter-spacing:4px;">${otpCode}</h2><p>This code expires in ${OTP_EXPIRY_MINUTES} minutes.</p>`,
      });
      deliveredVia = 'smtp';
    } catch (e) {
      console.warn('[OTP SMTP Warning] Falling back to dev preview:', e.message);
    }
  } else if (process.env.NODE_ENV !== 'production') {
    console.log(`[TeamMatch OTP] ${cleanEmail} (${entity.name}) => ${otpCode}`);
  }

  const exposePreview = deliveredVia !== 'smtp' && (process.env.NODE_ENV !== 'production' || process.env.ALLOW_DEV_OTP_PREVIEW === 'true');

  return {
    message:
      deliveredVia === 'smtp'
        ? `A 6-digit verification OTP has been sent to ${cleanEmail}.`
        : exposePreview
        ? `OTP generated for ${cleanEmail}. (SMTP not configured on server; use the verification code provided in dev preview.)`
        : `Server SMTP email delivery is not configured in production. Leave Official Email blank if optional, or configure SMTP_HOST/SMTP_USER/SMTP_PASS.`,
    email: cleanEmail,
    entityId: entity._id,
    expiresInSeconds: OTP_EXPIRY_MINUTES * 60,
    deliveryMode: deliveredVia,
    ...(exposePreview ? { devOtp: otpCode } : {}),
  };
}

/**
 * Verifies a 6-digit OTP and returns a signed short-lived verification token.
 */
function verifyOfficialEmailOtp({ email, entityId, otp }) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanOtp = String(otp || '').trim();
  if (!cleanEmail || !entityId || !cleanOtp) {
    throw Object.assign(new Error('email, entityId, and otp are required.'), { status: 400 });
  }

  db.otpVerifications = db.otpVerifications || [];
  const record = db.otpVerifications
    .filter((o) => o.email === cleanEmail && o.entityId === entityId)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))[0];

  if (!record) {
    throw Object.assign(new Error('No OTP request found for this email. Please request a new OTP.'), { status: 400 });
  }
  if (record.verified && record.verificationToken) {
    return {
      verified: true,
      email: cleanEmail,
      entityId,
      verificationToken: record.verificationToken,
    };
  }
  if (new Date(record.expiresAt).getTime() < Date.now()) {
    throw Object.assign(new Error('OTP has expired. Please request a new verification code.'), { status: 400 });
  }
  if (record.attempts >= MAX_OTP_ATTEMPTS) {
    throw Object.assign(new Error('Maximum OTP verification attempts exceeded. Please request a new OTP.'), { status: 429 });
  }

  if (hashOtp(cleanOtp) !== record.otpHash) {
    record.attempts = (record.attempts || 0) + 1;
    save();
    throw Object.assign(
      new Error(`Invalid OTP code. ${Math.max(0, MAX_OTP_ATTEMPTS - record.attempts)} attempts remaining.`),
      { status: 400 }
    );
  }

  const verificationToken = jwt.sign(
    { purpose: 'official_email_verify', email: cleanEmail, entityId },
    process.env.JWT_SECRET,
    { expiresIn: '30m' }
  );

  record.verified = true;
  record.verifiedAt = now();
  record.verificationToken = verificationToken;
  save();

  return {
    verified: true,
    email: cleanEmail,
    entityId,
    verificationToken,
  };
}

function validateVerificationToken(token, expectedEmail, expectedEntityId) {
  if (!token) return false;
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    return (
      decoded.purpose === 'official_email_verify' &&
      String(decoded.email).toLowerCase() === String(expectedEmail).toLowerCase() &&
      String(decoded.entityId) === String(expectedEntityId)
    );
  } catch {
    return false;
  }
}

module.exports = {
  sendOfficialEmailOtp,
  verifyOfficialEmailOtp,
  validateVerificationToken,
};
