import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import {
  Boxes,
  CheckCircle2,
  Circle,
  CreditCard,
  LayoutTemplate,
  Package,
  Plus,
  Receipt,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../../features/auth/AuthContext';
import { misTiendas } from '../../features/auth/api';
import { slugActivo } from '../../features/equipo/api';
import { verSuscripcion } from '../../features/facturacion/api';
import { listarProductos } from '../../features/productos/api';
import AdminShell from '../../shared/components/AdminShell';

const ACCESOS = [
  { to: '/tienda/productos', titulo: 'Productos', texto: 'Catálogo, variantes, precios y fotos.', Icon: Package },
  { to: '/tienda/inventario', titulo: 'Inventario', texto: 'Stock por sucursal y ajustes.', Icon: Boxes },
  { to: '/tienda/pedidos', titulo: 'Pedidos', texto: 'Ventas cobradas y por preparar.', Icon: Receipt },
  { to: '/tienda/temas', titulo: 'Temas', texto: 'Personaliza tu vitrina y la portada.', Icon: LayoutTemplate },
  { to: '/tienda/plan', titulo: 'Plan', texto: 'Activa tu plan y desbloquea el checkout.', Icon: CreditCard },
  { to: '/tienda/ayuda', titulo: 'Ayuda', texto: 'Pasos para usar el sistema.', Icon: Sparkles },
];

export default function GuiaPage() {
  const { accessToken, roles, email, restaurando } = useAuth();
  const slug = slugActivo();
  const [pendientePago, setPendientePago] = useState(false);
  const [nombreTienda, setNombreTienda] = useState<string | null>(null);
  const [sinProductos, setSinProductos] = useState(false);

  useEffect(() => {
    if (!accessToken || !slug) return;
    verSuscripcion(accessToken)
      .then((s) => setPendientePago(s.estado !== 'activa'))
      .catch(() => {});
    misTiendas(accessToken)
      .then((lista) => {
        const actual = lista.find((t) => t.slug === slug);
        if (actual) setNombreTienda(actual.nombre);
      })
      .catch(() => {});
    listarProductos(accessToken, 'activo')
      .then((ps) => setSinProductos(ps.length === 0))
      .catch(() => {});
  }, [accessToken, slug]);

  if (restaurando) return <p className="muted">Restaurando sesión…</p>;
  if (!accessToken) return <Navigate to="/login" replace />;

  return (
    <AdminShell>
      {/* Bienvenida (adaptada del diseño Stitch, con datos reales):
          tarjeta oscura, nombre de la tienda y CTA según lo pendiente. */}
      <div className="mb-4 rounded-2xl bg-[#1a1a1a] p-5 text-white sm:p-6">
        <p className="m-0 text-[12px] font-semibold uppercase tracking-wider text-white/60">
          ¡Te damos la bienvenida!
        </p>
        <h2 className="m-0 mt-1 text-[24px] font-bold leading-[32px] tracking-tight sm:text-[28px] sm:leading-[36px]">
          {nombreTienda ?? slug ?? 'Mi tienda'}
        </h2>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          {pendientePago ? (
            <span className="inline-flex items-center rounded-full bg-[#fff5e6] px-2.5 py-1 text-[11px] font-bold text-[#8a5a00]">
              Tienda en prueba
            </span>
          ) : (
            <span className="inline-flex items-center rounded-full bg-[#e6f4ea] px-2.5 py-1 text-[11px] font-bold text-[#0a5c2f]">
              Tienda activa
            </span>
          )}
        </div>
        <div className="mt-4 flex flex-wrap gap-2.5">
          {pendientePago ? (
            <Link
              to="/tienda/plan"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#008060] px-5 text-[14px] font-semibold text-white no-underline transition-colors hover:bg-[#006e52]"
            >
              <CreditCard className="h-4 w-4" aria-hidden="true" />
              Ver mi plan
            </Link>
          ) : (
            sinProductos && (
              <Link
                to="/tienda/productos/nuevo"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#008060] px-5 text-[14px] font-semibold text-white no-underline transition-colors hover:bg-[#006e52]"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Agregar producto
              </Link>
            )
          )}
          <Link
            to="/tienda/productos"
            className="inline-flex h-11 items-center justify-center rounded-full border border-white/25 px-5 text-[14px] font-semibold text-white no-underline transition-colors hover:bg-white/10"
          >
            Ver catálogo
          </Link>
        </div>
      </div>

      {/* Checklist de configuración (datos reales, sin inventos). */}
      <div className="card">
        <h3>Configuremos tu tienda</h3>
        <ul className="m-0 mt-3 list-none space-y-2 p-0">
          <li className="flex items-center gap-3 rounded-xl border border-[#e8e8ed] bg-white px-4 py-3">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-[#008060]" aria-hidden="true" />
            <div className="min-w-0">
              <p className="m-0 text-[14px] font-bold text-[#202223]">Crea tu cuenta</p>
              <p className="muted small m-0">Ya entraste con {email}</p>
            </div>
          </li>
          <li>
            <Link
              to="/tienda/plan"
              className="flex items-center gap-3 rounded-xl border border-[#e8e8ed] bg-white px-4 py-3 no-underline transition-colors hover:border-[#0d5926] hover:bg-[#f0f7f2]"
            >
              {pendientePago ? (
                <Circle className="h-5 w-5 shrink-0 text-[#9d9d9d]" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="h-5 w-5 shrink-0 text-[#008060]" aria-hidden="true" />
              )}
              <div className="min-w-0">
                <p className="m-0 text-[14px] font-bold text-[#202223]">Activa tu plan</p>
                <p className="muted small m-0">
                  {pendientePago
                    ? 'Pendiente: el checkout se desbloquea al activar'
                    : 'Activo: tu checkout cobra sin trabas'}
                </p>
              </div>
            </Link>
          </li>
          <li>
            <Link
              to={sinProductos ? '/tienda/productos/nuevo' : '/tienda/productos'}
              className="flex items-center gap-3 rounded-xl border border-[#e8e8ed] bg-white px-4 py-3 no-underline transition-colors hover:border-[#0d5926] hover:bg-[#f0f7f2]"
            >
              {sinProductos ? (
                <Circle className="h-5 w-5 shrink-0 text-[#9d9d9d]" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="h-5 w-5 shrink-0 text-[#008060]" aria-hidden="true" />
              )}
              <div className="min-w-0">
                <p className="m-0 text-[14px] font-bold text-[#202223]">Agrega algo para vender</p>
                <p className="muted small m-0">
                  {sinProductos ? 'Aún no publicas productos' : 'Ya tienes catálogo publicado'}
                </p>
              </div>
            </Link>
          </li>
        </ul>
      </div>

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
          <p>Completa — acceso total</p>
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