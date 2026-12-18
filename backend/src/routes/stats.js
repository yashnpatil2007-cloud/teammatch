const express = require('express');
const { stats, adminAnalytics } = require('../controllers/statsController');
const { protect, authorize, optionalAuth } = require('../middleware/auth');
const router = express.Router();

router.get('/', optionalAuth, stats);
router.get('/admin', protect, authorize('admin', 'entity_admin', 'organizer'), adminAnalytics);

module.exports = router;
