const express = require('express');
const {
  entityAdminOverview,
  entityAdminListUsers,
  entityAdminApproveUser,
  entityAdminUpdateUserRole,
  entityAdminUpdateUserStatus,
  entityAdminGetSettings,
  entityAdminUpdateSettings,
  uploadEntityLogo,
  uploadEntityBanner,
} = require('../controllers/entityController');
const { protect, authorize } = require('../middleware/auth');
const { uploadEntityLogo: uploadLogoMiddleware } = require('../middleware/upload');

const router = express.Router();

router.use(protect, authorize('entity_admin', 'admin', 'super_admin'));

router.get('/overview', entityAdminOverview);
router.get('/users', entityAdminListUsers);
router.put('/users/:userId/approval', entityAdminApproveUser);
router.put('/users/:userId/role', entityAdminUpdateUserRole);
router.put('/users/:userId/status', entityAdminUpdateUserStatus);
router.get('/settings', entityAdminGetSettings);
router.put('/settings', entityAdminUpdateSettings);
router.post('/upload-logo', uploadLogoMiddleware.single('logo'), uploadEntityLogo);
router.post('/upload-banner', uploadLogoMiddleware.single('banner'), uploadEntityBanner);

module.exports = router;
