const express = require('express');
const { body } = require('express-validator');
const controller = require('../controllers/inventoryController');
const asyncHandler = require('../utils/asyncHandler');
const validate = require('../middleware/validation');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();
router.get('/', authenticate, authorize('drug_store', 'dispensary', 'clinic_head', 'admin'), asyncHandler(controller.list));
router.post('/', authenticate, authorize('drug_store', 'admin'), [
  body('drugName').isString().trim().isLength({ min: 1, max: 160 }),
  body('category').isString().trim().isLength({ min: 1, max: 120 }),
  body('batchNumber').isString().trim().isLength({ min: 1, max: 120 }),
  body('quantity').isInt({ min: 0 }).toInt(),
  body('unit').isIn(['tablets', 'syrups', 'vials', 'capsules', 'bottles', 'units']),
  body('expiryDate').isISO8601().toDate(),
  body('reorderLevel').optional().isInt({ min: 0 }).toInt(),
  validate
], asyncHandler(controller.create));

module.exports = router;
