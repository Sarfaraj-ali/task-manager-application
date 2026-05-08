import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Menu, X, CheckSquare, LogOut, User, Settings } from 'lucide-react';
import { toast } from 'sonner';
import DigitalClock from './DigitalClock';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { logout } from '@/store/slices/authSlice';
import api from '@/lib/axios';
import { Button } from '@/components/ui/button';

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useAppDispatch();
  const user = useAppSelector((s) => s.auth.user);
  const refreshToken = useAppSelector((s) => s.auth.refreshToken);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await api.post('/auth/logout', { refreshToken });
    } catch {
      toast.error('Logout failed');
    } finally {
      dispatch(logout());
      navigate('/login');
      setLoggingOut(false);
    }
  };

  const navLinks = [
    { to: '/tasks', label: 'Tasks' },
    { to: '/profile', label: 'Profile' },
    { to: '/settings', label: 'Settings' },
  ];

  const isActive = (path: string) =>
    location.pathname === path || location.pathname.startsWith(path + '/');

  return (
    <nav className="sticky top-0 z-40 bg-white border-b border-slate-200 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14">
          <div className="flex items-center gap-6">
            <Link to="/tasks" className="flex items-center gap-2 font-semibold text-slate-900">
              <CheckSquare className="h-5 w-5" />
              <span className="hidden sm:inline">TaskManager</span>
            </Link>
            <div className="hidden md:flex items-center gap-1">
              {navLinks.map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                    isActive(link.to)
                      ? 'bg-slate-100 text-slate-900'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  {link.label}
                </Link>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <DigitalClock />
            <div className="hidden md:flex items-center gap-2">
              <span className="text-sm text-slate-600">@{user?.username}</span>
              <Button
                variant="ghost"
                size="icon"
                onClick={handleLogout}
                loading={loggingOut}
                title="Logout"
              >
                <LogOut className="h-4 w-4" />
              </Button>
            </div>
            <button
              className="md:hidden p-1.5 rounded-md hover:bg-slate-100"
              onClick={() => setMobileOpen(!mobileOpen)}
              aria-label="Toggle menu"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1">
          {navLinks.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium ${
                isActive(link.to) ? 'bg-slate-100 text-slate-900' : 'text-slate-600'
              }`}
            >
              {link.label === 'Profile' && <User className="h-4 w-4" />}
              {link.label === 'Settings' && <Settings className="h-4 w-4" />}
              {link.label === 'Tasks' && <CheckSquare className="h-4 w-4" />}
              {link.label}
            </Link>
          ))}
          <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
            <span className="text-sm text-slate-500">@{user?.username}</span>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                handleLogout();
                setMobileOpen(false);
              }}
              loading={loggingOut}
            >
              <LogOut className="h-4 w-4 mr-1" /> Logout
            </Button>
          </div>
        </div>
      )}
    </nav>
  );
}
