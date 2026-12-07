const express = require('express');
const { query } = require('express-validator');
const controller = require('../controllers/reportsController');
const asyncHandler = require('../utils/asyncHandler');
const validate = require('../middleware/validation');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate, authorize('clinic_head', 'admin'));
const dateValidation = [
  query('from').optional().isISO8601(),
  query('to').optional().isISO8601(),
  validate
];
router.get('/opd-register', dateValidation, asyncHandler(controller.opdRegister));
router.get('/referrals', dateValidation, asyncHandler(controller.referrals));
router.get('/analytics', dateValidation, asyncHandler(controller.analytics));

module.exports = router;
