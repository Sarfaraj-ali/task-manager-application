import { useState, useCallback, useEffect, useMemo } from 'react';
import { Plus, Trash2, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import TaskCard from '@/components/tasks/TaskCard';
import TaskFilters from '@/components/tasks/TaskFilters';
import TaskForm from '@/components/tasks/TaskForm';
import { useDebounce } from '@/hooks/useDebounce';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import {
  fetchTasks,
  createTask,
  bulkDeleteTasks,
  bulkStatusUpdate,
} from '@/store/slices/tasksSlice';
import type { TaskFilters as TFilters } from '@/types';

export default function Tasks() {
  const dispatch = useAppDispatch();
  const user = useAppSelector((s) => s.auth.user)!;
  const { items: tasks, pagination, fetchStatus, mutating } = useAppSelector((s) => s.tasks);

  const [filters, setFilters] = useState<TFilters>({ page: 1, limit: 10 });
  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebounce(searchInput, 400);
  const [createOpen, setCreateOpen] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [bulkStatus, setBulkStatus] = useState('');

  const queryParams = useMemo(
    () => ({ ...filters, ...(debouncedSearch ? { search: debouncedSearch } : {}) }),
    [filters, debouncedSearch]
  );

  useEffect(() => {
    dispatch(fetchTasks(queryParams));
  }, [queryParams, dispatch]);

  const isLoading = fetchStatus === 'loading' && tasks.length === 0;
  const isFetching = fetchStatus === 'loading';

  const handleCreate = async (body: any) => {
    const result = await dispatch(createTask(body));
    if (createTask.fulfilled.match(result)) {
      toast.success('Task created');
      setCreateOpen(false);
      dispatch(fetchTasks(queryParams));
    } else {
      toast.error((result.payload as string) || 'Failed to create task');
    }
  };

  const handleBulkDelete = async () => {
    const count = selected.length;
    const result = await dispatch(bulkDeleteTasks(selected));
    if (bulkDeleteTasks.fulfilled.match(result)) {
      toast.success(`${count} tasks deleted`);
      setSelected([]);
      dispatch(fetchTasks(queryParams));
    } else {
      toast.error((result.payload as string) || 'Failed to delete');
    }
  };

  const handleBulkStatus = async () => {
    const result = await dispatch(bulkStatusUpdate({ ids: selected, status: bulkStatus }));
    if (bulkStatusUpdate.fulfilled.match(result)) {
      toast.success('Status updated');
      setSelected([]);
      setBulkStatus('');
      dispatch(fetchTasks(queryParams));
    } else {
      toast.error((result.payload as string) || 'Failed to update');
    }
  };

  const updateFilters = useCallback((partial: Partial<TFilters>) => {
    setFilters((prev) => ({ ...prev, ...partial }));
  }, []);

  const handleSelect = (id: string, checked: boolean) => {
    setSelected((prev) => (checked ? [...prev, id] : prev.filter((x) => x !== id)));
  };

  const toggleAll = () => {
    if (!tasks) return;
    if (selected.length === tasks.length) setSelected([]);
    else setSelected(tasks.map((t) => t._id));
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Tasks</h1>
          {pagination && (
            <p className="text-sm text-slate-500 mt-0.5">
              {pagination.totalCount} total{isFetching && tasks.length > 0 && ' · updating...'}
            </p>
          )}
        </div>
        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-1" /> New Task
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Create Task</DialogTitle>
            </DialogHeader>
            <TaskForm onSubmit={handleCreate} loading={mutating} />
          </DialogContent>
        </Dialog>
      </div>

      <TaskFilters
        filters={filters}
        onFiltersChange={updateFilters}
        onSearchChange={setSearchInput}
        searchValue={searchInput}
      />

      {selected.length > 0 && (
        <div className="bg-slate-900 text-white rounded-lg px-4 py-2 flex items-center gap-3 flex-wrap">
          <span className="text-sm font-medium">{selected.length} selected</span>
          <div className="flex items-center gap-2 flex-1 flex-wrap">
            <Select value={bulkStatus} onValueChange={setBulkStatus}>
              <SelectTrigger className="h-7 bg-slate-800 border-slate-700 text-white text-xs w-36">
                <SelectValue placeholder="Change status..." />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="in_progress">In Progress</SelectItem>
                <SelectItem value="done">Done</SelectItem>
              </SelectContent>
            </Select>
            {bulkStatus && (
              <Button
                size="sm"
                variant="secondary"
                className="h-7 text-xs"
                onClick={handleBulkStatus}
                loading={mutating}
              >
                <RefreshCw className="h-3 w-3 mr-1" /> Apply
              </Button>
            )}
            <Button
              size="sm"
              variant="destructive"
              className="h-7 text-xs"
              onClick={handleBulkDelete}
              loading={mutating}
            >
              <Trash2 className="h-3 w-3 mr-1" /> Delete
            </Button>
          </div>
          <button
            className="text-slate-400 hover:text-white text-xs"
            onClick={() => setSelected([])}
          >
            Clear
          </button>
        </div>
      )}

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-36 rounded-lg" />
          ))}
        </div>
      ) : tasks.length === 0 ? (
        <div className="text-center py-16 text-slate-400">
          <p className="text-lg font-medium">No tasks found</p>
          <p className="text-sm mt-1">Create a new task or adjust your filters</p>
        </div>
      ) : (
        <>
          {tasks.length > 0 && (
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <button
                onClick={toggleAll}
                className="hover:text-slate-900 underline text-xs"
              >
                {selected.length === tasks.length ? 'Deselect all' : 'Select all'}
              </button>
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {tasks.map((task) => (
              <TaskCard
                key={task._id}
                task={task}
                selected={selected.includes(task._id)}
                onSelect={handleSelect}
                currentUserId={user._id}
              />
            ))}
          </div>

          {pagination && pagination.totalPages > 1 && (
            <div className="flex items-center justify-between pt-2">
              <Button
                variant="outline"
                size="sm"
                disabled={!pagination.hasPrev}
                onClick={() => updateFilters({ page: (filters.page || 1) - 1 })}
              >
                Previous
              </Button>
              <span className="text-sm text-slate-500">
                Page {pagination.currentPage} of {pagination.totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={!pagination.hasNext}
                onClick={() => updateFilters({ page: (filters.page || 1) + 1 })}
              >
                Next
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
