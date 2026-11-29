const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AppError = require('../utils/AppError');

// Runs before every protected route. Puts the logged-in user's id on req.userId.
async function protect(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';

  if (!token) {
    return next(new AppError('Please log in to continue.', 401));
  }

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return next(new AppError('Your session has expired. Please log in again.', 401));
  }

  try {
    const user = await User.findById(decoded.id).select('tokenVersion');
    if (!user) {
      return next(new AppError('Please log in to continue.', 401));
    }
    // The token must carry the user's current version number. Logging out or
    // resetting the password raises that number, which cancels older tokens.
    if ((decoded.v || 0) !== (user.tokenVersion || 0)) {
      return next(new AppError('You have been logged out. Please log in again.', 401));
    }
    req.userId = decoded.id;
    return next();
  } catch (error) {
    return next(error);
  }
}

module.exports = { protect };
