import { useEffect } from 'react';
import { Laptop, Trash2, LogOut, ShieldAlert } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { fetchSessions, revokeSession, revokeAllSessions } from '@/store/slices/sessionsSlice';
import { logout } from '@/store/slices/authSlice';

function formatLastSeen(date: string) {
  const d = new Date(date);
  const now = new Date();
  const diff = now.getTime() - d.getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return d.toLocaleDateString();
}

export default function Settings() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { sessions, status, mutating } = useAppSelector((s) => s.sessions);

  useEffect(() => {
    dispatch(fetchSessions());
  }, [dispatch]);

  const handleRevoke = async (id: string) => {
    const result = await dispatch(revokeSession(id));
    if (revokeSession.fulfilled.match(result)) {
      toast.success('Session revoked');
    } else {
      toast.error((result.payload as string) || 'Failed to revoke');
    }
  };

  const handleRevokeAll = async () => {
    const result = await dispatch(revokeAllSessions());
    if (revokeAllSessions.fulfilled.match(result)) {
      toast.success('All sessions revoked');
      dispatch(logout());
      navigate('/login');
    } else {
      toast.error((result.payload as string) || 'Failed');
    }
  };

  const isLoading = status === 'loading';

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">Settings</h1>

      <div className="bg-white rounded-xl border shadow-sm p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-semibold text-slate-900">Active Sessions</h2>
            <p className="text-sm text-slate-500 mt-0.5">
              {sessions.length} active session{sessions.length !== 1 ? 's' : ''}
            </p>
          </div>
          {sessions.length > 1 && (
            <Button
              variant="destructive"
              size="sm"
              onClick={handleRevokeAll}
              loading={mutating}
            >
              <LogOut className="h-4 w-4 mr-1" /> Logout everywhere
            </Button>
          )}
        </div>

        {isLoading ? (
          <div className="space-y-2">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-16" />
            ))}
          </div>
        ) : sessions.length === 0 ? (
          <p className="text-sm text-slate-400 text-center py-4">No active sessions</p>
        ) : (
          <div className="space-y-2">
            {sessions.map((session) => (
              <div
                key={session.id}
                className="flex items-center justify-between border rounded-lg p-3 hover:bg-slate-50 transition-colors"
              >
                <div className="flex items-start gap-3">
                  <Laptop className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate max-w-xs">
                      {session.deviceInfo || 'Unknown device'}
                    </p>
                    <div className="flex items-center gap-2 mt-0.5 text-xs text-slate-400">
                      <span>{session.ipAddress}</span>
                      <span>·</span>
                      <span>Last seen {formatLastSeen(session.lastSeen)}</span>
                    </div>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 text-slate-400 hover:text-red-500 hover:bg-red-50 shrink-0"
                  onClick={() => handleRevoke(session.id)}
                  loading={mutating}
                  title="Revoke session"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="bg-red-50 border border-red-200 rounded-xl p-6 space-y-3">
        <div className="flex items-center gap-2">
          <ShieldAlert className="h-5 w-5 text-red-600" />
          <h2 className="font-semibold text-red-900">Danger Zone</h2>
        </div>
        <p className="text-sm text-red-700">
          Logging out everywhere will invalidate all your active sessions on all devices.
        </p>
        <Button
          variant="destructive"
          size="sm"
          onClick={handleRevokeAll}
          loading={mutating}
        >
          <LogOut className="h-4 w-4 mr-1" /> Logout from all devices
        </Button>
      </div>
    </div>
  );
}
