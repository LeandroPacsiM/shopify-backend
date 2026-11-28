import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CreditCard, Heart, LogOut, MapPin, ShoppingBag, User } from 'lucide-react';
import type { SesionCliente } from '../../features/cliente/api';
import { perfilCliente } from '../../features/cliente/api';
import type { PerfilCliente } from '../../features/cliente/api';
import { acentoDe } from '../../vitrina/gummi/tipos';
import type { VitrinaTienda } from '../../vitrina/gummi/tipos';

export type ItemAreaCliente = 'pedidos' | 'cuenta';

/**
 * Sidebar del área de cliente (diseño aprobado, generado con Stitch):
 * perfil + menú fijo que NO cambia entre páginas — `/pedidos` y `/cuenta`
 * montan este mismo panel y solo varía el ítem activo.
 */
export function SidebarAreaCliente({
  sesion,
  tienda,
  activo,
  totalPedidos,
  alSalir,
}: {
  sesion: SesionCliente;
  tienda: VitrinaTienda | null;
  activo: ItemAreaCliente;
  totalPedidos: number;
  alSalir: () => void;
}) {
  const acento = acentoDe(tienda);
  const [perfil, setPerfil] = useState<PerfilCliente | null>(null);

  useEffect(() => {
    let viva = true;
    perfilCliente(sesion)
      .then((p) => viva && setPerfil(p))
      .catch(() => {});
    return () => {
      viva = false;
    };
  }, [sesion]);

  const nombrePerfil = [perfil?.nombre, perfil?.apellido].filter(Boolean).join(' ').trim();
  const inicial = (nombrePerfil || sesion.email || 'C').charAt(0).toUpperCase();

  const itemInactivo =
    'group flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-xs font-medium text-[#7A726E] transition-colors hover:bg-[#FAF8F5] hover:text-[#2D2826]';
  const itemActivo = 'flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-xs font-semibold';
  const iconoInactivo = 'h-4 w-4 text-[#7A726E] transition-colors group-hover:text-[#2D2826]';
  const estiloActivo = { background: `${acento}1A`, borderLeft: `4px solid ${acento}`, color: acento };

  return (
    <aside className="space-y-6 lg:sticky lg:top-28 lg:col-span-4 xl:col-span-3">
      <div className="rounded-2xl border border-[#EFEBE7] bg-white p-5 shadow-sm">
        <div className="flex items-center gap-3.5 border-b border-[#EFEBE7] pb-5">
          <div
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full font-['Playfair_Display',serif] text-lg font-medium text-white shadow-sm"
            style={{ background: acento }}
          >
            {inicial}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="m-0 truncate text-sm font-semibold text-[#2D2826]">
                {nombrePerfil || 'Cliente'}
              </h2>
              <span
                className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium"
                style={{ background: `${acento}1A`, color: acento }}
              >
                Cliente
              </span>
            </div>
            <p className="m-0 mt-0.5 truncate text-xs text-[#7A726E]">{sesion.email}</p>
          </div>
        </div>

        <nav className="space-y-1 pt-4" aria-label="Menú de cuenta de cliente">
          <Link
            to={`/t/${sesion.slug}/cuenta`}
            className={activo === 'cuenta' ? itemActivo : itemInactivo}
            style={activo === 'cuenta' ? estiloActivo : undefined}
            aria-current={activo === 'cuenta' ? 'page' : undefined}
          >
            <User
              className={activo === 'cuenta' ? 'h-4 w-4' : iconoInactivo}
              aria-hidden="true"
            />
            <span>Mi Cuenta / Perfil</span>
          </Link>

          <Link
            to={`/t/${sesion.slug}/pedidos`}
            className={
              activo === 'pedidos'
                ? `${itemActivo} justify-between`
                : `${itemInactivo} justify-between`
            }
            style={activo === 'pedidos' ? estiloActivo : undefined}
            aria-current={activo === 'pedidos' ? 'page' : undefined}
          >
            <span className="flex items-center gap-3">
              <ShoppingBag
                className={activo === 'pedidos' ? 'h-4 w-4' : iconoInactivo}
                aria-hidden="true"
              />
              <span>Mis Pedidos</span>
            </span>
            <span
              className="flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold text-white"
              style={{ background: acento }}
            >
              {totalPedidos}
            </span>
          </Link>

          <Link to={`/t/${sesion.slug}/cuenta#direcciones`} className={itemInactivo}>
            <MapPin className={iconoInactivo} aria-hidden="true" />
            <span>Direcciones de envío</span>
          </Link>

          {/* TODO(mock): métodos de pago — el storefront cobra con pago
           * simulado (modo prueba); sin tarjeta real que gestionar. */}
          <span
            className="flex cursor-not-allowed items-center gap-3 rounded-xl px-3.5 py-2.5 text-xs font-medium text-[#7A726E]/60"
            title="Próximamente (pago simulado en modo prueba)"
          >
            <CreditCard className="h-4 w-4" aria-hidden="true" />
            <span>Métodos de pago</span>
          </span>

          <Link to={`/t/${sesion.slug}/guardados`} className={itemInactivo}>
            <Heart className={iconoInactivo} aria-hidden="true" />
            <span>Lista de deseos</span>
          </Link>
        </nav>

        <div className="mt-4 border-t border-[#EFEBE7] pt-4">
          <button
            type="button"
            onClick={alSalir}
            className="group flex w-full cursor-pointer items-center gap-3 rounded-xl border-none bg-transparent px-3.5 py-2.5 text-xs font-medium text-[#7A726E] transition-colors hover:text-[#AE3115]"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span>Cerrar sesión</span>
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-[#EFEBE7] bg-white p-5 shadow-sm">
        <h3 className="m-0 text-xs font-semibold uppercase tracking-wider text-[#2D2826]">
          ¿Necesitas ayuda?
        </h3>
        <p className="m-0 mt-1.5 text-xs leading-relaxed text-[#7A726E]">
          Nuestro equipo está disponible para ayudarte con cualquier consulta sobre tus pedidos.
        </p>
        <Link
          to={`/t/${sesion.slug}/contacto`}
          className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium no-underline hover:underline"
          style={{ color: acento }}
        >
          <span>Escríbenos</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>
    </aside>
  );
}
