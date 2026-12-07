const express = require('express');
const { body, param } = require('express-validator');
const controller = require('../controllers/labsController');
const asyncHandler = require('../utils/asyncHandler');
const validate = require('../middleware/validation');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();
router.post('/request', authenticate, authorize('exam_room', 'emergency_room', 'clinic_head', 'admin'), [
  body('visit').isMongoId(),
  body('testsRequested').isArray({ min: 1, max: 50 }),
  body('testsRequested.*').isString().trim().isLength({ min: 1, max: 160 }),
  validate
], asyncHandler(controller.request));
router.put('/:id/result', authenticate, authorize('laboratory', 'admin'), [
  param('id').isMongoId(),
  body('results').isString().trim().isLength({ min: 1, max: 20000 }),
  validate
], asyncHandler(controller.submitResult));

module.exports = router;
