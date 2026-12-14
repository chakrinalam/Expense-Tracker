const express = require('express');
const router = express.Router();
const { getReportSummary, exportCsv } = require('../controllers/reportsController');
const { protect } = require('../middleware/auth');

router.use(protect);

router.get('/summary', getReportSummary);
router.get('/export/csv', exportCsv);

module.exports = router;
