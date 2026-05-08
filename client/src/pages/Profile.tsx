import { useRef, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Camera, Save } from 'lucide-react';
import { toast } from 'sonner';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Skeleton } from '@/components/ui/skeleton';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import {
  fetchProfile,
  updateProfile,
  updateAvatar,
  changePassword,
} from '@/store/slices/profileSlice';

const profileSchema = z.object({
  username: z.string().min(3).max(30).regex(/^[a-zA-Z0-9_]+$/).optional().or(z.literal('')),
  email: z.string().email().optional().or(z.literal('')),
  fullName: z.string().max(100).optional(),
  bio: z.string().max(500).optional(),
});

const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Required'),
    newPassword: z
      .string()
      .min(8)
      .regex(/[A-Z]/, 'Uppercase required')
      .regex(/[0-9]/, 'Digit required')
      .regex(/[^a-zA-Z0-9]/, 'Special char required'),
    confirmPassword: z.string(),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export default function Profile() {
  const fileRef = useRef<HTMLInputElement>(null);
  const dispatch = useAppDispatch();
  const { profile: user, status, mutating } = useAppSelector((s) => s.profile);

  useEffect(() => {
    dispatch(fetchProfile());
  }, [dispatch]);

  const {
    register: reg,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(profileSchema),
    values: {
      username: user?.username || '',
      email: user?.email || '',
      fullName: user?.fullName || '',
      bio: user?.bio || '',
    },
  });

  const {
    register: regPwd,
    handleSubmit: handlePwd,
    reset: resetPwd,
    formState: { errors: errPwd },
  } = useForm({ resolver: zodResolver(passwordSchema) });

  const handleProfileUpdate = async (body: any) => {
    const result = await dispatch(updateProfile(body));
    if (updateProfile.fulfilled.match(result)) {
      toast.success('Profile updated');
    } else {
      toast.error((result.payload as string) || 'Update failed');
    }
  };

  const handleAvatarChange = async (file: File) => {
    const result = await dispatch(updateAvatar(file));
    if (updateAvatar.fulfilled.match(result)) {
      toast.success('Avatar updated');
    } else {
      toast.error((result.payload as string) || 'Upload failed');
    }
  };

  const handlePasswordChange = async (body: any) => {
    const result = await dispatch(changePassword(body));
    if (changePassword.fulfilled.match(result)) {
      toast.success('Password changed');
      resetPwd();
    } else {
      toast.error((result.payload as string) || 'Change failed');
    }
  };

  if (status === 'loading' && !user) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-48" />
        <Skeleton className="h-48" />
      </div>
    );
  }

  const avatarUrl = user?.avatarUrl
    ? user.avatarUrl.startsWith('/')
      ? user.avatarUrl
      : `/${user.avatarUrl}`
    : null;

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">Profile</h1>

      <div className="bg-white rounded-xl border shadow-sm p-6 space-y-5">
        <div className="flex items-center gap-4">
          <div className="relative">
            <div className="h-20 w-20 rounded-full bg-slate-200 overflow-hidden flex items-center justify-center">
              {avatarUrl ? (
                <img src={avatarUrl} alt="avatar" className="h-full w-full object-cover" />
              ) : (
                <span className="text-2xl font-semibold text-slate-500">
                  {user?.username?.[0]?.toUpperCase()}
                </span>
              )}
            </div>
            <button
              onClick={() => fileRef.current?.click()}
              className="absolute -bottom-1 -right-1 bg-slate-900 text-white rounded-full p-1.5 hover:bg-slate-700"
              title="Change avatar"
            >
              <Camera className="h-3 w-3" />
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleAvatarChange(file);
              }}
            />
          </div>
          <div>
            <p className="font-semibold text-slate-900">@{user?.username}</p>
            <p className="text-sm text-slate-500">{user?.email}</p>
            {mutating && (
              <p className="text-xs text-slate-400 mt-1">Saving...</p>
            )}
          </div>
        </div>

        <form onSubmit={handleSubmit(handleProfileUpdate)} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label>Username</Label>
              <Input {...reg('username')} className="mt-1" />
              {errors.username && (
                <p className="text-xs text-red-500 mt-1">
                  {(errors.username as any).message}
                </p>
              )}
            </div>
            <div>
              <Label>Email</Label>
              <Input type="email" {...reg('email')} className="mt-1" />
              {errors.email && (
                <p className="text-xs text-red-500 mt-1">
                  {(errors.email as any).message}
                </p>
              )}
            </div>
          </div>
          <div>
            <Label>Full Name</Label>
            <Input {...reg('fullName')} placeholder="Optional" className="mt-1" />
          </div>
          <div>
            <Label>Bio</Label>
            <Textarea
              {...reg('bio')}
              placeholder="Tell us about yourself"
              className="mt-1"
              rows={3}
            />
          </div>
          <Button type="submit" loading={mutating}>
            <Save className="h-4 w-4 mr-1" /> Save Changes
          </Button>
        </form>
      </div>

      <div className="bg-white rounded-xl border shadow-sm p-6 space-y-4">
        <h2 className="font-semibold text-slate-900">Change Password</h2>
        <form onSubmit={handlePwd(handlePasswordChange)} className="space-y-4">
          <div>
            <Label>Current Password</Label>
            <Input
              type="password"
              {...regPwd('currentPassword')}
              className="mt-1"
              autoComplete="current-password"
            />
            {errPwd.currentPassword && (
              <p className="text-xs text-red-500 mt-1">
                {errPwd.currentPassword.message}
              </p>
            )}
          </div>
          <div>
            <Label>New Password</Label>
            <Input
              type="password"
              {...regPwd('newPassword')}
              className="mt-1"
              autoComplete="new-password"
            />
            {errPwd.newPassword && (
              <p className="text-xs text-red-500 mt-1">{errPwd.newPassword.message}</p>
            )}
          </div>
          <div>
            <Label>Confirm Password</Label>
            <Input
              type="password"
              {...regPwd('confirmPassword')}
              className="mt-1"
              autoComplete="new-password"
            />
            {errPwd.confirmPassword && (
              <p className="text-xs text-red-500 mt-1">
                {errPwd.confirmPassword.message}
              </p>
            )}
          </div>
          <Button type="submit" variant="secondary" loading={mutating}>
            Update Password
          </Button>
        </form>
      </div>
    </div>
  );
}
