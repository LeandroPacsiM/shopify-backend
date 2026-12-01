import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { ENLACES, type AjusteActivo } from './SettingsSidebar';
import { letrasTienda } from './StoreSwitcher';

/** Home de ajustes en móvil (estilo Shopify): al entrar a Configuración se
 * muestran primero las opciones (con buscador); cada fila real navega a su
 * página. Solo < lg; en desktop manda el SettingsSidebar. */
export default function AjustesListaMovil({
  activo,
  nombre,
  slug,
  colorPrincipal,
}: {
  activo: AjusteActivo;
  nombre: string | null;
  slug: string | null;
  colorPrincipal: string | null;
}) {
  const [filtro, setFiltro] = useState('');
  const q = filtro.trim().toLowerCase();
  const visibles = q
    ? ENLACES.filter((e) => e.etiqueta.toLowerCase().includes(q))
    : ENLACES;
  const color = /^#[0-9a-fA-F]{6}$/.test((colorPrincipal ?? '').trim())
    ? (colorPrincipal as string)
    : '#303030';

  return (
    <div className="mb-4 lg:hidden">
      <Link
        to="/tienda"
        aria-label="Volver al inicio"
        title="Volver al inicio"
        className="mb-3 grid h-10 w-10 place-items-center rounded-full bg-white text-zinc-900 shadow-sm ring-1 ring-zinc-200"
      >
        <ChevronLeft className="h-5 w-5" aria-hidden="true" />
      </Link>

      <label className="mb-3 flex h-12 w-full items-center gap-2 rounded-full bg-white px-4 shadow-sm ring-1 ring-zinc-200 focus-within:ring-2 focus-within:ring-zinc-400">
        <Search size={17} className="shrink-0 text-zinc-500" />
        <input
          value={filtro}
          onChange={(e) => setFiltro(e.target.value)}
          placeholder="Buscar configuración"
          aria-label="Buscar configuración"
          className="min-w-0 flex-1 bg-transparent text-[14px] text-zinc-900 outline-none placeholder:text-zinc-500"
        />
      </label>

      <div className="mb-3 flex items-center gap-3">
        <span
          aria-hidden
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-sm font-bold text-white"
          style={{ background: color }}
        >
          {letrasTienda(nombre ?? '')}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[17px] font-bold text-zinc-900">
            {nombre || 'Sin tienda'}
          </span>
          {slug && (
            <span className="block truncate text-[13px] text-zinc-500">
              {slug}.mitienda.com
            </span>
          )}
        </span>
      </div>

      <nav
        aria-label="Opciones de configuración"
        className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-zinc-200"
      >
        {visibles.map((e) =>
          e.to ? (
            <Link
              key={e.id}
              to={e.to}
              aria-current={e.id === activo ? 'page' : undefined}
              className={`flex items-center gap-3 border-b border-zinc-100 px-4 py-3.5 no-underline last:border-b-0 hover:no-underline ${
                e.id === activo ? 'bg-zinc-50' : 'bg-white'
              }`}
            >
              <e.Icon size={20} className="shrink-0 text-zinc-500" aria-hidden="true" />
              <span
                className={`min-w-0 flex-1 truncate text-[14px] ${
                  e.id === activo ? 'font-bold text-zinc-900' : 'font-medium text-zinc-800'
                }`}
              >
                {e.etiqueta}
              </span>
              <ChevronRight size={18} className="shrink-0 text-zinc-400" aria-hidden="true" />
            </Link>
          ) : (
            <span
              key={e.id}
              aria-disabled="true"
              title={`${e.etiqueta} (disponible próximamente)`}
              className="flex cursor-not-allowed items-center gap-3 border-b border-zinc-100 bg-white px-4 py-3.5 last:border-b-0"
            >
              <e.Icon size={20} className="shrink-0 text-zinc-400" aria-hidden="true" />
              <span className="min-w-0 flex-1 truncate text-[14px] font-medium text-zinc-500">
                {e.etiqueta}
              </span>
              <span className="shrink-0 rounded-full bg-zinc-100 px-2 py-0.5 text-[10px] font-semibold text-zinc-500">
                Próximamente
              </span>
            </span>
          ),
        )}
        {visibles.length === 0 && (
          <p className="m-0 px-4 py-3.5 text-[13px] text-zinc-500">Sin coincidencias.</p>
        )}
      </nav>
    </div>
  );
}
