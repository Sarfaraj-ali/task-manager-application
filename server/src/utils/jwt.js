import jwt from 'jsonwebtoken';
import crypto from 'crypto';

export const signAccessToken = (userId) => {
  return jwt.sign({ sub: userId, jti: crypto.randomBytes(8).toString('hex') }, process.env.JWT_ACCESS_SECRET, {
    expiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m',
  });
};

export const verifyAccessToken = (token) => {
  return jwt.verify(token, process.env.JWT_ACCESS_SECRET);
};

export const signRefreshToken = (userId) => {
  return jwt.sign({ sub: userId, jti: crypto.randomBytes(16).toString('hex') }, process.env.JWT_REFRESH_SECRET, {
    expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  });
};

export const verifyRefreshToken = (token) => {
  return jwt.verify(token, process.env.JWT_REFRESH_SECRET);
};

export const generateTokenPair = (userId) => ({
  accessToken: signAccessToken(userId),
  refreshToken: signRefreshToken(userId),
});

export const generateSessionId = () => crypto.randomBytes(32).toString('hex');
