import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import type { User } from '@/types';
import api from '@/lib/axios';
import { setUser } from './authSlice';

interface ProfileState {
  profile: User | null;
  status: 'idle' | 'loading' | 'succeeded' | 'failed';
  mutating: boolean;
}

const initialState: ProfileState = {
  profile: null,
  status: 'idle',
  mutating: false,
};

export const fetchProfile = createAsyncThunk('profile/fetch', async () => {
  const res = await api.get('/users/me');
  return res.data.data as User;
});

export const updateProfile = createAsyncThunk<
  User,
  any,
  { rejectValue: string }
>('profile/update', async (body, { dispatch, rejectWithValue }) => {
  try {
    const res = await api.patch('/users/me', body);
    const user = res.data.data as User;
    dispatch(setUser(user));
    return user;
  } catch (err: any) {
    return rejectWithValue(err.response?.data?.message || 'Update failed');
  }
});

export const updateAvatar = createAsyncThunk<
  User,
  File,
  { rejectValue: string }
>('profile/avatar', async (file, { rejectWithValue }) => {
  try {
    const form = new FormData();
    form.append('avatar', file);
    const res = await api.post('/users/me/avatar', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data.data as User;
  } catch (err: any) {
    return rejectWithValue(err.response?.data?.message || 'Upload failed');
  }
});

export const changePassword = createAsyncThunk<
  void,
  any,
  { rejectValue: string }
>('profile/password', async (body, { rejectWithValue }) => {
  try {
    await api.patch('/users/me/password', body);
  } catch (err: any) {
    return rejectWithValue(err.response?.data?.message || 'Change failed');
  }
});

const profileSlice = createSlice({
  name: 'profile',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchProfile.pending, (state) => {
        state.status = 'loading';
      })
      .addCase(fetchProfile.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.profile = action.payload;
      })
      .addCase(fetchProfile.rejected, (state) => {
        state.status = 'failed';
      })
      .addCase(updateProfile.pending, (state) => {
        state.mutating = true;
      })
      .addCase(updateProfile.fulfilled, (state, action) => {
        state.mutating = false;
        state.profile = action.payload;
      })
      .addCase(updateProfile.rejected, (state) => {
        state.mutating = false;
      })
      .addCase(updateAvatar.pending, (state) => {
        state.mutating = true;
      })
      .addCase(updateAvatar.fulfilled, (state, action) => {
        state.mutating = false;
        state.profile = action.payload;
      })
      .addCase(updateAvatar.rejected, (state) => {
        state.mutating = false;
      })
      .addCase(changePassword.pending, (state) => {
        state.mutating = true;
      })
      .addCase(changePassword.fulfilled, (state) => {
        state.mutating = false;
      })
      .addCase(changePassword.rejected, (state) => {
        state.mutating = false;
      });
  },
});

export default profileSlice.reducer;
