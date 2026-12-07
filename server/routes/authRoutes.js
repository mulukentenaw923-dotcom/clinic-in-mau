const express = require('express');
const rateLimit = require('express-rate-limit');
const { body } = require('express-validator');
const authController = require('../controllers/authController');
const asyncHandler = require('../utils/asyncHandler');
const validate = require('../middleware/validation');
const { authenticate, authorize } = require('../middleware/auth');
const { ROLES } = require('../models/User');

const router = express.Router();
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: { message: 'Too many login attempts; try again later' } }
});

router.post('/register', authenticate, authorize('admin'), [
  body('username').isString().trim().isLength({ min: 3, max: 40 }).withMessage('username must be 3-40 characters'),
  body('email').isEmail().normalizeEmail(),
  body('password').isString().isLength({ min: 12, max: 128 }),
  body('role').isIn(ROLES),
  body('fullName').isString().trim().isLength({ min: 2, max: 120 }),
  body('department').isString().trim().isLength({ min: 2, max: 120 }),
  validate
], asyncHandler(authController.register));
router.post('/login', loginLimiter, [
  body('identifier').isString().trim().notEmpty(),
  body('password').isString().isLength({ min: 1, max: 128 }),
  validate
], asyncHandler(authController.login));
router.get('/me', authenticate, asyncHandler(authController.me));

module.exports = router;
