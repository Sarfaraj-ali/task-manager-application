import { useState, useEffect } from 'react';
import { Search, UserMinus, UserPlus } from 'lucide-react';
import { toast } from 'sonner';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import type { Task } from '@/types';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { searchUsers, clearResults } from '@/store/slices/userSearchSlice';
import { shareTask, revokeShare, fetchTask } from '@/store/slices/tasksSlice';
import { useDebounce } from '@/hooks/useDebounce';

interface SharePanelProps {
  task: Task;
  currentUserId: string;
}

export default function SharePanel({ task, currentUserId }: SharePanelProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const debouncedQuery = useDebounce(searchQuery, 400);
  const dispatch = useAppDispatch();
  const { results: searchResults } = useAppSelector((s) => s.userSearch);
  const { mutating } = useAppSelector((s) => s.tasks);

  const isOwner = task.owner._id === currentUserId;

  useEffect(() => {
    if (debouncedQuery.length >= 1) {
      dispatch(searchUsers(debouncedQuery));
    } else {
      dispatch(clearResults());
    }
  }, [debouncedQuery, dispatch]);

  useEffect(() => {
    return () => { dispatch(clearResults()); };
  }, [dispatch]);

  const handleShare = async (userId: string) => {
    const result = await dispatch(shareTask({ taskIds: [task._id], userIds: [userId] }));
    if (shareTask.fulfilled.match(result)) {
      toast.success('Task shared');
      dispatch(fetchTask(task._id));
      setSearchQuery('');
      dispatch(clearResults());
    } else {
      toast.error((result.payload as string) || 'Failed to share');
    }
  };

  const handleRevoke = async (userId: string) => {
    const result = await dispatch(revokeShare({ taskId: task._id, userId }));
    if (revokeShare.fulfilled.match(result)) {
      toast.success('Share revoked');
      dispatch(fetchTask(task._id));
    } else {
      toast.error((result.payload as string) || 'Failed to revoke');
    }
  };

  const alreadySharedIds = task.sharedWith.map((s) => s.userId._id);

  return (
    <div className="space-y-4">
      <h3 className="font-semibold text-slate-900">Task Sharing</h3>

      {task.sharedWith.length > 0 && (
        <div>
          <p className="text-xs font-medium text-slate-500 mb-2">Shared with</p>
          <div className="space-y-2">
            {task.sharedWith.map((s) => (
              <div
                key={s.userId._id}
                className="flex items-center justify-between bg-slate-50 rounded-lg px-3 py-2"
              >
                <div className="flex items-center gap-2">
                  <div className="h-7 w-7 rounded-full bg-slate-200 flex items-center justify-center text-xs font-medium">
                    {s.userId.username[0].toUpperCase()}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-slate-900">@{s.userId.username}</p>
                    <p className="text-xs text-slate-400">{s.userId.email}</p>
                  </div>
                </div>
                {isOwner && (
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleRevoke(s.userId._id)}
                    loading={mutating}
                    className="h-7 w-7 text-red-500 hover:text-red-700 hover:bg-red-50"
                    title="Revoke access"
                  >
                    <UserMinus className="h-3.5 w-3.5" />
                  </Button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {isOwner && (
        <div>
          <p className="text-xs font-medium text-slate-500 mb-2">Add people</p>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input
              placeholder="Search by username or email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
            />
          </div>

          {searchResults.length > 0 && (
            <div className="mt-2 border rounded-lg overflow-hidden">
              {searchResults.map((user) => {
                const shared = alreadySharedIds.includes(user._id);
                return (
                  <div
                    key={user._id}
                    className="flex items-center justify-between px-3 py-2 hover:bg-slate-50 border-b last:border-0"
                  >
                    <div className="flex items-center gap-2">
                      <div className="h-7 w-7 rounded-full bg-slate-200 flex items-center justify-center text-xs font-medium">
                        {user.username[0].toUpperCase()}
                      </div>
                      <div>
                        <p className="text-sm font-medium">@{user.username}</p>
                        <p className="text-xs text-slate-400">{user.email}</p>
                      </div>
                    </div>
                    <Button
                      size="sm"
                      variant={shared ? 'secondary' : 'default'}
                      disabled={shared}
                      onClick={() => handleShare(user._id)}
                      loading={mutating}
                    >
                      <UserPlus className="h-3.5 w-3.5 mr-1" />
                      {shared ? 'Shared' : 'Share'}
                    </Button>
                  </div>
                );
              })}
            </div>
          )}

          {debouncedQuery.length >= 1 && searchResults.length === 0 && (
            <p className="text-sm text-slate-400 text-center py-3">No users found</p>
          )}
        </div>
      )}

      {!isOwner && (
        <p className="text-sm text-slate-500">
          Shared by{' '}
          <span className="font-medium">
            @{task.sharedWith.find((s) => s.userId._id === currentUserId)?.sharedBy.username}
          </span>
        </p>
      )}
    </div>
  );
}
