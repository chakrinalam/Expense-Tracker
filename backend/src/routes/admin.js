const express = require('express');
const router = express.Router();
const { getStats, getUsers, getAdminAnalytics } = require('../controllers/adminController');
const { protect, adminOnly } = require('../middleware/auth');

router.use(protect, adminOnly);

router.get('/stats', getStats);
router.get('/users', getUsers);
router.get('/analytics', getAdminAnalytics);

module.exports = router;
