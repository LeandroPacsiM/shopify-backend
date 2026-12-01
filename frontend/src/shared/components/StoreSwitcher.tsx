import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bell, Code, LogOut, Plus, Search, Store as StoreIcon } from 'lucide-react';
import { misTiendas, type MiTienda } from '../../features/auth/api';
import { fijarSlugActivo, slugActivo } from '../../features/equipo/api';

/** Iniciales de hasta 2 palabras en mayúsculas ("Tienda A" → "TA"). */
export function letrasTienda(nombre: string): string {
  const partes = (nombre ?? '').trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return '…';
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
  return (partes[0][0] + partes[1][0]).toUpperCase();
}

/** Color de marca de la tienda con fallback neutro (dato real). */
function colorTienda(t: MiTienda | null): string {
  const c = t?.colorPrincipal?.trim() ?? '';
  return /^#[0-9a-fA-F]{6}$/.test(c) ? c : '#303030';
}

/** Switcher de tienda estilo Shopify actual: botón con avatar de marca +
 * nombre + campana; lista (solo activas) con avatar + nombre, buscador si >5,
 * "Todas las tiendas", "Crear tienda", email y salir. Datos reales por props/API. */
export default function StoreSwitcher({
  accessToken,
  email,
  onSalir,
  apertura = 'abajo',
  conCrear = false,
  compacto = false,
  alCambiar,
}: {
  accessToken: string | null;
  email: string | null;
  onSalir: () => void;
  /** 'abajo' (topbar) o 'arriba' (fondo del sidebar). */
  apertura?: 'abajo' | 'arriba';
  /** Muestra "Crear tienda" → /tiendas/nueva (variante del sidebar). */
  conCrear?: boolean;
  /** Solo avatar con tooltip (sidebar colapsado). */
  compacto?: boolean;
  /** Si se provee, reemplaza la navegación por defecto al cambiar. */
  alCambiar?: (slug: string) => void;
}) {
  const nav = useNavigate();
  const [tiendas, setTiendas] = useState<MiTienda[] | null>(null);
  const [abierto, setAbierto] = useState(false);
  const [busqueda, setBusqueda] = useState('');
  const raiz = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!accessToken) return;
    misTiendas(accessToken)
      .then((lista) => {
        setTiendas(lista);
        // Auto-sanación: el slug guardado puede apuntar a una tienda borrada
        // (reset de BD, cambio de cuenta). Si no está entre las vigentes,
        // se corrige al primer activo y se recarga para que todas las
        // páginas lo lean sano.
        const guardado = slugActivo();
        if (guardado && !lista.some((t) => t.slug === guardado)) {
          const destino = lista.find((t) => t.activa)?.slug;
          if (destino) {
            fijarSlugActivo(destino);
            if (slugActivo() !== guardado) window.location.reload();
            return;
          }
        }
      })
      .catch(() => setTiendas([]));
  }, [accessToken]);

  useEffect(() => {
    if (!abierto) return;
    function alClicFuera(e: MouseEvent) {
      if (raiz.current && !raiz.current.contains(e.target as Node)) setAbierto(false);
    }
    function alEscape(e: KeyboardEvent) {
      if (e.key === 'Escape') setAbierto(false);
    }
    document.addEventListener('mousedown', alClicFuera);
    document.addEventListener('keydown', alEscape);
    return () => {
      document.removeEventListener('mousedown', alClicFuera);
      document.removeEventListener('keydown', alEscape);
    };
  }, [abierto]);

  const activas = (tiendas ?? []).filter((t) => t.activa);
  const slug = slugActivo();
  const actual = activas.find((t) => t.slug === slug) ?? activas[0] ?? null;
  const ordenadas = [...activas].sort((a, b) => {
    if (a.slug === actual?.slug) return -1;
    if (b.slug === actual?.slug) return 1;
    return a.nombre.localeCompare(b.nombre, 'es', { sensitivity: 'base' });
  });
  const q = busqueda.trim().toLowerCase();
  const filtradas = q
    ? ordenadas.filter(
        (t) => t.nombre.toLowerCase().includes(q) || t.slug.toLowerCase().includes(q),
      )
    : ordenadas;

  function onCambiar(nuevo: string) {
    fijarSlugActivo(nuevo);
    setAbierto(false);
    setBusqueda('');
    if (alCambiar) {
      alCambiar(nuevo);
      return;
    }
    nav('/tienda', { replace: true });
  }

  const posDropdown =
    apertura === 'arriba'
      ? compacto
        ? 'bottom-0 left-full ml-3'
        : 'bottom-[44px] left-0'
      : 'right-0 top-[44px]';

  const trigger = compacto ? (
    <button
      type="button"
      aria-haspopup="menu"
      aria-expanded={abierto}
      onClick={() => setAbierto((v) => !v)}
      title={actual ? `Configurando: ${actual.nombre}` : 'Elige tu tienda'}
      className="flex h-9 w-full items-center justify-center overflow-hidden rounded-lg hover:bg-[#2a2a2a]"
    >
      <span
        className="flex h-5 w-5 items-center justify-center overflow-hidden rounded text-[10px] font-bold text-white"
        style={{ backgroundColor: colorTienda(actual) }}
      >
        {actual ? letrasTienda(actual.nombre) : '…'}
      </span>
    </button>
  ) : (
    <button
      type="button"
      aria-haspopup="menu"
      aria-expanded={abierto}
      onClick={() => setAbierto((v) => !v)}
      title={actual ? `Configurando: ${actual.nombre}` : 'Elige tu tienda'}
      className="flex w-full items-center justify-between gap-2 overflow-hidden rounded-lg p-1.5 text-left transition-colors hover:bg-[#2a2a2a]"
    >
      <span className="flex min-w-0 flex-1 items-center gap-2">
        <span
          className="flex h-5 w-5 shrink-0 items-center justify-center overflow-hidden rounded text-[10px] font-bold text-white"
          style={{ backgroundColor: colorTienda(actual) }}
        >
          {actual ? letrasTienda(actual.nombre) : '…'}
        </span>
        <span className="truncate text-xs font-semibold text-zinc-200">
          {actual ? actual.nombre : 'Mi tienda'}
        </span>
      </span>
      <Bell size={14} className="shrink-0 text-zinc-400" />
    </button>
  );

  return (
    <div ref={raiz} className="relative w-full">
      {trigger}
      {abierto && (
        <div
          role="menu"
          className={`absolute z-20 flex w-[270px] max-w-[80vw] flex-col items-start overflow-hidden rounded-xl border border-zinc-200 bg-white text-[13px] text-zinc-800 shadow-[0_10px_30px_-4px_rgba(0,0,0,0.18),0_4px_12px_-2px_rgba(0,0,0,0.08)] ${posDropdown}`}
        >
          <div className="flex w-full flex-col items-start justify-center overflow-hidden p-1.5">
            {activas.length > 5 && (
              <div className="relative flex w-full items-center px-1.5 pb-1.5">
                <Search
                  size={14}
                  className="pointer-events-none absolute left-4 text-[#565d6d]"
                />
                <input
                  autoFocus
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                  placeholder="Buscar tienda…"
                  className="w-full rounded-[10px] border border-transparent bg-[#f5f5f7] py-1.5 pl-8 pr-3 text-xs text-[#303030] outline-none placeholder:text-[#565d6d] focus:border-[#d0d0d6] focus:bg-white"
                />
              </div>
            )}
            <div className="max-h-[280px] w-full overflow-y-auto">
              {filtradas.length === 0 && (
                <p className="py-4 text-center text-xs text-[#565d6d]">
                  No se encontraron tiendas
                </p>
              )}
              {filtradas.map((t) => {
                const esActiva = t.slug === actual?.slug;
                return (
                  <button
                    key={t.id}
                    type="button"
                    role="menuitem"
                    onClick={() => onCambiar(t.slug)}
                    title={`Configurar ${t.nombre} (${t.slug})`}
                    className={`flex w-full cursor-pointer items-center justify-between gap-2.5 overflow-hidden px-3 py-2 text-left transition-colors ${
                      esActiva ? 'bg-zinc-100/80' : 'hover:bg-zinc-100'
                    }`}
                  >
                    <span className="flex min-w-0 flex-1 items-center gap-2.5">
                      <span
                        className="flex h-5 w-5 shrink-0 items-center justify-center overflow-hidden rounded text-[9px] font-bold text-white"
                        style={{ backgroundColor: colorTienda(t) }}
                      >
                        {letrasTienda(t.nombre)}
                      </span>
                      <span className="truncate text-xs text-zinc-700">{t.nombre}</span>
                    </span>
                    {esActiva && <Code size={14} className="shrink-0 text-zinc-500" />}
                  </button>
                );
              })}
            </div>
            <Link
              to="/tiendas"
              onClick={() => setAbierto(false)}
              className="flex w-full items-center gap-2.5 px-3 py-2 text-xs text-zinc-700 transition-colors hover:bg-zinc-100"
            >
              <StoreIcon size={16} className="shrink-0 text-zinc-500" />
              Todas las tiendas
            </Link>
            {conCrear && (
              <Link
                to="/tiendas/nueva"
                onClick={() => setAbierto(false)}
                className="flex w-full items-center gap-2.5 px-3 py-2 text-xs text-zinc-700 transition-colors hover:bg-zinc-100"
              >
                <Plus size={16} className="shrink-0 text-zinc-500" />
                Crear tienda
              </Link>
            )}
          </div>
          <div className="h-px w-full bg-zinc-200" />
          <div className="flex w-full flex-col items-start justify-center overflow-hidden p-1.5">
            <div className="flex w-full items-center gap-2.5 px-3 py-2">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#303030] text-[10px] font-semibold text-white">
                {letrasTienda(email ?? '')}
              </span>
              <span
                className="min-w-0 flex-1 truncate text-xs text-zinc-500"
                title={email ?? ''}
              >
                {email ?? 'Mi cuenta'}
              </span>
            </div>
            <button
              type="button"
              role="menuitem"
              onClick={onSalir}
              className="flex w-full cursor-pointer items-center gap-2.5 px-3 py-2 text-xs text-zinc-700 transition-colors hover:bg-zinc-100"
            >
              <LogOut size={16} className="shrink-0 text-zinc-500" />
              Cerrar sesión
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
