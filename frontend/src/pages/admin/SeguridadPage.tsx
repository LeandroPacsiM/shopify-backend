import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { ChevronLeft, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../features/auth/AuthContext';
import { slugActivo } from '../../features/equipo/api';
import { obtenerTienda } from '../../features/tienda/api';
import AdminShell from '../../shared/components/AdminShell';
import SettingsSidebar from '../../shared/components/SettingsSidebar';
import EnrolarTotp from '../../shared/components/EnrolarTotp';

/** Configuración → Seguridad: verificación en dos pasos (TOTP) con QR. */
export default function SeguridadPage() {
  const { accessToken, restaurando, email, mfa } = useAuth();
  const slug = slugActivo();
  const [tienda, setTienda] = useState<{ nombre: string | null; colorPrincipal: string | null } | null>(null);
  const [reinscribiendo, setReinscribiendo] = useState(false);
  const [backupCodes, setBackupCodes] = useState<string[] | null>(null);

  if (restaurando) return <p className="muted">Restaurando sesión…</p>;
  if (!accessToken) return <Navigate to="/login" replace />;

  if (tienda === null && slug) {
    obtenerTienda(accessToken)
      .then((t) => setTienda({ nombre: t.nombre, colorPrincipal: t.colorPrincipal }))
      .catch(() => setTienda({ nombre: null, colorPrincipal: null }));
  }

  const activa = mfa === 'completa';

  return (
    <AdminShell
      barraSecundaria={
        <SettingsSidebar
          nombre={tienda?.nombre ?? null}
          slug={slug}
          colorPrincipal={tienda?.colorPrincipal ?? null}
          activo="seguridad"
        />
      }
    >
      <Link
        to="/tienda/configuracion"
        className="mb-3 inline-flex items-center gap-1 text-[14px] font-semibold text-zinc-600 lg:hidden"
      >
        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        Configuración
      </Link>
      <div className="page-head">
        <div>
          <h2>Verificación en dos pasos</h2>
          <p className="muted small" style={{ margin: '4px 0 0' }}>
            Protege tu cuenta de administrador con un código de 6 dígitos que cambia cada 30 segundos.
          </p>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
            activa
              ? 'border border-[#0d5926]/30 bg-[#f0f7f2] text-[#0d5926]'
              : 'border border-[#e1e3e5] bg-[#f6f6f7] text-[#6d7175]'
          }`}
        >
          <span className={`h-1.5 w-1.5 rounded-full ${activa ? 'bg-[#0d5926]' : 'bg-[#8c9196]'}`} />
          {activa ? 'Activa' : 'No activada'}
        </span>
      </div>

      <div className="card" style={{ maxWidth: 560 }}>
        <h3 className="m-0 flex items-center gap-2 text-[15px] font-bold">
          <ShieldCheck className="h-5 w-5 text-[#0d5926]" aria-hidden="true" />
          {activa && !reinscribiendo && !backupCodes ? 'Tu cuenta está protegida' : 'Activar verificación'}
        </h3>

        {activa && !reinscribiendo && !backupCodes ? (
          <>
            <p className="muted small mt-2">
              La verificación en dos pasos está activa. Para re-generar el QR (por ejemplo, si
              perdiste el celular) pulsa el botón; se te darán nuevos códigos de respaldo.
            </p>
            <button
              type="button"
              onClick={() => setReinscribiendo(true)}
              className="btn btn-primary"
              style={{ width: 'auto', marginTop: 12 }}
            >
              Volver a generar el QR
            </button>
          </>
        ) : email ? (
          <div className="mt-3">
            <EnrolarTotp email={email} onCompletado={(codes) => setBackupCodes(codes)} />
          </div>
        ) : (
          <p className="muted mt-2">No se pudo identificar tu cuenta. Vuelve a iniciar sesión.</p>
        )}

        {backupCodes && backupCodes.length > 0 && (
          <div className="mt-4 rounded-xl border border-[#c3e3cc] bg-[#f0f7f2] p-4">
            <p className="m-0 text-[13px] font-bold text-[#0d5926]">¡Cuenta protegida! Guarda estos códigos de respaldo.</p>
            <ul className="columns-2 mt-2 font-mono text-[13px] text-[#202223]">
              {backupCodes.map((b) => (
                <li key={b} className="mb-1 break-inside-avoid">{b}</li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => { setBackupCodes(null); setReinscribiendo(false); }}
              className="btn btn-primary"
              style={{ width: 'auto', marginTop: 10 }}
            >
              He guardado los códigos
            </button>
          </div>
        )}

        <p className="muted small mt-4">
          Usa Google Authenticator, Microsoft Authenticator o cualquier app compatible con TOTP.
          Guarda los códigos de respaldo en un lugar seguro: son la única forma de entrar si pierdes
          el celular.
        </p>
      </div>
    </AdminShell>
  );
}