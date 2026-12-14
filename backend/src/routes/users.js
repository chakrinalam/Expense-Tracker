const express = require('express');
const router = express.Router();
const { getProfile, updateProfile, changePassword } = require('../controllers/userController');
const { protect } = require('../middleware/auth');
const { validateBody } = require('../middleware/validate');
const { profileUpdateSchema, passwordChangeSchema } = require('../utils/validators');

router.use(protect);

router.get('/profile', getProfile);
router.put('/profile', validateBody(profileUpdateSchema), updateProfile);
router.put('/password', validateBody(passwordChangeSchema), changePassword);

module.exports = router;
