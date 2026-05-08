import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import type { User } from '@/types';
import api from '@/lib/axios';

interface UserSearchState {
  results: User[];
  searching: boolean;
}

const initialState: UserSearchState = {
  results: [],
  searching: false,
};

export const searchUsers = createAsyncThunk('userSearch/search', async (q: string) => {
  if (!q) return [];
  const res = await api.get(`/users/search?q=${encodeURIComponent(q)}`);
  return res.data.data as User[];
});

const userSearchSlice = createSlice({
  name: 'userSearch',
  initialState,
  reducers: {
    clearResults(state) {
      state.results = [];
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(searchUsers.pending, (state) => {
        state.searching = true;
      })
      .addCase(searchUsers.fulfilled, (state, action) => {
        state.searching = false;
        state.results = action.payload;
      })
      .addCase(searchUsers.rejected, (state) => {
        state.searching = false;
      });
  },
});

export const { clearResults } = userSearchSlice.actions;
export default userSearchSlice.reducer;
