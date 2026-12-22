const express = require('express');
const {
  listCompetitions,
  getCompetition,
  createCompetition,
  updateCompetition,
  updateCompetitionStatus,
  assignJudges,
  publishResults,
  getCompetitionTeams,
  deleteCompetition,
  uploadCompetitionBanner,
  deleteCompetitionBanner,
  addDiscussionPost,
  replyDiscussionPost,
  updateCompetitionFaqs,
  toggleCompetitionLike,
  recordCompetitionShare,
  addCompetitionReview,
  uploadPostImage,
  listPostsFeed,
  createCompetitionPost,
  deleteCompetitionPost,
  togglePostLike,
  commentOnPost,
  sharePost,
} = require('../controllers/competitionController');
const { protect, authorize } = require('../middleware/auth');
const { uploadBanner, uploadPostImage: uploadPostImageMw } = require('../middleware/upload');

const router = express.Router();

// Public/optional-auth helper to read req.user if Bearer token provided
const optionalAuth = (req, res, next) => {
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    return protect(req, res, next);
  }
  return next();
};

router.get('/', optionalAuth, listCompetitions);
router.post('/', protect, authorize('organizer', 'admin', 'entity_admin'), createCompetition);
router.post('/upload-banner', protect, authorize('organizer', 'admin', 'entity_admin'), uploadBanner.single('banner'), uploadCompetitionBanner);

// Social Feed routes (must be mounted BEFORE /:id)
router.get('/posts/feed', optionalAuth, listPostsFeed);
router.post('/posts/upload-image', protect, authorize('organizer', 'admin', 'entity_admin'), uploadPostImageMw.single('image'), uploadPostImage);
router.post('/posts/:postId/like', protect, togglePostLike);
router.post('/posts/:postId/comment', protect, commentOnPost);
router.post('/posts/:postId/share', optionalAuth, sharePost);

router.get('/:id', optionalAuth, getCompetition);
router.put('/:id', protect, authorize('organizer', 'admin', 'entity_admin'), updateCompetition);
router.delete('/:id/banner', protect, authorize('organizer', 'admin', 'entity_admin'), deleteCompetitionBanner);
router.patch('/:id/status', protect, authorize('organizer', 'admin', 'entity_admin'), updateCompetitionStatus);
router.post('/:id/judges', protect, authorize('organizer', 'admin', 'entity_admin'), assignJudges);
router.post('/:id/results', protect, authorize('organizer', 'admin', 'entity_admin'), publishResults);
router.get('/:id/teams', protect, authorize('organizer', 'admin', 'entity_admin'), getCompetitionTeams);
router.post('/:id/like', protect, toggleCompetitionLike);
router.post('/:id/share', optionalAuth, recordCompetitionShare);
router.post('/:id/reviews', protect, addCompetitionReview);
router.post('/:id/posts', protect, authorize('organizer', 'admin', 'entity_admin'), createCompetitionPost);
router.delete('/:id/posts/:postId', protect, authorize('organizer', 'admin', 'entity_admin'), deleteCompetitionPost);
router.post('/:id/discussions', protect, addDiscussionPost);
router.post('/:id/discussions/:postId/reply', protect, replyDiscussionPost);
router.put('/:id/faqs', protect, authorize('organizer', 'admin', 'entity_admin'), updateCompetitionFaqs);
router.delete('/:id', protect, authorize('organizer', 'admin', 'entity_admin'), deleteCompetition);

module.exports = router;
