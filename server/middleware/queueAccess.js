const HttpError = require('../utils/httpError');

const ROLE_UNITS = {
  exam_room: 'exam_room',
  emergency_room: 'emergency_room',
  laboratory: 'laboratory',
  injection_dressing: 'injection_dressing',
  dispensary: 'dispensary'
};

function canAccessQueue(user, unit) {
  return user.role === 'admin' || user.role === 'clinic_head' || ROLE_UNITS[user.role] === unit;
}

function assertQueueAccess(user, unit) {
  if (!canAccessQueue(user, unit)) throw new HttpError(403, 'You do not have access to this unit queue');
}

module.exports = { canAccessQueue, assertQueueAccess };
