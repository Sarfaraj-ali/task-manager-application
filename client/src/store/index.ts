import { configureStore } from '@reduxjs/toolkit';
import authReducer from './slices/authSlice';
import tasksReducer from './slices/tasksSlice';
import profileReducer from './slices/profileSlice';
import sessionsReducer from './slices/sessionsSlice';
import userSearchReducer from './slices/userSearchSlice';

const store = configureStore({
  reducer: {
    auth: authReducer,
    tasks: tasksReducer,
    profile: profileReducer,
    sessions: sessionsReducer,
    userSearch: userSearchReducer,
  },
});

store.subscribe(() => {
  const { auth } = store.getState();
  localStorage.setItem(
    'auth-storage',
    JSON.stringify({
      user: auth.user,
      accessToken: auth.accessToken,
      refreshToken: auth.refreshToken,
    })
  );
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
export default store;
