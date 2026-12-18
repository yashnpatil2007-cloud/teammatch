const express = require('express');
const { register, login, me, sendOfficialOtp, verifyOfficialOtp } = require('../controllers/authController');
const { protect } = require('../middleware/auth');
const router = express.Router();

router.post('/send-official-otp', sendOfficialOtp);
router.post('/verify-official-otp', verifyOfficialOtp);
router.post('/register', register);
router.post('/login', login);
router.get('/me', protect, me);

module.exports = router;
