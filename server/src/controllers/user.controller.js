import * as userService from '../services/user.service.js';
import * as authService from '../services/auth.service.js';

export const getMe = async (req, res, next) => {
  try {
    const user = await userService.getProfile(req.user._id);
    res.json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
};

export const updateMe = async (req, res, next) => {
  try {
    const user = await userService.updateProfile(req.user._id, req.body);
    res.json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
};

export const uploadAvatar = async (req, res, next) => {
  try {
    const result = await userService.updateAvatar(req.user._id, req.file);
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
};

export const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    await userService.changePassword(req.user._id, currentPassword, newPassword);
    res.json({ success: true, message: 'Password updated successfully' });
  } catch (err) {
    next(err);
  }
};

export const searchUsers = async (req, res, next) => {
  try {
    const users = await userService.searchUsers(req.query.q, req.user._id);
    res.json({ success: true, data: users });
  } catch (err) {
    next(err);
  }
};

export const getSessions = async (req, res, next) => {
  try {
    const sessions = await authService.getSessions(req.user._id);
    res.json({ success: true, data: sessions });
  } catch (err) {
    next(err);
  }
};

export const revokeSession = async (req, res, next) => {
  try {
    await authService.revokeSession(req.user._id, req.params.id);
    res.json({ success: true, message: 'Session revoked' });
  } catch (err) {
    next(err);
  }
};

export const revokeAllSessions = async (req, res, next) => {
  try {
    await authService.revokeAllSessions(req.user._id);
    res.json({ success: true, message: 'All sessions revoked' });
  } catch (err) {
    next(err);
  }
};
