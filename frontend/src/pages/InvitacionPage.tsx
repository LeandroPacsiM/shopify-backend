import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../features/auth/AuthContext';
import AdminShell from '../shared/components/AdminShell';

/** Aterrizaje del enlace del correo (`/invitacion?token=…`). El token es
 * informativo: la aceptación vive en el buzón tras iniciar sesión. */
export default function InvitacionPage() {
  const [params] = useSearchParams();
  const { accessToken } = useAuth();
  const token = params.get('token');

  const cuerpo = (
    <div className="card">
      <h3>Te invitaron a ser staff de una tienda</h3>
      {!token && (
        <p className="muted small">
          Este enlace no trae invitación. Pide al propietario que te la reenvíe.
        </p>
      )}
      {token && !accessToken && (
        <p className="muted small">
          Si aún no tienes cuenta, regístrate primero y luego acepta la invitación en tu buzón.
        </p>
      )}
      {token && accessToken && (
        <p className="muted small">Tu invitación te espera en el buzón de Equipo.</p>
      )}
      <div className="btn-row" style={{ maxWidth: 420 }}>
        {!accessToken && (
          <>
            <Link to="/login" className="btn btn-primary" style={{ textAlign: 'center' }}>
              Iniciar sesión
            </Link>
            <Link to="/registro" className="btn" style={{ textAlign: 'center' }}>
              Crear cuenta
            </Link>
          </>
        )}
        {accessToken && (
          <Link to="/tienda/equipo" className="btn btn-primary" style={{ textAlign: 'center' }}>
            Ir a mi buzón
          </Link>
        )}
      </div>
    </div>
  );

  if (!accessToken) return <div className="page-head">{cuerpo}</div>;
  return <AdminShell>{cuerpo}</AdminShell>;
}
