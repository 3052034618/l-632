import { Navigate } from 'react-router-dom';
import { useAuth } from '../store/useAuth';
import type { UserRole } from '../../shared/types';
import { useEffect, useState } from 'react';

interface Props {
  children: React.ReactNode;
  roles?: UserRole[];
}

export default function ProtectedRoute({ children, roles }: Props) {
  const { token, user, initialized, fetchProfile } = useAuth();
  const [loading, setLoading] = useState(!initialized);

  useEffect(() => {
    if (token && !initialized) {
      fetchProfile().finally(() => setLoading(false));
    } else setLoading(false);
  }, []);

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="w-10 h-10 rounded-full border-4 border-brand-200 border-t-brand-500 animate-spin" />
      </div>
    );
  }
  if (!token) return <Navigate to="/login" replace />;
  if (roles && user && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return <>{children}</>;
}
