import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Provider } from 'react-redux';
import { Toaster } from 'sonner';
import store from '@/store';
import { setTokens, logout } from '@/store/slices/authSlice';
import { injectStoreActions } from '@/lib/axios';
import Layout from '@/components/layout/Layout';
import ProtectedRoute from '@/components/shared/ProtectedRoute';
import Login from '@/pages/Login';
import Signup from '@/pages/Signup';
import Tasks from '@/pages/Tasks';
import TaskDetail from '@/pages/TaskDetail';
import Profile from '@/pages/Profile';
import Settings from '@/pages/Settings';

injectStoreActions(
  () => store.getState().auth,
  (tokens) => store.dispatch(setTokens(tokens)),
  () => store.dispatch(logout())
);

export default function App() {
  return (
    <Provider store={store}>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route element={<ProtectedRoute />}>
            <Route element={<Layout />}>
              <Route index element={<Navigate to="/tasks" replace />} />
              <Route path="/tasks" element={<Tasks />} />
              <Route path="/tasks/:id" element={<TaskDetail />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/settings" element={<Settings />} />
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/tasks" replace />} />
        </Routes>
      </BrowserRouter>
      <Toaster position="top-right" richColors />
    </Provider>
  );
}
