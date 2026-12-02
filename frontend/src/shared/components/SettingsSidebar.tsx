import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronLeft,
  CreditCard,
  Landmark,
  Search,
  Settings,
  ShieldCheck,
  Store as StoreIcon,
  Truck,
  Users,
} from 'lucide-react';
import { letrasTienda } from './StoreSwitcher';

export type AjusteActivo = 'general' | 'plan' | 'usuarios' | 'sucursales' | 'seguridad' | 'pagos';

/** Ítems de ajustes (reusados por la lista móvil). `to` ausente = Próximamente. */
export const ENLACES: {
  id: string;
  etiqueta: string;
  Icon: typeof Settings;
  to?: string;
}[] = [
  { id: 'general', etiqueta: 'General', Icon: Settings, to: '/tienda/configuracion' },
  { id: 'seguridad', etiqueta: 'Verificación en 2 pasos', Icon: ShieldCheck, to: '/tienda/configuracion/seguridad' },
  { id: 'plan', etiqueta: 'Plan', Icon: Landmark, to: '/tienda/plan' },
  { id: 'usuarios', etiqueta: 'Usuarios', Icon: Users, to: '/tienda/equipo' },
  { id: 'pagos', etiqueta: 'Pagos', Icon: CreditCard, to: '/tienda/pagos' },
  { id: 'envios', etiqueta: 'Envío y entrega', Icon: Truck },
  { id: 'sucursales', etiqueta: 'Sucursales', Icon: StoreIcon, to: '/tienda/configuracion/sucursales' },
];

/** Sidebar secundario de ajustes (solo Configuración): identidad de la tienda
 * real + 6 ítems; Pagos y Envío y entrega van deshabilitados con tooltip. */
export default function SettingsSidebar({
  nombre,
  slug,
  colorPrincipal,
  activo = 'general',
}: {
  nombre: string | null;
  slug: string | null;
  colorPrincipal: string | null;
  activo?: AjusteActivo;
}) {
  const [filtro, setFiltro] = useState('');
  const color = /^#[0-9a-fA-F]{6}$/.test((colorPrincipal ?? '').trim())
    ? (colorPrincipal as string)
    : '#303030';
  const visibles = ENLACES.filter((e) =>
    e.etiqueta.toLowerCase().includes(filtro.trim().toLowerCase()),
  );

  return (
    <aside
      aria-label="Ajustes de tienda"
      className="sticky top-0 hidden h-screen w-[248px] shrink-0 flex-col gap-1 overflow-y-auto border-r border-[#262626] bg-[#1a1a1a] px-[10px] py-[15px] lg:flex"
    >
      <Link
        to="/tienda"
        title="Volver al inicio"
        className="mb-1 flex h-7 w-full items-center gap-1 rounded-lg px-[10px] text-[13px] font-medium text-zinc-300 hover:bg-[#282828] hover:text-white hover:no-underline"
      >
        <ChevronLeft size={16} className="shrink-0" />
        <span>Configuración</span>
      </Link>

      <div className="mb-2 flex h-7 w-full items-center gap-2 overflow-hidden rounded-lg bg-[#303030] px-2.5">
        <Search size={14} className="shrink-0 text-zinc-400" />
        <input
          value={filtro}
          onChange={(e) => setFiltro(e.target.value)}
          placeholder="Buscar ajuste"
          aria-label="Buscar ajuste"
          className="min-w-0 flex-1 bg-transparent text-xs text-zinc-200 outline-none placeholder:text-zinc-500"
        />
      </div>

      <div className="mb-2 flex items-center gap-2.5 rounded-lg border border-[#2a2a2a] bg-[#202020]/60 px-2 py-2">
        <span
          aria-hidden
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded text-xs font-bold text-white"
          style={{ background: color }}
        >
          {letrasTienda(nombre ?? '')}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold text-white">
            {nombre || 'Sin tienda'}
          </span>
          {slug && (
            <span className="block truncate text-xs text-zinc-500">{slug}.mitienda.com</span>
          )}
        </span>
      </div>

      <nav aria-label="Secciones de configuración" className="flex flex-col gap-0.5">
        {visibles.map((e) =>
          e.to ? (
            <Link
              key={e.id}
              to={e.to}
              title={e.etiqueta}
              aria-current={e.id === activo ? 'page' : undefined}
              className={`flex h-7 w-full items-center gap-[5px] rounded-lg px-[10px] text-[13px] font-medium hover:bg-[#282828] hover:text-white hover:no-underline ${
                e.id === activo ? 'bg-[#303030] text-white' : 'text-zinc-300'
              }`}
            >
              <e.Icon size={18} className="shrink-0" />
              <span className="leading-[22px]">{e.etiqueta}</span>
            </Link>
          ) : (
            <span
              key={e.id}
              title={`${e.etiqueta} (disponible próximamente)`}
              aria-disabled="true"
              className="flex h-7 w-full cursor-not-allowed items-center gap-[5px] rounded-lg px-[10px] text-[13px] font-medium text-zinc-500"
            >
              <e.Icon size={18} className="shrink-0" />
              <span className="leading-[22px]">{e.etiqueta}</span>
              <span className="ml-auto shrink-0 rounded-full bg-[#2a2a2a] px-1.5 py-px text-[10px] font-semibold text-zinc-400">
                Próximamente
              </span>
            </span>
          ),
        )}
        {visibles.length === 0 && (
          <p className="px-[10px] py-2 text-xs text-zinc-500">Sin coincidencias.</p>
        )}
      </nav>
    </aside>
  );
}
