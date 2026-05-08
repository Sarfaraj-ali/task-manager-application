import mongoose from 'mongoose';

const sharedWithSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  sharedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  sharedAt: { type: Date, default: Date.now },
}, { _id: false });

const taskSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true,
    maxlength: 200,
  },
  description: { type: String, default: '' },
  status: {
    type: String,
    enum: ['pending', 'in_progress', 'done'],
    default: 'pending',
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high', 'critical'],
    default: 'medium',
  },
  dueDate: { type: Date, default: null },
  tags: [{ type: String, trim: true }],
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  sharedWith: [sharedWithSchema],
}, { timestamps: true });

taskSchema.index({ owner: 1 });
taskSchema.index({ status: 1 });
taskSchema.index({ dueDate: 1 });
taskSchema.index({ 'sharedWith.userId': 1 });
taskSchema.index({ title: 'text', description: 'text' });

taskSchema.pre('save', function (next) {
  if (this.isModified('status') && this._previousStatus === 'done') {
    const err = new Error('Cannot change status of a completed task');
    err.statusCode = 400;
    return next(err);
  }
  next();
});

export default mongoose.model('Task', taskSchema);
