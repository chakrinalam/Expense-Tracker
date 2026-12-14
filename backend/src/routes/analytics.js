const express = require('express');
const router = express.Router();
const {
  getSummary,
  getCategoryBreakdown,
  getMonthlyData,
  getSpendingTrend,
  getPeopleAnalytics,
} = require('../controllers/analyticsController');
const { protect } = require('../middleware/auth');

router.use(protect);

router.get('/summary', getSummary);
router.get('/categories', getCategoryBreakdown);
router.get('/monthly', getMonthlyData);
router.get('/trend', getSpendingTrend);
router.get('/people', getPeopleAnalytics);

module.exports = router;
