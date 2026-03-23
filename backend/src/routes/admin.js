
const express = require('express');
const {
  getPending,
  approveVersion,
  rejectVersion,
  listUsers,
  updateUserRole
} = require('../controllers/admin');
const { authMiddleware, requireAdmin } = require('../middleware/auth');

const router = express.Router();

router.use(authMiddleware);
router.use(requireAdmin);

router.get('/pending', getPending);
router.post('/approve/:versionId', approveVersion);
router.post('/reject/:versionId', rejectVersion);
router.get('/users', listUsers);
router.post('/users/:id/role', updateUserRole);

module.exports = router;
