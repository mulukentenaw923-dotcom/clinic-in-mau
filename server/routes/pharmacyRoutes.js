const express = require('express');
const { param } = require('express-validator');
const controller = require('../controllers/pharmacyController');
const asyncHandler = require('../utils/asyncHandler');
const validate = require('../middleware/validation');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate, authorize('dispensary', 'admin'));
router.get('/prescriptions', asyncHandler(controller.pendingPrescriptions));
router.put('/:id/dispense', [
  param('id').isMongoId(),
  validate
], asyncHandler(controller.dispense));

module.exports = router;
