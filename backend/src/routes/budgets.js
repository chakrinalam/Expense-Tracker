const express = require('express');
const router = express.Router();
const {
  getBudgets,
  getBudgetHistory,
  createBudget,
  updateBudget,
  deleteBudget,
} = require('../controllers/budgetController');
const { protect } = require('../middleware/auth');
const { validateBody } = require('../middleware/validate');
const { budgetUpsertSchema, budgetUpdateSchema } = require('../utils/validators');

router.use(protect);

router.get('/history', getBudgetHistory);
router.route('/').get(getBudgets).post(validateBody(budgetUpsertSchema), createBudget);
router.route('/:id').put(validateBody(budgetUpdateSchema), updateBudget).delete(deleteBudget);

module.exports = router;
