const express = require('express');
const router = express.Router();
const {
  getPeople,
  createPerson,
  getPersonDetail,
  updatePerson,
  deletePerson,
  createLending,
  updateLending,
  deleteLending,
  createBorrowing,
  updateBorrowing,
  deleteBorrowing,
  createRepayment,
  updateRepayment,
  deleteRepayment,
  getAuditLogs,
} = require('../controllers/peopleController');
const { protect } = require('../middleware/auth');
const { validateBody } = require('../middleware/validate');
const {
  personCreateSchema,
  personUpdateSchema,
  lendingOrBorrowingCreateSchema,
  lendingOrBorrowingUpdateSchema,
  repaymentCreateSchema,
  repaymentUpdateSchema,
} = require('../utils/validators');

router.use(protect);

router.get('/audit', getAuditLogs);

router.post('/lending', validateBody(lendingOrBorrowingCreateSchema), createLending);
router.put('/lending/:id', validateBody(lendingOrBorrowingUpdateSchema), updateLending);
router.delete('/lending/:id', deleteLending);

router.post('/borrowing', validateBody(lendingOrBorrowingCreateSchema), createBorrowing);
router.put('/borrowing/:id', validateBody(lendingOrBorrowingUpdateSchema), updateBorrowing);
router.delete('/borrowing/:id', deleteBorrowing);

router.post('/repayments', validateBody(repaymentCreateSchema), createRepayment);
router.put('/repayments/:id', validateBody(repaymentUpdateSchema), updateRepayment);
router.delete('/repayments/:id', deleteRepayment);

router.route('/').get(getPeople).post(validateBody(personCreateSchema), createPerson);
router
  .route('/:id')
  .get(getPersonDetail)
  .put(validateBody(personUpdateSchema), updatePerson)
  .delete(deletePerson);

module.exports = router;
