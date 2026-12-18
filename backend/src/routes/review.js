const express = require('express');
const { create, listByUser, listAll } = require('../controllers/reviewController');
const { protect, authorize, optionalAuth } = require('../middleware/auth');
const router = express.Router();

router.get('/', protect, authorize('admin', 'entity_admin', 'organizer'), listAll);
router.post('/', protect, create);
router.get('/:userId', optionalAuth, listByUser);

module.exports = router;
