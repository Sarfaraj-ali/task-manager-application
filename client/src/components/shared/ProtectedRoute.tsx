import { Navigate, Outlet } from 'react-router-dom';
import { useAppSelector } from '@/store/hooks';

export default function ProtectedRoute() {
  const isAuthenticated = useAppSelector(
    (s) => !!s.auth.accessToken && !!s.auth.user
  );
  return isAuthenticated ? <Outlet /> : <Navigate to="/login" replace />;
}
