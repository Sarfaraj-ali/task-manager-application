import * as taskService from '../services/task.service.js';

export const getTasks = async (req, res, next) => {
  try {
    const result = await taskService.getTasks(req.validatedQuery || req.query, req.user._id);
    res.json({ success: true, ...result });
  } catch (err) {
    next(err);
  }
};

export const getTask = async (req, res, next) => {
  try {
    const task = await taskService.getTaskById(req.params.id, req.user._id);
    res.json({ success: true, data: task });
  } catch (err) {
    next(err);
  }
};

export const createTask = async (req, res, next) => {
  try {
    const task = await taskService.createTask(req.body, req.user._id);
    res.status(201).json({ success: true, data: task });
  } catch (err) {
    next(err);
  }
};

export const updateTask = async (req, res, next) => {
  try {
    const task = await taskService.updateTask(req.params.id, req.body, req.user._id);
    res.json({ success: true, data: task });
  } catch (err) {
    next(err);
  }
};

export const updateTaskStatus = async (req, res, next) => {
  try {
    const task = await taskService.updateTaskStatus(req.params.id, req.body.status, req.user._id);
    res.json({ success: true, data: task });
  } catch (err) {
    next(err);
  }
};

export const deleteTask = async (req, res, next) => {
  try {
    await taskService.deleteTask(req.params.id, req.user._id);
    res.json({ success: true, message: 'Task deleted' });
  } catch (err) {
    next(err);
  }
};

export const bulkCreate = async (req, res, next) => {
  try {
    const tasks = await taskService.bulkCreate(req.body.tasks, req.user._id);
    res.status(201).json({ success: true, data: tasks, count: tasks.length });
  } catch (err) {
    next(err);
  }
};

export const bulkDelete = async (req, res, next) => {
  try {
    const result = await taskService.bulkDelete(req.body.ids, req.user._id);
    res.json({ success: true, ...result });
  } catch (err) {
    next(err);
  }
};

export const bulkStatusUpdate = async (req, res, next) => {
  try {
    const result = await taskService.bulkStatusUpdate(req.body.ids, req.body.status, req.user._id);
    res.json({ success: true, ...result });
  } catch (err) {
    next(err);
  }
};

export const shareTask = async (req, res, next) => {
  try {
    const result = await taskService.shareTasks(req.body.taskIds, req.body.userIds, req.user._id);
    res.json({ success: true, ...result });
  } catch (err) {
    next(err);
  }
};

export const revokeShare = async (req, res, next) => {
  try {
    await taskService.revokeShare(req.params.id, req.params.userId, req.user._id);
    res.json({ success: true, message: 'Share revoked' });
  } catch (err) {
    next(err);
  }
};
