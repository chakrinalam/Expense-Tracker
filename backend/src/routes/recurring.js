const express = require('express');
const router = express.Router();
const {
  getRecurring,
  createRecurring,
  updateRecurring,
  toggleRecurring,
  deleteRecurring,
  processMyRecurring,
} = require('../controllers/recurringController');
const { protect } = require('../middleware/auth');
const { validateBody } = require('../middleware/validate');
const { recurringCreateSchema, recurringUpdateSchema } = require('../utils/validators');

router.use(protect);

router.post('/process', processMyRecurring);
router.route('/').get(getRecurring).post(validateBody(recurringCreateSchema), createRecurring);
router.patch('/:id/toggle', toggleRecurring);
router
  .route('/:id')
  .put(validateBody(recurringUpdateSchema), updateRecurring)
  .delete(deleteRecurring);

module.exports = router;
