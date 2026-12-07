const jwt = require('jsonwebtoken');
const User = require('../models/User');

const ROLE_ROOM = {
  exam_room: 'unit:exam_room',
  emergency_room: 'unit:emergency_room',
  laboratory: 'unit:laboratory',
  injection_dressing: 'unit:injection_dressing',
  dispensary: 'unit:dispensary'
};

function configureRealtime(io) {
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth && socket.handshake.auth.token;
      if (!token) return next(new Error('Authentication required'));
      const payload = jwt.verify(token, process.env.JWT_SECRET, { issuer: 'mau-tulu-awuliya-clinic' });
      const user = await User.findById(payload.sub).select('_id role isActive');
      if (!user || !user.isActive) return next(new Error('Authentication required'));
      socket.data.user = user;
      return next();
    } catch (error) {
      return next(new Error('Invalid or expired authentication token'));
    }
  });

  io.on('connection', socket => {
    const { user } = socket.data;
    if (user.role === 'admin' || user.role === 'clinic_head') {
      socket.join(Object.values(ROLE_ROOM));
    } else if (ROLE_ROOM[user.role]) {
      socket.join(ROLE_ROOM[user.role]);
    }
  });
}

module.exports = configureRealtime;
