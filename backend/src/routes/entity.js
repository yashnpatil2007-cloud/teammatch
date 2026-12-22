const express = require('express');
const {
  listPublicEntities,
  getPublicEntity,
  submitEntityRequest,
  adminListEntities,
  uploadEntityLogo,
  uploadEntityBanner,
  adminCreateEntity,
  adminUpdateEntity,
  adminPatchEntityStatus,
  adminDeleteEntity,
  adminAssignEntityAdmin,
  adminListEntityRequests,
  adminReviewEntityRequest,
  adminGetPlatformAnalytics,
} = require('../controllers/entityController');
const { protect, authorize } = require('../middleware/auth');
const { uploadEntityLogo: uploadLogoMiddleware } = require('../middleware/upload');

const router = express.Router();

// Super Admin routes (must come before /:slugOrId)
router.get('/admin/all', protect, authorize('admin', 'super_admin'), adminListEntities);
router.get('/admin/analytics', protect, authorize('admin', 'super_admin'), adminGetPlatformAnalytics);
router.get('/admin/requests', protect, authorize('admin', 'super_admin'), adminListEntityRequests);
router.put('/admin/requests/:requestId', protect, authorize('admin', 'super_admin'), adminReviewEntityRequest);
router.post('/upload-logo', protect, authorize('admin', 'super_admin'), uploadLogoMiddleware.single('logo'), uploadEntityLogo);
router.post('/upload-banner', protect, authorize('admin', 'super_admin'), uploadLogoMiddleware.single('banner'), uploadEntityBanner);
router.post('/', protect, authorize('admin', 'super_admin'), adminCreateEntity);
router.put('/:id', protect, authorize('admin', 'super_admin'), adminUpdateEntity);
router.patch('/:id/status', protect, authorize('admin', 'super_admin'), adminPatchEntityStatus);
router.delete('/:id', protect, authorize('admin', 'super_admin'), adminDeleteEntity);
router.post('/:id/assign-admin', protect, authorize('admin', 'super_admin'), adminAssignEntityAdmin);

// Public discovery & request routes
router.get('/', listPublicEntities);
router.post('/request', submitEntityRequest);
router.get('/:slugOrId', getPublicEntity);

module.exports = router;
