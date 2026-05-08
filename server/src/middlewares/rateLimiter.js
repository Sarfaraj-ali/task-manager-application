import rateLimit from 'express-rate-limit';

const isTest = process.env.NODE_ENV === 'test';

const rateLimitResponse = (message) => ({
  success: false,
  statusCode: 429,
  error: 'TOO_MANY_REQUESTS',
  message,
});

export const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isTest ? 10000 : 200,
  message: rateLimitResponse('Too many requests, please slow down'),
  standardHeaders: true,
  legacyHeaders: false,
});

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isTest ? 10000 : 20,
  message: rateLimitResponse('Too many auth attempts, try again later'),
  standardHeaders: true,
  legacyHeaders: false,
});
