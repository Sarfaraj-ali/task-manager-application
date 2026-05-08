import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import type { Session } from '@/types';
import api from '@/lib/axios';

interface SessionsState {
  sessions: Session[];
  status: 'idle' | 'loading' | 'succeeded' | 'failed';
  mutating: boolean;
}

const initialState: SessionsState = {
  sessions: [],
  status: 'idle',
  mutating: false,
};

export const fetchSessions = createAsyncThunk('sessions/fetch', async () => {
  const res = await api.get('/sessions');
  return res.data.data as Session[];
});

export const revokeSession = createAsyncThunk<
  string,
  string,
  { rejectValue: string }
>('sessions/revoke', async (id, { rejectWithValue }) => {
  try {
    await api.delete(`/sessions/${id}`);
    return id;
  } catch (err: any) {
    return rejectWithValue(err.response?.data?.message || 'Failed to revoke');
  }
});

export const revokeAllSessions = createAsyncThunk<
  void,
  void,
  { rejectValue: string }
>('sessions/revokeAll', async (_, { rejectWithValue }) => {
  try {
    await api.delete('/sessions');
  } catch (err: any) {
    return rejectWithValue(err.response?.data?.message || 'Failed');
  }
});

const sessionsSlice = createSlice({
  name: 'sessions',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchSessions.pending, (state) => {
        state.status = 'loading';
      })
      .addCase(fetchSessions.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.sessions = action.payload;
      })
      .addCase(fetchSessions.rejected, (state) => {
        state.status = 'failed';
      })
      .addCase(revokeSession.pending, (state) => {
        state.mutating = true;
      })
      .addCase(revokeSession.fulfilled, (state, action) => {
        state.mutating = false;
        state.sessions = state.sessions.filter((s) => s.id !== action.payload);
      })
      .addCase(revokeSession.rejected, (state) => {
        state.mutating = false;
      })
      .addCase(revokeAllSessions.pending, (state) => {
        state.mutating = true;
      })
      .addCase(revokeAllSessions.fulfilled, (state) => {
        state.mutating = false;
        state.sessions = [];
      })
      .addCase(revokeAllSessions.rejected, (state) => {
        state.mutating = false;
      });
  },
});

export default sessionsSlice.reducer;
