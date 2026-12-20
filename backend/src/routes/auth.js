const express = require('express');
const { register, login, me, sendOfficialOtp, verifyOfficialOtp, uploadRegisterPhoto, getAuthProviders, oauthLogin } = require('../controllers/authController');
const { protect } = require('../middleware/auth');
const { uploadAvatar } = require('../middleware/upload');
const router = express.Router();

router.get('/providers', getAuthProviders);
router.post('/oauth', oauthLogin);
router.post('/upload-photo', uploadAvatar.single('photo'), uploadRegisterPhoto);
router.post('/send-official-otp', sendOfficialOtp);
router.post('/verify-official-otp', verifyOfficialOtp);
router.post('/register', register);
router.post('/login', login);
router.get('/me', protect, me);

module.exports = router;
