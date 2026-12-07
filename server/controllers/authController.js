const jwt = require('jsonwebtoken');
const User = require('../models/User');
const HttpError = require('../utils/httpError');

function publicProfile(user) {
  return {
    id: user._id,
    username: user.username,
    email: user.email,
    role: user.role,
    fullName: user.fullName,
    department: user.department
  };
}

async function register(req, res) {
  const { username, email, password, role, fullName, department } = req.body;
  const user = await User.create({ username, email, password, role, fullName, department });
  res.status(201).json({ user: publicProfile(user) });
}

async function login(req, res) {
  const { identifier, password } = req.body;
  if (!identifier || typeof password !== 'string') {
    throw new HttpError(400, 'identifier and password are required');
  }

  const user = await User.findOne({
    $or: [{ email: identifier.toLowerCase() }, { username: identifier.toLowerCase() }]
  }).select('+password');
  if (!user || !user.isActive || !(await user.comparePassword(password))) {
    throw new HttpError(401, 'Invalid credentials');
  }

  const token = jwt.sign(
    { sub: user.id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '8h', issuer: 'mau-tulu-awuliya-clinic' }
  );
  res.json({ token, user: publicProfile(user) });
}

function me(req, res) {
  res.json({ user: publicProfile(req.user) });
}

module.exports = { register, login, me };
