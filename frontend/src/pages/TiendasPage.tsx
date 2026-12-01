import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Link2, Plus, Search, Store as StoreIcon } from 'lucide-react';
import { misTiendas } from '../features/auth/api';
import type { MiTienda } from '../features/auth/api';
import { etiquetaRolTienda, fijarSlugActivo, slugActivo } from '../features/equipo/api';
import { useAuth } from '../features/auth/AuthContext';
import AdminShell from '../shared/components/AdminShell';
import { letrasTienda } from '../shared/components/StoreSwitcher';

type Filtro = 'todas' | 'activas' | 'suspendidas';

/** Mis tiendas: membresías del comerciante (funciona en trial). */
export default function TiendasPage() {
  const { accessToken, restaurando } = useAuth();
  const nav = useNavigate();
  const [tiendas, setTiendas] = useState<MiTienda[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busqueda, setBusqueda] = useState('');
  const [filtro, setFiltro] = useState<Filtro>('todas');

  useEffect(() => {
    if (!accessToken) return;
    misTiendas(accessToken)
      .then(setTiendas)
      .catch((err: unknown) => setError(err instanceof Error ? err.message : 'No se pudo cargar'));
  }, [accessToken]);

  if (restaurando) return <p className="muted">Restaurando sesión…</p>;
  if (!accessToken) return <Navigate to="/login" replace />;

  function trabajarAqui(slug: string) {
    fijarSlugActivo(slug);
    nav('/tienda', { replace: true });
  }

  return (
    <AdminShell>
      <div className="page-head" style={{ flexWrap: 'wrap' }}>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="m-0">Mis tiendas</h2>
            {tiendas && (
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-[#0d5926]/20 bg-[#f0f7f2] px-2.5 py-0.5 text-xs font-semibold text-[#0d5926]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#0d5926]" />
                {tiendas.length} {tiendas.length === 1 ? 'tienda' : 'tiendas'}
              </span>
            )}
          </div>
          <p className="muted small" style={{ margin: '4px 0 0' }}>
            Elige con cuál trabajar
            {slugActivo() ? (
              <>
                {' '}· Activa: <b>{slugActivo()}</b>
              </>
            ) : null}
          </p>
        </div>
        <Link
          to="/tiendas/nueva"
          className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-[#0d5926] px-3.5 py-2 text-xs font-semibold text-white no-underline shadow-sm transition hover:bg-[#0a461e] sm:w-auto"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          Nueva tienda
        </Link>
      </div>

      {error && <p className="banner banner-error">{error}</p>}
      {!tiendas && !error && <p className="muted">Cargando…</p>}

      {tiendas && tiendas.length === 0 && (
        <div className="card">
          <p className="m-0 text-center text-xs text-[#6d7175]">
            Aún no tienes tiendas. <Link to="/tiendas/nueva">Crea la primera</Link>.
          </p>
        </div>
      )}

      {tiendas && tiendas.length > 0 && (
        <Contenido
          tiendas={tiendas}
          busqueda={busqueda}
          setBusqueda={setBusqueda}
          filtro={filtro}
          setFiltro={setFiltro}
          trabajarAqui={trabajarAqui}
        />
      )}
    </AdminShell>
  );
}

function Contenido({
  tiendas,
  busqueda,
  setBusqueda,
  filtro,
  setFiltro,
  trabajarAqui,
}: {
  tiendas: MiTienda[];
  busqueda: string;
  setBusqueda: (v: string) => void;
  filtro: Filtro;
  setFiltro: (f: Filtro) => void;
  trabajarAqui: (slug: string) => void;
}) {
  const q = busqueda.trim().toLowerCase();
  const filtradas = tiendas.filter((t) => {
    if (filtro === 'activas' && !t.activa) return false;
    if (filtro === 'suspendidas' && t.activa) return false;
    if (q && !`${t.nombre} ${t.slug}`.toLowerCase().includes(q)) return false;
    return true;
  });

  const conteos: Record<Filtro, number> = useMemo(
    () => ({
      todas: tiendas.length,
      activas: tiendas.filter((t) => t.activa).length,
      suspendidas: tiendas.filter((t) => !t.activa).length,
    }),
    [tiendas],
  );

  const chips: Array<{ id: Filtro; etiqueta: string }> = [
    { id: 'todas', etiqueta: 'Todas' },
    { id: 'activas', etiqueta: 'Activas' },
    { id: 'suspendidas', etiqueta: 'Suspendidas' },
  ];

  return (
    <div className="overflow-hidden rounded-xl border border-[#e1e3e5] bg-white shadow-sm">
      <div className="flex flex-col gap-2 border-b border-[#e1e3e5] bg-white p-3 md:flex-row md:items-center md:gap-3">
        <div className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-[#e1e3e5] bg-[#f6f6f7] px-3">
          <Search className="h-3.5 w-3.5 shrink-0 text-[#6d7175]" aria-hidden="true" />
          <input
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar por nombre o slug…"
            aria-label="Buscar tiendas"
            className="min-w-0 flex-1 bg-transparent py-2 text-[13px] text-[#202223] outline-none placeholder:text-[#9aa0a6]"
          />
        </div>
        <div className="flex w-full items-center gap-1.5 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:w-auto md:pb-0">
          {chips.map((ch) => {
            const activo = filtro === ch.id;
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => setFiltro(ch.id)}
                className={`min-h-[38px] shrink-0 whitespace-nowrap rounded-lg border px-3 py-1 text-xs font-semibold transition-colors ${
                  activo
                    ? 'border-[#0d5926]/30 bg-[#f0f7f2] text-[#0d5926] shadow-xs'
                    : 'border-[#e1e3e5] bg-white text-[#6d7175] hover:bg-[#f6f6f7] hover:text-[#202223]'
                }`}
              >
                {ch.etiqueta} ({conteos[ch.id] ?? 0})
              </button>
            );
          })}
        </div>
      </div>

      {filtradas.length === 0 ? (
        <p className="m-0 p-6 text-center text-xs text-[#6d7175]">
          Sin resultados para esta búsqueda o filtro.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-3 bg-[#f6f6f7] p-3 sm:grid-cols-2">
          {filtradas.map((t) => {
            const esActiva = slugActivo() === t.slug;
            return (
              <div
                key={t.id}
                className={`rounded-xl border bg-white p-4 shadow-sm transition-colors ${
                  esActiva ? 'border-[#0d5926]' : 'border-[#e1e3e5]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span
                    aria-hidden="true"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-sm font-bold text-white"
                    style={{ background: t.colorPrincipal ?? '#303030' }}
                  >
                    {letrasTienda(t.nombre)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="m-0 flex flex-wrap items-center gap-1.5 truncate text-[14px] font-bold text-[#202223]">
                      {t.nombre}
                      {esActiva && (
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#f0f7f2] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#0d5926]">
                          <Link2 className="h-3 w-3" aria-hidden="true" />
                          En uso
                        </span>
                      )}
                    </p>
                    <p className="m-0 truncate text-[11px] text-[#6d7175]">
                      {t.slug}.mitienda.com
                    </p>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#e1e3e5] bg-[#f6f6f7] px-2.5 py-0.5 text-[11px] font-semibold text-[#202223]">
                    <StoreIcon className="h-3 w-3" aria-hidden="true" />
                    {etiquetaRolTienda(t.rolTienda)}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                      t.activa
                        ? 'border-[#0d5926]/20 bg-[#f0f7f2] text-[#0d5926]'
                        : 'border-[#e1e3e5] bg-[#f6f6f7] text-[#6d7175]'
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${t.activa ? 'bg-[#0d5926]' : 'bg-[#9aa0a6]'}`}
                    />
                    {t.activa ? 'Activa' : 'Suspendida'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => trabajarAqui(t.slug)}
                  className={`mt-3 w-full cursor-pointer rounded-lg px-4 py-2.5 text-xs font-bold transition-colors ${
                    esActiva
                      ? 'border border-[#0d5926]/30 bg-white text-[#0d5926] hover:bg-[#f0f7f2]'
                      : 'bg-[#202223] text-white hover:bg-black'
                  }`}
                >
                  {esActiva ? 'Seguir trabajando aquí' : 'Trabajar aquí'}
                </button>
              </div>
            );
          })}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#e1e3e5] bg-[#f6f6f7] p-3 text-xs text-[#6d7175]">
        <span>
          Mostrando {filtradas.length} de {tiendas.length}{' '}
          {tiendas.length === 1 ? 'tienda' : 'tiendas'}
        </span>
      </div>
    </div>
  );
}
