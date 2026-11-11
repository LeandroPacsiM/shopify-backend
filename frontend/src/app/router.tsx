import { Navigate, Route, Routes } from 'react-router-dom';
import AdminPage from '../pages/admin/AdminPage';
import CrearTiendaPage from '../pages/admin/CrearTiendaPage';
import EmailPage from '../pages/auth/EmailPage';
import LoginPage from '../pages/auth/LoginPage';
import PasswordPage from '../pages/auth/PasswordPage';
import RegistroPage from '../pages/auth/RegistroPage';
import TotpPage from '../pages/auth/TotpPage';
import LandingPage from '../pages/marketing/LandingPage';
import { RequireAuth } from './guards';

/**
 * Un solo SPA, tres superficies (diagramas/01):
 * `/` landing comerciante · `/login…` auth staff · `/admin…` gestión de tienda.
 * Storefront `/t/:slug` y checkout aislado quedan para su feature.
 */
export default function Router() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/registro" element={<RegistroPage />} />
      <Route path="/email" element={<EmailPage />} />
      <Route path="/password" element={<PasswordPage />} />
      <Route path="/totp" element={<TotpPage />} />
      <Route
        path="/tiendas/nueva"
        element={
          <RequireAuth>
            <CrearTiendaPage />
          </RequireAuth>
        }
      />
      <Route
        path="/admin"
        element={
          <RequireAuth>
            <AdminPage />
          </RequireAuth>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
