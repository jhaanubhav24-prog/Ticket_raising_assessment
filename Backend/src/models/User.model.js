import mongoose from 'mongoose';
import { ROLES } from '../constants.js';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Invalid email'],
    },
    password: { type: String, required: true, select: false },
    role: { type: String, enum: ROLES, default: 'customer' },

    emailVerified: { type: Boolean, default: false },
    verifyCode: { type: String, select: false },
    verifyCodeExpires: { type: Date, select: false },
  },
  { timestamps: true }
);

const User =  mongoose.model('User', userSchema);

export default User;