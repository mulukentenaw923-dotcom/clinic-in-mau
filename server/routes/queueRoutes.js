const express = require('express');
const { body, param, query } = require('express-validator');
const controller = require('../controllers/queueController');
const asyncHandler = require('../utils/asyncHandler');
const validate = require('../middleware/validation');
const { authenticate } = require('../middleware/auth');
const { assertQueueAccess, canAccessQueue } = require('../middleware/queueAccess');
const Queue = require('../models/Queue');
const HttpError = require('../utils/httpError');

const router = express.Router();
router.use(authenticate);
router.get('/', [
  query('unit').isIn(['exam_room', 'emergency_room', 'laboratory', 'injection_dressing', 'dispensary']),
  validate
], (req, res, next) => {
  try {
    assertQueueAccess(req.user, req.query.unit);
    return next();
  } catch (error) {
    return next(error);
  }
}, asyncHandler(controller.list));

const authorizeQueueItem = asyncHandler(async (req, res, next) => {
  const queueItem = await Queue.findById(req.params.id).select('unit');
  if (!queueItem) throw new HttpError(404, 'Queue item not found');
  if (!canAccessQueue(req.user, queueItem.unit)) {
    throw new HttpError(403, 'You do not have access to this unit queue');
  }
  req.queueItem = queueItem;
  next();
});

router.put('/:id/next', [
  param('id').isMongoId(),
  validate
], authorizeQueueItem, asyncHandler(controller.next));
router.put('/:id/status', [
  param('id').isMongoId(),
  body('status').isIn(['serving', 'completed']),
  validate
], authorizeQueueItem, asyncHandler(controller.updateStatus));

module.exports = router;
