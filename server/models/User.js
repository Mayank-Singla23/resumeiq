const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 80,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    // bcrypt hash, never the real password. Hidden from queries by default.
    password: {
      type: String,
      required: true,
      select: false,
    },
    // Forgot-password support. Only a SHA-256 hash of the reset token is stored,
    // so a leaked database cannot be used to reset anyone's password.
    resetTokenHash: { type: String, select: false },
    resetTokenExpires: { type: Date, select: false },
    passwordChangedAt: { type: Date },
    // Every login token carries this number. Logging out or resetting the
    // password adds 1, so every token issued before that stops working
    // (see middleware/auth.js).
    tokenVersion: { type: Number, default: 0 },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

userSchema.methods.toSafeObject = function toSafeObject() {
  return {
    id: this._id,
    name: this.name,
    email: this.email,
    createdAt: this.createdAt,
  };
};

module.exports = mongoose.model('User', userSchema);
