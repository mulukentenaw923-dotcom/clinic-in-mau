const jwt = require('jsonwebtoken');
const User = require('../models/User');
const HttpError = require('../utils/httpError');
const asyncHandler = require('../utils/asyncHandler');

const authenticate = asyncHandler(async (req, res, next) => {
  const header = req.get('authorization');
  if (!header || !header.startsWith('Bearer ')) {
    throw new HttpError(401, 'Authentication required');
  }

  let payload;
  try {
    payload = jwt.verify(header.slice(7), process.env.JWT_SECRET, { issuer: 'mau-tulu-awuliya-clinic' });
  } catch {
    throw new HttpError(401, 'Invalid or expired authentication token');
  }

  const user = await User.findById(payload.sub).select('_id username email role fullName department isActive');
  if (!user || !user.isActive) {
    throw new HttpError(401, 'User account is unavailable');
  }
  req.user = user;
  next();
});

function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(new HttpError(403, 'You do not have permission to perform this action'));
    }
    return next();
  };
}

module.exports = { authenticate, authorize };
