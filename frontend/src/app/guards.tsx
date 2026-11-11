import { Navigate } from 'react-router-dom';
import type { ReactNode } from 'react';
import { useAuth } from '../features/auth/AuthContext';

/** Superficie staff: espera a restaurar la sesión antes de decidir. */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { accessToken, restaurando } = useAuth();
  if (restaurando) return <p className="muted" style={{ padding: 24 }}>Restaurando sesión…</p>;
  if (!accessToken) return <Navigate to="/login" replace />;
  return <>{children}</>;
}
