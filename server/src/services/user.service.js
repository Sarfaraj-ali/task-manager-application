import User from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import path from 'path';
import fs from 'fs';
import bcrypt from 'bcryptjs';

export const getProfile = async (userId) => {
  const user = await User.findById(userId).select('-passwordHash -refreshTokens');
  if (!user) throw new ApiError(404, 'User not found', 'NOT_FOUND');
  return user;
};

export const updateProfile = async (userId, data) => {
  if (data.email || data.username) {
    const query = [];
    if (data.email) query.push({ email: data.email });
    if (data.username) query.push({ username: data.username });

    const existing = await User.findOne({
      $or: query,
      _id: { $ne: userId },
    });

    if (existing) {
      const field = existing.email === data.email ? 'email' : 'username';
      throw new ApiError(409, `${field} already in use`, 'CONFLICT');
    }
  }

  const user = await User.findByIdAndUpdate(userId, data, { new: true, runValidators: true })
    .select('-passwordHash -refreshTokens');

  if (!user) throw new ApiError(404, 'User not found', 'NOT_FOUND');
  return user;
};

export const updateAvatar = async (userId, file) => {
  if (!file) throw new ApiError(400, 'No file uploaded', 'BAD_REQUEST');

  const user = await User.findById(userId);
  if (!user) throw new ApiError(404, 'User not found', 'NOT_FOUND');

  if (user.avatarUrl && user.avatarUrl.startsWith('/uploads/')) {
    const oldPath = path.join(process.cwd(), user.avatarUrl);
    if (fs.existsSync(oldPath)) await fs.promises.unlink(oldPath);
  }

  const avatarUrl = `/uploads/${file.filename}`;
  user.avatarUrl = avatarUrl;
  await user.save();

  return { avatarUrl };
};

export const changePassword = async (userId, currentPassword, newPassword) => {
  const user = await User.findById(userId);
  if (!user) throw new ApiError(404, 'User not found', 'NOT_FOUND');

  const valid = await user.comparePassword(currentPassword);
  if (!valid) throw new ApiError(401, 'Current password is incorrect', 'UNAUTHORIZED');

  user.passwordHash = await bcrypt.default.hash(newPassword, 12);
  await user.save();
};

export const searchUsers = async (query, currentUserId) => {
  if (!query || query.length < 1) return [];

  const users = await User.find({
    _id: { $ne: currentUserId },
    $or: [
      { username: { $regex: query, $options: 'i' } },
      { email: { $regex: query, $options: 'i' } },
    ],
  })
    .select('username email avatarUrl fullName')
    .limit(20);

  return users;
};
