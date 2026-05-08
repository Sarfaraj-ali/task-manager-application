import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import type { Task, PaginationMeta, TaskFilters } from '@/types';
import api from '@/lib/axios';

interface TasksState {
  items: Task[];
  pagination: PaginationMeta | null;
  fetchStatus: 'idle' | 'loading' | 'succeeded' | 'failed';
  current: Task | null;
  currentStatus: 'idle' | 'loading' | 'succeeded' | 'failed';
  mutating: boolean;
}

const initialState: TasksState = {
  items: [],
  pagination: null,
  fetchStatus: 'idle',
  current: null,
  currentStatus: 'idle',
  mutating: false,
};

export const fetchTasks = createAsyncThunk(
  'tasks/fetchAll',
  async (params: TaskFilters) => {
    const res = await api.get('/tasks', { params });
    return res.data as { tasks: Task[]; pagination: PaginationMeta };
  }
);

export const fetchTask = createAsyncThunk('tasks/fetchOne', async (id: string) => {
  const res = await api.get(`/tasks/${id}`);
  return res.data.data as Task;
});

export const createTask = createAsyncThunk<Task, any, { rejectValue: string }>(
  'tasks/create',
  async (body, { rejectWithValue }) => {
    try {
      const res = await api.post('/tasks', body);
      return res.data.data as Task;
    } catch (err: any) {
      return rejectWithValue(err.response?.data?.message || 'Failed to create task');
    }
  }
);

export const updateTask = createAsyncThunk<
  Task,
  { id: string; body: any },
  { rejectValue: string }
>('tasks/update', async ({ id, body }, { rejectWithValue }) => {
  try {
    const res = await api.patch(`/tasks/${id}`, body);
    return res.data.data as Task;
  } catch (err: any) {
    return rejectWithValue(err.response?.data?.message || 'Update failed');
  }
});

export const deleteTask = createAsyncThunk<string, string, { rejectValue: string }>(
  'tasks/delete',
  async (id, { rejectWithValue }) => {
    try {
      await api.delete(`/tasks/${id}`);
      return id;
    } catch (err: any) {
      return rejectWithValue(err.response?.data?.message || 'Delete failed');
    }
  }
);

export const updateTaskStatus = createAsyncThunk<
  Task,
  { id: string; status: string },
  { rejectValue: string }
>('tasks/updateStatus', async ({ id, status }, { rejectWithValue }) => {
  try {
    const res = await api.patch(`/tasks/${id}/status`, { status });
    return res.data.data as Task;
  } catch (err: any) {
    return rejectWithValue(err.response?.data?.message || 'Update failed');
  }
});

export const bulkDeleteTasks = createAsyncThunk<
  string[],
  string[],
  { rejectValue: string }
>('tasks/bulkDelete', async (ids, { rejectWithValue }) => {
  try {
    await api.delete('/tasks/bulk/delete', { data: { ids } });
    return ids;
  } catch (err: any) {
    return rejectWithValue(err.response?.data?.message || 'Failed to delete');
  }
});

export const bulkStatusUpdate = createAsyncThunk<
  void,
  { ids: string[]; status: string },
  { rejectValue: string }
>('tasks/bulkStatus', async ({ ids, status }, { rejectWithValue }) => {
  try {
    await api.patch('/tasks/bulk/status', { ids, status });
  } catch (err: any) {
    return rejectWithValue(err.response?.data?.message || 'Failed to update');
  }
});

export const shareTask = createAsyncThunk<
  void,
  { taskIds: string[]; userIds: string[] },
  { rejectValue: string }
>('tasks/share', async ({ taskIds, userIds }, { rejectWithValue }) => {
  try {
    await api.post('/tasks/share', { taskIds, userIds });
  } catch (err: any) {
    return rejectWithValue(err.response?.data?.message || 'Failed to share');
  }
});

export const revokeShare = createAsyncThunk<
  void,
  { taskId: string; userId: string },
  { rejectValue: string }
>('tasks/revokeShare', async ({ taskId, userId }, { rejectWithValue }) => {
  try {
    await api.delete(`/tasks/${taskId}/share/${userId}`);
  } catch (err: any) {
    return rejectWithValue(err.response?.data?.message || 'Failed to revoke');
  }
});

const tasksSlice = createSlice({
  name: 'tasks',
  initialState,
  reducers: {
    clearCurrent(state) {
      state.current = null;
      state.currentStatus = 'idle';
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchTasks.pending, (state) => {
        state.fetchStatus = 'loading';
      })
      .addCase(fetchTasks.fulfilled, (state, action) => {
        state.fetchStatus = 'succeeded';
        state.items = action.payload.tasks;
        state.pagination = action.payload.pagination;
      })
      .addCase(fetchTasks.rejected, (state) => {
        state.fetchStatus = 'failed';
      })
      .addCase(fetchTask.pending, (state) => {
        state.currentStatus = 'loading';
      })
      .addCase(fetchTask.fulfilled, (state, action) => {
        state.currentStatus = 'succeeded';
        state.current = action.payload;
      })
      .addCase(fetchTask.rejected, (state) => {
        state.currentStatus = 'failed';
      })
      .addCase(createTask.pending, (state) => {
        state.mutating = true;
      })
      .addCase(createTask.fulfilled, (state) => {
        state.mutating = false;
      })
      .addCase(createTask.rejected, (state) => {
        state.mutating = false;
      })
      .addCase(updateTask.pending, (state) => {
        state.mutating = true;
      })
      .addCase(updateTask.fulfilled, (state, action) => {
        state.mutating = false;
        state.current = action.payload;
      })
      .addCase(updateTask.rejected, (state) => {
        state.mutating = false;
      })
      .addCase(deleteTask.pending, (state) => {
        state.mutating = true;
      })
      .addCase(deleteTask.fulfilled, (state) => {
        state.mutating = false;
        state.current = null;
      })
      .addCase(deleteTask.rejected, (state) => {
        state.mutating = false;
      })
      .addCase(updateTaskStatus.pending, (state) => {
        state.mutating = true;
      })
      .addCase(updateTaskStatus.fulfilled, (state, action) => {
        state.mutating = false;
        state.current = action.payload;
        const idx = state.items.findIndex((t) => t._id === action.payload._id);
        if (idx !== -1) state.items[idx] = action.payload;
      })
      .addCase(updateTaskStatus.rejected, (state) => {
        state.mutating = false;
      })
      .addCase(bulkDeleteTasks.pending, (state) => {
        state.mutating = true;
      })
      .addCase(bulkDeleteTasks.fulfilled, (state) => {
        state.mutating = false;
      })
      .addCase(bulkDeleteTasks.rejected, (state) => {
        state.mutating = false;
      })
      .addCase(bulkStatusUpdate.pending, (state) => {
        state.mutating = true;
      })
      .addCase(bulkStatusUpdate.fulfilled, (state) => {
        state.mutating = false;
      })
      .addCase(bulkStatusUpdate.rejected, (state) => {
        state.mutating = false;
      })
      .addCase(shareTask.pending, (state) => {
        state.mutating = true;
      })
      .addCase(shareTask.fulfilled, (state) => {
        state.mutating = false;
      })
      .addCase(shareTask.rejected, (state) => {
        state.mutating = false;
      })
      .addCase(revokeShare.pending, (state) => {
        state.mutating = true;
      })
      .addCase(revokeShare.fulfilled, (state) => {
        state.mutating = false;
      })
      .addCase(revokeShare.rejected, (state) => {
        state.mutating = false;
      });
  },
});

export const { clearCurrent } = tasksSlice.actions;
export default tasksSlice.reducer;
