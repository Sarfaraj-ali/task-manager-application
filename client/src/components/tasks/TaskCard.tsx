import { Link } from 'react-router-dom';
import { Calendar, Tag, Share2 } from 'lucide-react';
import type { Task } from '@/types';
import { cn, formatDate, isOverdue, priorityColors, statusColors, statusLabels } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';

interface TaskCardProps {
  task: Task;
  selected?: boolean;
  onSelect?: (id: string, checked: boolean) => void;
  currentUserId: string;
}

export default function TaskCard({ task, selected, onSelect, currentUserId }: TaskCardProps) {
  const overdue = isOverdue(task.dueDate, task.status);
  const isOwner = task.owner._id === currentUserId;
  const sharedByUser = !isOwner
    ? task.sharedWith.find((s) => s.userId._id === currentUserId)?.sharedBy
    : null;

  return (
    <div className={cn(
      'bg-white rounded-lg border shadow-sm hover:shadow-md transition-shadow p-4 flex flex-col gap-3',
      task.status === 'done' && 'opacity-75',
      selected && 'ring-2 ring-slate-900'
    )}>
      <div className="flex items-start gap-3">
        {onSelect && (
          <Checkbox
            checked={selected}
            onCheckedChange={(v) => onSelect(task._id, !!v)}
            className="mt-0.5 shrink-0"
          />
        )}
        <div className="flex-1 min-w-0">
          <Link
            to={`/tasks/${task._id}`}
            className="font-medium text-slate-900 hover:text-slate-700 line-clamp-2 leading-snug"
          >
            {task.title}
          </Link>
          {task.description && (
            <p className="text-sm text-slate-500 mt-1 line-clamp-2">{task.description}</p>
          )}
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        <span className={cn('text-xs px-2 py-0.5 rounded-full font-medium', statusColors[task.status])}>
          {statusLabels[task.status]}
        </span>
        <span className={cn('text-xs px-2 py-0.5 rounded-full font-medium', priorityColors[task.priority])}>
          {task.priority}
        </span>
      </div>

      {task.tags.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {task.tags.slice(0, 3).map((tag) => (
            <Badge key={tag} variant="secondary" className="text-xs">
              <Tag className="h-2.5 w-2.5 mr-1" />{tag}
            </Badge>
          ))}
          {task.tags.length > 3 && (
            <Badge variant="outline" className="text-xs">+{task.tags.length - 3}</Badge>
          )}
        </div>
      )}

      <div className="flex items-center justify-between text-xs text-slate-400 pt-1 border-t border-slate-100">
        <div className="flex items-center gap-3">
          {task.dueDate && (
            <span className={cn('flex items-center gap-1', overdue && 'text-red-500 font-medium')}>
              <Calendar className="h-3 w-3" />
              {formatDate(task.dueDate)}
              {overdue && ' (overdue)'}
            </span>
          )}
          {task.sharedWith.length > 0 && isOwner && (
            <span className="flex items-center gap-1 text-blue-500">
              <Share2 className="h-3 w-3" />
              {task.sharedWith.length}
            </span>
          )}
        </div>
        {sharedByUser && (
          <span className="text-slate-400 text-xs">
            Shared by @{sharedByUser.username}
          </span>
        )}
      </div>
    </div>
  );
}
