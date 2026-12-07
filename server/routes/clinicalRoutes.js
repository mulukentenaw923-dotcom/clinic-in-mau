const express = require('express');
const { body } = require('express-validator');
const controller = require('../controllers/clinicalController');
const asyncHandler = require('../utils/asyncHandler');
const validate = require('../middleware/validation');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();
router.post('/consultation', authenticate, authorize('exam_room', 'emergency_room', 'clinic_head', 'admin'), [
  body('visit').isMongoId(),
  body('chiefComplaint').isString().trim().isLength({ min: 1, max: 2000 }),
  body('diagnosis').optional().isString().trim().isLength({ max: 4000 }),
  body('notes').optional().isString().trim().isLength({ max: 10000 }),
  body('vitalSigns').optional().isObject(),
  body('vitalSigns.temperature').optional().isFloat({ min: 25, max: 45 }).toFloat(),
  body('vitalSigns.bp').optional().isString().trim().isLength({ max: 20 }),
  body('vitalSigns.pulse').optional().isInt({ min: 0, max: 300 }).toInt(),
  body('vitalSigns.weight').optional().isFloat({ min: 0, max: 500 }).toFloat(),
  body('medicines').optional().isArray({ max: 100 }),
  body('medicines.*.drugName').if(body('medicines').exists()).isString().trim().isLength({ min: 1, max: 160 }),
  body('medicines.*.dosage').if(body('medicines').exists()).isString().trim().isLength({ min: 1, max: 120 }),
  body('medicines.*.frequency').if(body('medicines').exists()).isString().trim().isLength({ min: 1, max: 120 }),
  body('medicines.*.duration').if(body('medicines').exists()).isString().trim().isLength({ min: 1, max: 120 }),
  body('medicines.*.quantity').if(body('medicines').exists()).isInt({ min: 1 }).toInt(),
  validate
], asyncHandler(controller.saveConsultation));

module.exports = router;
