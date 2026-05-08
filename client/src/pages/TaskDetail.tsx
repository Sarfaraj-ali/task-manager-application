import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Pencil, Trash2, Share2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import TaskForm from '@/components/tasks/TaskForm';
import SharePanel from '@/components/tasks/SharePanel';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import {
  fetchTask,
  updateTask,
  deleteTask,
  updateTaskStatus,
  clearCurrent,
} from '@/store/slices/tasksSlice';
import { cn, formatDate, isOverdue, priorityColors, statusColors, statusLabels } from '@/lib/utils';

export default function TaskDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();

  const user = useAppSelector((s) => s.auth.user)!;
  const { current: task, currentStatus, mutating } = useAppSelector((s) => s.tasks);

  const [editOpen, setEditOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);

  useEffect(() => {
    if (id) dispatch(fetchTask(id));
    return () => { dispatch(clearCurrent()); };
  }, [id, dispatch]);

  const isOwner = task?.owner._id === user._id;

  const handleUpdate = async (body: any) => {
    if (!id) return;
    const result = await dispatch(updateTask({ id, body }));
    if (updateTask.fulfilled.match(result)) {
      toast.success('Task updated');
      setEditOpen(false);
    } else {
      toast.error((result.payload as string) || 'Update failed');
    }
  };

  const handleDelete = async () => {
    if (!id) return;
    const result = await dispatch(deleteTask(id));
    if (deleteTask.fulfilled.match(result)) {
      toast.success('Task deleted');
      navigate('/tasks');
    } else {
      toast.error((result.payload as string) || 'Delete failed');
    }
  };

  const handleStatusChange = async (status: string) => {
    if (!id) return;
    const result = await dispatch(updateTaskStatus({ id, status }));
    if (updateTaskStatus.fulfilled.match(result)) {
      toast.success('Status updated');
    } else {
      toast.error((result.payload as string) || 'Update failed');
    }
  };

  if (currentStatus === 'loading' && !task) {
    return (
      <div className="max-w-2xl mx-auto space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-64" />
      </div>
    );
  }

  if (!task) return null;

  const overdue = isOverdue(task.dueDate, task.status);

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <div className="flex items-center gap-3">
        <Link to="/tasks" className="text-slate-500 hover:text-slate-900">
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-xl font-semibold text-slate-900 flex-1 truncate">{task.title}</h1>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => setShareOpen(true)}>
            <Share2 className="h-4 w-4 sm:mr-1" />
            <span className="hidden sm:inline">Share</span>
          </Button>
          {isOwner && (
            <>
              <Button variant="outline" size="sm" onClick={() => setEditOpen(true)}>
                <Pencil className="h-4 w-4 sm:mr-1" />
                <span className="hidden sm:inline">Edit</span>
              </Button>
              <Button
                variant="destructive"
                size="sm"
                onClick={handleDelete}
                loading={mutating}
              >
                <Trash2 className="h-4 w-4 sm:mr-1" />
                <span className="hidden sm:inline">Delete</span>
              </Button>
            </>
          )}
        </div>
      </div>

      <div className="bg-white rounded-xl border shadow-sm p-6 space-y-5">
        <div className="flex flex-wrap gap-2">
          <span className={cn('text-xs px-2.5 py-1 rounded-full font-medium', statusColors[task.status])}>
            {statusLabels[task.status]}
          </span>
          <span className={cn('text-xs px-2.5 py-1 rounded-full font-medium', priorityColors[task.priority])}>
            {task.priority}
          </span>
          {overdue && (
            <span className="text-xs px-2.5 py-1 rounded-full font-medium bg-red-50 text-red-600">
              Overdue
            </span>
          )}
        </div>

        {task.status !== 'done' && (
          <div className="flex items-center gap-2">
            <span className="text-sm text-slate-500">Change status:</span>
            <Select
              value={task.status}
              onValueChange={handleStatusChange}
              disabled={mutating}
            >
              <SelectTrigger className="h-8 w-36 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="in_progress">In Progress</SelectItem>
                <SelectItem value="done">Done</SelectItem>
              </SelectContent>
            </Select>
          </div>
        )}

        {task.description && (
          <div>
            <h3 className="text-sm font-medium text-slate-700 mb-2">Description</h3>
            <p className="text-sm text-slate-600 whitespace-pre-wrap">{task.description}</p>
          </div>
        )}

        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <span className="text-slate-500">Due date</span>
            <p className={cn('font-medium', overdue && 'text-red-500')}>
              {formatDate(task.dueDate)}
            </p>
          </div>
          <div>
            <span className="text-slate-500">Created</span>
            <p className="font-medium">{formatDate(task.createdAt)}</p>
          </div>
          <div>
            <span className="text-slate-500">Owner</span>
            <p className="font-medium">@{task.owner.username}</p>
          </div>
          <div>
            <span className="text-slate-500">Updated</span>
            <p className="font-medium">{formatDate(task.updatedAt)}</p>
          </div>
        </div>

        {task.tags.length > 0 && (
          <div>
            <span className="text-sm text-slate-500">Tags</span>
            <div className="flex flex-wrap gap-1.5 mt-1">
              {task.tags.map((tag) => (
                <span
                  key={tag}
                  className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded-full text-xs"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>
        )}

        {isOwner && task.sharedWith.length > 0 && (
          <div>
            <span className="text-sm text-slate-500">Shared with</span>
            <div className="flex flex-wrap gap-2 mt-1">
              {task.sharedWith.map((s) => (
                <span
                  key={s.userId._id}
                  className="bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full text-xs"
                >
                  @{s.userId.username}
                </span>
              ))}
            </div>
          </div>
        )}

        {!isOwner && (
          <div className="bg-blue-50 rounded-lg p-3 text-sm text-blue-700">
            Shared by @
            {task.sharedWith.find((s) => s.userId._id === user._id)?.sharedBy.username}
          </div>
        )}
      </div>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit Task</DialogTitle>
          </DialogHeader>
          <TaskForm
            defaultValues={task}
            isEditing
            currentStatus={task.status}
            onSubmit={handleUpdate}
            loading={mutating}
            submitLabel="Save Changes"
          />
        </DialogContent>
      </Dialog>

      <Dialog open={shareOpen} onOpenChange={setShareOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Share Task</DialogTitle>
          </DialogHeader>
          <SharePanel task={task} currentUserId={user._id} />
        </DialogContent>
      </Dialog>
    </div>
  );
}
