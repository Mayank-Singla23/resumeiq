const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { unmetPasswordRules } = require('../utils/passwordRules');
const { sendPasswordResetEmail } = require('../services/emailService');

const RESET_MINUTES = 15;

function signToken(user) {
  return jwt.sign({ id: user._id, v: user.tokenVersion || 0 }, process.env.JWT_SECRET, { expiresIn: '7d' });
}

function isEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function assertStrongPassword(password) {
  const unmet = unmetPasswordRules(password);
  if (unmet.length) {
    throw new AppError(`Your password still needs: ${unmet.join(', ')}.`, 400);
  }
  if (password.length > 72) {
    // bcrypt ignores everything after 72 bytes.
    throw new AppError('Use a password of 72 characters or fewer.', 400);
  }
}

const sha256 = (value) => crypto.createHash('sha256').update(value).digest('hex');

const register = asyncHandler(async (req, res) => {
  const name = String(req.body.name || '').trim();
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');

  if (name.length < 2) {
    throw new AppError('Enter your name.', 400);
  }
  if (!isEmail(email)) {
    throw new AppError('Enter a valid email address.', 400);
  }
  assertStrongPassword(password);

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({ name, email, password: passwordHash });

  res.status(201).json({
    token: signToken(user),
    user: user.toSafeObject(),
  });
});

const login = asyncHandler(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');

  if (!email || !password) {
    throw new AppError('Enter your email and password.', 400);
  }

  const user = await User.findOne({ email }).select('+password');
  const matches = user ? await bcrypt.compare(password, user.password) : false;
  if (!matches) {
    throw new AppError('Email or password is incorrect.', 401);
  }

  res.json({
    token: signToken(user),
    user: user.toSafeObject(),
  });
});

const me = asyncHandler(async (req, res) => {
  const user = await User.findById(req.userId);
  if (!user) {
    throw new AppError('Please log in to continue.', 401);
  }
  res.json({ user: user.toSafeObject() });
});

/**
 * Step 1 of forgot password: create a one-time reset link.
 * The reply is identical whether or not the email has an account, so this
 * route cannot be used to find out who is registered.
 */
const forgotPassword = asyncHandler(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  if (!isEmail(email)) {
    throw new AppError('Enter a valid email address.', 400);
  }

  const user = await User.findOne({ email });
  if (user) {
    const token = crypto.randomBytes(32).toString('hex');
    user.resetTokenHash = sha256(token);
    user.resetTokenExpires = new Date(Date.now() + RESET_MINUTES * 60 * 1000);
    await user.save();

    const clientUrl = (process.env.CLIENT_ORIGIN || 'http://localhost:5173').split(',')[0].trim();
    const link = `${clientUrl}/reset-password?token=${token}`;
    try {
      await sendPasswordResetEmail({ to: user.email, name: user.name, link, minutes: RESET_MINUTES });
    } catch (error) {
      console.error('Password reset email failed:', error.message);
    }
  }

  res.json({
    message: `If an account exists for that email, a reset link has been sent. It expires in ${RESET_MINUTES} minutes.`,
  });
});

/** Step 2 of forgot password: exchange a valid reset token for a new password. */
const resetPassword = asyncHandler(async (req, res) => {
  const token = String(req.body.token || '');
  const password = String(req.body.password || '');

  if (!/^[a-f0-9]{64}$/.test(token)) {
    throw new AppError('This reset link is not valid. Request a new one.', 400);
  }
  assertStrongPassword(password);

  const user = await User.findOne({
    resetTokenHash: sha256(token),
    resetTokenExpires: { $gt: new Date() },
  });
  if (!user) {
    throw new AppError('This reset link has expired or was already used. Request a new one.', 400);
  }

  user.password = await bcrypt.hash(password, 10);
  user.resetTokenHash = undefined;      // the link works only once
  user.resetTokenExpires = undefined;
  user.passwordChangedAt = new Date();
  user.tokenVersion = (user.tokenVersion || 0) + 1; // logs out every older session
  await user.save();

  res.json({ message: 'Your password has been changed. You can log in now.' });
});

/**
 * Logout. A JWT cannot be "deleted", so the server bumps the user's token
 * version instead. The token that was just used (and any other token for this
 * account) is rejected from now on. The browser also forgets its copy.
 */
const logout = asyncHandler(async (req, res) => {
  await User.updateOne({ _id: req.userId }, { $inc: { tokenVersion: 1 } });
  res.json({ message: 'You have been logged out.' });
});

/**
 * Change password while logged in. The current password must be given again,
 * so someone who finds an unlocked browser cannot lock the owner out.
 * Every other device is logged out, and this one gets a fresh token.
 */
const changePassword = asyncHandler(async (req, res) => {
  const currentPassword = String(req.body.currentPassword || '');
  const newPassword = String(req.body.newPassword || '');

  if (!currentPassword) {
    throw new AppError('Enter your current password.', 400);
  }

  const user = await User.findById(req.userId).select('+password');
  if (!user) {
    throw new AppError('Please log in to continue.', 401);
  }
  if (!(await bcrypt.compare(currentPassword, user.password))) {
    throw new AppError('Your current password is incorrect.', 400);
  }

  assertStrongPassword(newPassword);
  if (await bcrypt.compare(newPassword, user.password)) {
    throw new AppError('Your new password must be different from the current one.', 400);
  }

  user.password = await bcrypt.hash(newPassword, 10);
  user.passwordChangedAt = new Date();
  user.tokenVersion = (user.tokenVersion || 0) + 1; // cancels every older login
  await user.save();

  res.json({
    message: 'Your password has been changed.',
    token: signToken(user), // keeps this browser logged in
    user: user.toSafeObject(),
  });
});

module.exports = { register, login, me, logout, changePassword, forgotPassword, resetPassword };
