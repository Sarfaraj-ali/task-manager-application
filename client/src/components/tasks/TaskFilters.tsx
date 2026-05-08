import { useState } from 'react';
import { Search, Filter, X, SlidersHorizontal } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { TaskFilters } from '@/types';

interface TaskFiltersProps {
  filters: TaskFilters;
  onFiltersChange: (filters: Partial<TaskFilters>) => void;
  onSearchChange: (value: string) => void;
  searchValue: string;
}

export default function TaskFilters({ filters, onFiltersChange, onSearchChange, searchValue }: TaskFiltersProps) {
  const [showFilters, setShowFilters] = useState(false);

  const hasActiveFilters = filters.status || filters.priority || filters.tags || filters['dueDate[from]'] || filters['dueDate[to]'] || filters.shared;

  const clearFilters = () => {
    onFiltersChange({ status: undefined, priority: undefined, tags: undefined, 'dueDate[from]': undefined, 'dueDate[to]': undefined, shared: undefined, page: 1 });
  };

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Search tasks..."
            value={searchValue}
            onChange={(e) => onSearchChange(e.target.value)}
            className="pl-9"
          />
        </div>
        <Button
          variant={showFilters ? 'secondary' : 'outline'}
          size="icon"
          onClick={() => setShowFilters(!showFilters)}
          title="Filters"
        >
          <SlidersHorizontal className="h-4 w-4" />
        </Button>
        {hasActiveFilters && (
          <Button variant="outline" size="icon" onClick={clearFilters} title="Clear filters">
            <X className="h-4 w-4" />
          </Button>
        )}
      </div>

      {showFilters && (
        <div className="bg-white rounded-lg border p-4 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
          <div>
            <label className="text-xs font-medium text-slate-600 mb-1 block">Status</label>
            <Select
              value={filters.status || 'all'}
              onValueChange={(v) => onFiltersChange({ status: v === 'all' ? undefined : v, page: 1 })}
            >
              <SelectTrigger className="h-8 text-xs">
                <SelectValue placeholder="All statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="in_progress">In Progress</SelectItem>
                <SelectItem value="done">Done</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <label className="text-xs font-medium text-slate-600 mb-1 block">Priority</label>
            <Select
              value={filters.priority || 'all'}
              onValueChange={(v) => onFiltersChange({ priority: v === 'all' ? undefined : v, page: 1 })}
            >
              <SelectTrigger className="h-8 text-xs">
                <SelectValue placeholder="All priorities" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                <SelectItem value="low">Low</SelectItem>
                <SelectItem value="medium">Medium</SelectItem>
                <SelectItem value="high">High</SelectItem>
                <SelectItem value="critical">Critical</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <label className="text-xs font-medium text-slate-600 mb-1 block">Sort By</label>
            <Select
              value={filters.sortBy || 'createdAt'}
              onValueChange={(v) => onFiltersChange({ sortBy: v, page: 1 })}
            >
              <SelectTrigger className="h-8 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="createdAt">Created At</SelectItem>
                <SelectItem value="dueDate">Due Date</SelectItem>
                <SelectItem value="priority">Priority</SelectItem>
                <SelectItem value="title">Title</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <label className="text-xs font-medium text-slate-600 mb-1 block">Order</label>
            <Select
              value={filters.sortOrder || 'desc'}
              onValueChange={(v) => onFiltersChange({ sortOrder: v, page: 1 })}
            >
              <SelectTrigger className="h-8 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="desc">Newest first</SelectItem>
                <SelectItem value="asc">Oldest first</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <label className="text-xs font-medium text-slate-600 mb-1 block">Due From</label>
            <Input
              type="date"
              value={filters['dueDate[from]'] || ''}
              onChange={(e) => onFiltersChange({ 'dueDate[from]': e.target.value || undefined, page: 1 })}
              className="h-8 text-xs"
            />
          </div>

          <div>
            <label className="text-xs font-medium text-slate-600 mb-1 block">Due To</label>
            <Input
              type="date"
              value={filters['dueDate[to]'] || ''}
              onChange={(e) => onFiltersChange({ 'dueDate[to]': e.target.value || undefined, page: 1 })}
              className="h-8 text-xs"
            />
          </div>

          <div className="flex items-end">
            <label className="flex items-center gap-2 text-xs font-medium text-slate-600 cursor-pointer">
              <input
                type="checkbox"
                checked={filters.shared === 'true'}
                onChange={(e) => onFiltersChange({ shared: e.target.checked ? 'true' : undefined, page: 1 })}
                className="rounded border-slate-300"
              />
              Shared with me
            </label>
          </div>
        </div>
      )}
    </div>
  );
}
