import Task from '../models/Task.js';
import User from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import mongoose from 'mongoose';




export const getTasks = async (query, userId) => {
  const page = query.page || 1;
  const limit = query.limit || 10;
  const skip = (page - 1) * limit;

  let filter;
  if (query.shared === 'true') {
    filter = { 'sharedWith.userId': userId };
    if (query.search) {
      filter.$and = [
        { 'sharedWith.userId': userId },
        {
          $or: [
            { title: { $regex: query.search, $options: 'i' } },
            { description: { $regex: query.search, $options: 'i' } },
          ],
        },
      ];
      delete filter['sharedWith.userId'];
    }
  } else {
    filter = { $or: [{ owner: userId }, { 'sharedWith.userId': userId }] };
    if (query.search) {
      filter = {
        $and: [
          { $or: [{ owner: userId }, { 'sharedWith.userId': userId }] },
          {
            $or: [
              { title: { $regex: query.search, $options: 'i' } },
              { description: { $regex: query.search, $options: 'i' } },
            ],
          },
        ],
      };
    }
  }

  if (query.status) {
    const statuses = query.status.split(',').map((s) => s.trim());
    const statusFilter = { status: { $in: statuses } };
    filter = filter.$and
      ? { $and: [...filter.$and, statusFilter] }
      : { $and: [filter, statusFilter] };
  }

  if (query.priority) {
    const priorities = query.priority.split(',').map((p) => p.trim());
    const priorityFilter = { priority: { $in: priorities } };
    filter = filter.$and
      ? { $and: [...filter.$and, priorityFilter] }
      : { $and: [filter, priorityFilter] };
  }

  if (query.tags) {
    const tags = query.tags.split(',').map((t) => t.trim());
    const tagsFilter = { tags: { $in: tags } };
    filter = filter.$and
      ? { $and: [...filter.$and, tagsFilter] }
      : { $and: [filter, tagsFilter] };
  }

  const dueDateFilter = {};
  if (query['dueDate[from]']) dueDateFilter.$gte = new Date(query['dueDate[from]']);
  if (query['dueDate[to]']) dueDateFilter.$lte = new Date(query['dueDate[to]']);
  if (Object.keys(dueDateFilter).length) {
    const df = { dueDate: dueDateFilter };
    filter = filter.$and ? { $and: [...filter.$and, df] } : { $and: [filter, df] };
  }

  let sortObj = {};
  const sortBy = query.sortBy || 'createdAt';
  const sortOrder = query.sortOrder === 'asc' ? 1 : -1;
  sortObj[sortBy] = sortOrder;

  const [tasks, totalCount] = await Promise.all([
    Task.find(filter)
      .populate('owner', 'username email avatarUrl')
      .populate('sharedWith.userId', 'username email avatarUrl')
      .populate('sharedWith.sharedBy', 'username email')
      .sort(sortObj)
      .skip(skip)
      .limit(limit),
    Task.countDocuments(filter),
  ]);

  const totalPages = Math.ceil(totalCount / limit);

  return {
    tasks,
    pagination: {
      totalCount,
      totalPages,
      currentPage: page,
      hasNext: page < totalPages,
      hasPrev: page > 1,
    },
  };
};

export const getTaskById = async (taskId, userId) => {
  if (!mongoose.isValidObjectId(taskId)) throw new ApiError(400, 'Invalid task ID', 'BAD_REQUEST');

  const task = await Task.findById(taskId)
    .populate('owner', 'username email avatarUrl')
    .populate('sharedWith.userId', 'username email avatarUrl')
    .populate('sharedWith.sharedBy', 'username email');

  if (!task) throw new ApiError(404, 'Task not found', 'NOT_FOUND');

  const isOwner = task.owner._id.toString() === userId.toString();
  const isShared = task.sharedWith.some((s) => s.userId._id.toString() === userId.toString());

  if (!isOwner && !isShared) throw new ApiError(403, 'Access denied', 'FORBIDDEN');

  return task;
};

export const createTask = async (data, userId) => {
  const task = await Task.create({ ...data, owner: userId });
  return task.populate('owner', 'username email avatarUrl');
};

export const updateTask = async (taskId, data, userId) => {
  if (!mongoose.isValidObjectId(taskId)) throw new ApiError(400, 'Invalid task ID', 'BAD_REQUEST');

  const task = await Task.findById(taskId);
  if (!task) throw new ApiError(404, 'Task not found', 'NOT_FOUND');
  if (task.owner.toString() !== userId.toString()) throw new ApiError(403, 'Only the owner can edit this task', 'FORBIDDEN');

  if (data.status && task.status === 'done' && data.status !== 'done') {
    throw new ApiError(400, 'Cannot change status of a completed task', 'BAD_REQUEST');
  }

  Object.assign(task, data);
  await task.save();

  return task.populate([
    { path: 'owner', select: 'username email avatarUrl' },
    { path: 'sharedWith.userId', select: 'username email avatarUrl' },
  ]);
};

export const updateTaskStatus = async (taskId, status, userId) => {
  if (!mongoose.isValidObjectId(taskId)) throw new ApiError(400, 'Invalid task ID', 'BAD_REQUEST');

  const task = await Task.findById(taskId);
  if (!task) throw new ApiError(404, 'Task not found', 'NOT_FOUND');

  const isOwner = task.owner.toString() === userId.toString();
  const isShared = task.sharedWith.some((s) => s.userId.toString() === userId.toString());

  if (!isOwner && !isShared) throw new ApiError(403, 'Access denied', 'FORBIDDEN');

  if (task.status === 'done' && status !== 'done') {
    throw new ApiError(400, 'Cannot change status of a completed task', 'BAD_REQUEST');
  }

  task.status = status;
  await task.save();
  return task;
};

export const deleteTask = async (taskId, userId) => {
  if (!mongoose.isValidObjectId(taskId)) throw new ApiError(400, 'Invalid task ID', 'BAD_REQUEST');

  const task = await Task.findById(taskId);
  if (!task) throw new ApiError(404, 'Task not found', 'NOT_FOUND');
  if (task.owner.toString() !== userId.toString()) throw new ApiError(403, 'Only the owner can delete this task', 'FORBIDDEN');

  await task.deleteOne();
};

export const bulkCreate = async (tasks, userId) => {
  const docs = tasks.map((t) => ({ ...t, owner: userId }));
  return Task.insertMany(docs);
};

export const bulkDelete = async (ids, userId) => {
  const validIds = ids.filter((id) => mongoose.isValidObjectId(id));
  const result = await Task.deleteMany({ _id: { $in: validIds }, owner: userId });
  return { deleted: result.deletedCount };
};

export const bulkStatusUpdate = async (ids, status, userId) => {
  const validIds = ids.filter((id) => mongoose.isValidObjectId(id));

  const doneTasks = await Task.find({
    _id: { $in: validIds },
    status: 'done',
    $or: [{ owner: userId }, { 'sharedWith.userId': userId }],
  });

  if (doneTasks.length > 0 && status !== 'done') {
    throw new ApiError(400, `Cannot revert ${doneTasks.length} completed task(s) from done status`, 'BAD_REQUEST');
  }

  const result = await Task.updateMany(
    {
      _id: { $in: validIds },
      status: { $ne: 'done' },
      $or: [{ owner: userId }, { 'sharedWith.userId': userId }],
    },
    { $set: { status } }
  );

  return { updated: result.modifiedCount };
};

export const shareTasks = async (taskIds, userIds, ownerId) => {
  const validTaskIds = taskIds.filter((id) => mongoose.isValidObjectId(id));
  const validUserIds = userIds.filter((id) => mongoose.isValidObjectId(id));

  const tasks = await Task.find({ _id: { $in: validTaskIds }, owner: ownerId });
  if (tasks.length === 0) throw new ApiError(404, 'No tasks found or you are not the owner', 'NOT_FOUND');

  const users = await User.find({ _id: { $in: validUserIds } });
  if (users.length === 0) throw new ApiError(404, 'No users found', 'NOT_FOUND');

  const updates = tasks.map((task) => {
    users.forEach((user) => {
      const alreadyShared = task.sharedWith.some(
        (s) => s.userId.toString() === user._id.toString()
      );
      if (!alreadyShared && user._id.toString() !== ownerId.toString()) {
        task.sharedWith.push({ userId: user._id, sharedBy: ownerId });
      }
    });
    return task.save();
  });

  await Promise.all(updates);
  return { shared: tasks.length };
};

export const revokeShare = async (taskId, targetUserId, ownerId) => {
  if (!mongoose.isValidObjectId(taskId)) throw new ApiError(400, 'Invalid task ID', 'BAD_REQUEST');

  const task = await Task.findOne({ _id: taskId, owner: ownerId });
  if (!task) throw new ApiError(404, 'Task not found or you are not the owner', 'NOT_FOUND');

  task.sharedWith = task.sharedWith.filter(
    (s) => s.userId.toString() !== targetUserId
  );
  await task.save();
};
