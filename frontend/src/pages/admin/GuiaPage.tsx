import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import {
  Boxes,
  CreditCard,
  LayoutTemplate,
  Package,
  Receipt,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../../features/auth/AuthContext';
import { slugActivo } from '../../features/equipo/api';
import { verSuscripcion } from '../../features/facturacion/api';
import AdminShell from '../../shared/components/AdminShell';
import EnrolarTotp from '../../shared/components/EnrolarTotp';

const ACCESOS = [
  { to: '/tienda/productos', titulo: 'Productos', texto: 'Catálogo, variantes, precios y fotos.', Icon: Package },
  { to: '/tienda/inventario', titulo: 'Inventario', texto: 'Stock por sucursal y ajustes.', Icon: Boxes },
  { to: '/tienda/pedidos', titulo: 'Pedidos', texto: 'Ventas cobradas y por preparar.', Icon: Receipt },
  { to: '/tienda/temas', titulo: 'Temas', texto: 'Personaliza tu vitrina y la portada.', Icon: LayoutTemplate },
  { to: '/tienda/plan', titulo: 'Plan', texto: 'Activa tu plan y desbloquea el checkout.', Icon: CreditCard },
  { to: '/tienda/ayuda', titulo: 'Ayuda', texto: 'Pasos para usar el sistema.', Icon: Sparkles },
];

export default function GuiaPage() {
  const { accessToken, roles, email, mfa, restaurando } = useAuth();
  const slug = slugActivo();
  const [pendientePago, setPendientePago] = useState(false);

  useEffect(() => {
    if (!accessToken || !slug) return;
    verSuscripcion(accessToken)
      .then((s) => setPendientePago(s.estado !== 'activa'))
      .catch(() => {});
  }, [accessToken, slug]);

  if (restaurando) return <p className="muted">Restaurando sesión…</p>;
  if (!accessToken) return <Navigate to="/login" replace />;

  return (
    <AdminShell>
      <div className="page-head">
        <div>
          <h2>Inicio</h2>
          <p className="muted small" style={{ margin: '4px 0 0' }}>
            Bienvenido a tu panel · Tienda activa: <b>{slug ?? 'ninguna'}</b>
          </p>
        </div>
        {mfa === 'pendiente' ? (
          <span className="badge badge-trial">Tienda de prueba</span>
        ) : (
          <span className="badge badge-full">Tienda activa</span>
        )}
      </div>

      {mfa === 'pendiente' && email && (
        <div className="card">
          <h3>Te falta un paso para vender</h3>
          <p className="muted small" style={{ margin: '0 0 12px' }}>
            Activa la verificación en dos pasos aquí mismo y tu tienda quedará lista para cobrar.
          </p>
          <EnrolarTotp email={email} />
        </div>
      )}

      {pendientePago && (
        <div className="card">
          <h3>Tu tienda está en prueba</h3>
          <p className="muted small" style={{ margin: '0 0 12px' }}>
            Puedes montar todo, pero el checkout se desbloquea al activar tu plan.
          </p>
          <Link to="/tienda/plan" className="btn btn-primary" style={{ width: 'auto' }}>
            Ver mi plan
          </Link>
        </div>
      )}

      <div className="grid-3">
        <div className="stat">
          <h3>Tu correo</h3>
          <p>{email}</p>
        </div>
        <div className="stat">
          <h3>Tu rol</h3>
          <p>
            {roles.length
              ? roles.join(', ')
              : 'Vive en cada tienda — míralo en Mis tiendas'}
          </p>
        </div>
        <div className="stat">
          <h3>Estado de sesión</h3>
          <p>{mfa === 'pendiente' ? 'Prueba — solo lectura' : 'Completa — acceso total'}</p>
        </div>
      </div>

      <div className="card">
        <h3>Accesos rápidos</h3>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {ACCESOS.map(({ to, titulo, texto, Icon }) => (
            <Link
              key={to}
              to={to}
              className="flex items-start gap-3 rounded-xl border border-[#e8e8ed] bg-white p-4 no-underline transition-colors hover:border-[#0d5926] hover:bg-[#f0f7f2]"
            >
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-[#f6f6f7] text-[#0d5926]">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block text-[13px] font-bold text-[#303030]">{titulo}</span>
                <span className="muted small block mt-0.5">{texto}</span>
              </span>
            </Link>
          ))}
        </div>
      </div>

    </AdminShell>
  );
}