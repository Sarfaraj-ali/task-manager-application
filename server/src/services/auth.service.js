import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import { generateTokenPair, signAccessToken, verifyRefreshToken } from '../utils/jwt.js';
import { ApiError } from '../utils/ApiError.js';

const buildSessionMeta = (req) => ({
  deviceInfo: req.headers['user-agent']?.substring(0, 200) || 'Unknown',
  ipAddress: req.ip || req.connection?.remoteAddress || 'Unknown',
  userAgent: req.headers['user-agent']?.substring(0, 200) || 'Unknown',
  lastSeen: new Date(),
});

export const signup = async (data, req) => {
  const existing = await User.findOne({
    $or: [{ email: data.email }, { username: data.username }],
  });

  if (existing) {
    const field = existing.email === data.email ? 'email' : 'username';
    throw new ApiError(409, `${field} already exists`, 'CONFLICT');
  }

  const passwordHash = await bcrypt.hash(data.password, 12);
  const user = new User({ username: data.username, email: data.email, passwordHash });

  const { accessToken, refreshToken } = generateTokenPair(user._id.toString());

  user.refreshTokens.push({
    token: refreshToken,
    ...buildSessionMeta(req),
  });

  await user.save();

  return { user: user.toJSON(), accessToken, refreshToken };
};

export const login = async (data, req) => {
  const user = await User.findOne({ email: data.email });
  if (!user) throw new ApiError(401, 'Invalid email or password', 'UNAUTHORIZED');

  const valid = await user.comparePassword(data.password);
  if (!valid) throw new ApiError(401, 'Invalid email or password', 'UNAUTHORIZED');

  const { accessToken, refreshToken } = generateTokenPair(user._id.toString());

  user.refreshTokens.push({
    token: refreshToken,
    ...buildSessionMeta(req),
  });

  await user.save();

  return { user: user.toJSON(), accessToken, refreshToken };
};

export const refresh = async (token, req) => {
  let decoded;
  try {
    decoded = verifyRefreshToken(token);
  } catch {
    throw new ApiError(401, 'Invalid or expired refresh token', 'UNAUTHORIZED');
  }

  const user = await User.findById(decoded.sub);
  if (!user) throw new ApiError(401, 'User not found', 'UNAUTHORIZED');

  const sessionIdx = user.refreshTokens.findIndex((s) => s.token === token);
  if (sessionIdx === -1) throw new ApiError(401, 'Refresh token not found or already used', 'UNAUTHORIZED');

  const { accessToken, refreshToken: newRefreshToken } = generateTokenPair(user._id.toString());

  user.refreshTokens[sessionIdx].token = newRefreshToken;
  user.refreshTokens[sessionIdx].lastSeen = new Date();
  user.refreshTokens[sessionIdx].ipAddress = req.ip || 'Unknown';

  await user.save();

  return { accessToken, refreshToken: newRefreshToken };
};

export const logout = async (userId, token) => {
  await User.updateOne(
    { _id: userId },
    { $pull: { refreshTokens: { token } } }
  );
};

export const getSessions = async (userId) => {
  const user = await User.findById(userId).select('refreshTokens');
  if (!user) throw new ApiError(404, 'User not found', 'NOT_FOUND');

  return user.refreshTokens.map((s) => ({
    id: s._id,
    deviceInfo: s.deviceInfo,
    ipAddress: s.ipAddress,
    lastSeen: s.lastSeen,
    createdAt: s.createdAt,
  }));
};

export const revokeSession = async (userId, sessionId) => {
  const result = await User.updateOne(
    { _id: userId },
    { $pull: { refreshTokens: { _id: sessionId } } }
  );
  if (result.modifiedCount === 0) throw new ApiError(404, 'Session not found', 'NOT_FOUND');
};

export const revokeAllSessions = async (userId) => {
  await User.updateOne({ _id: userId }, { $set: { refreshTokens: [] } });
};
