const express = require('express');
const router = express.Router();
const {
  getTransactions,
  createTransaction,
  getTransaction,
  updateTransaction,
  deleteTransaction,
  getCategories,
} = require('../controllers/transactionController');
const { protect } = require('../middleware/auth');
const { validateBody } = require('../middleware/validate');
const { transactionCreateSchema, transactionUpdateSchema } = require('../utils/validators');

router.use(protect);

router.get('/categories', getCategories);
router
  .route('/')
  .get(getTransactions)
  .post(validateBody(transactionCreateSchema), createTransaction);
router
  .route('/:id')
  .get(getTransaction)
  .put(validateBody(transactionUpdateSchema), updateTransaction)
  .delete(deleteTransaction);

module.exports = router;
