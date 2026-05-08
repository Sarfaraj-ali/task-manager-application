export interface User {
  _id: string;
  username: string;
  email: string;
  fullName?: string;
  bio?: string;
  avatarUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export type TaskStatus = 'pending' | 'in_progress' | 'done';
export type TaskPriority = 'low' | 'medium' | 'high' | 'critical';

export interface SharedWith {
  userId: User;
  sharedBy: User;
  sharedAt: string;
}

export interface Task {
  _id: string;
  title: string;
  description?: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate?: string | null;
  tags: string[];
  owner: User;
  sharedWith: SharedWith[];
  createdAt: string;
  updatedAt: string;
}

export interface PaginationMeta {
  totalCount: number;
  totalPages: number;
  currentPage: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export interface TasksResponse {
  success: boolean;
  tasks: Task[];
  pagination: PaginationMeta;
}

export interface Session {
  id: string;
  deviceInfo: string;
  ipAddress: string;
  lastSeen: string;
  createdAt: string;
}

export interface TaskFilters {
  search?: string;
  status?: string;
  priority?: string;
  tags?: string;
  'dueDate[from]'?: string;
  'dueDate[to]'?: string;
  sortBy?: string;
  sortOrder?: string;
  page?: number;
  limit?: number;
  shared?: string;
}
