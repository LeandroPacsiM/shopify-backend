import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, ShoppingBag, UserRound } from 'lucide-react';
import type { VitrinaTienda } from '../gummi/tipos';

/** Acento de la tienda con fallback azul Índice. */
export function acentoIndice(tienda: VitrinaTienda | null | undefined): string {
  return tienda?.colorPrincipal ?? '#1b4cff';
}

/** Cabecera flotante estilo píldora: marca + anclas + búsqueda + cuenta + bolsa. */
export function IndiceSiteHeader({
  tienda,
  unidadesCarrito,
  clienteEmail,
}: {
  tienda?: VitrinaTienda | null;
  unidadesCarrito: number;
  clienteEmail?: string | null;
}) {
  const [busquedaAbierta, setBusquedaAbierta] = useState(false);
  const slug = tienda?.slug ?? '';
  const acento = acentoIndice(tienda);

  function alternarBusqueda() {
    const next = !busquedaAbierta;
    setBusquedaAbierta(next);
    if (next) window.setTimeout(() => document.getElementById('indice-nav-search')?.focus(), 120);
  }

  return (
    <header className="fixed left-0 right-0 top-4 z-40 flex justify-center px-4">
      <nav
        className={`flex min-h-[50px] max-w-full items-center gap-1 rounded-full border border-[#e7e4da] bg-white/[.9] p-1.5 shadow-[0_8px_24px_rgba(17,17,16,.08)] backdrop-blur-md transition-[width] ${
          busquedaAbierta ? 'w-[min(560px,92vw)]' : ''
        }`}
      >
        {!busquedaAbierta && (
          <>
            <Link
              to={`/t/${slug}`}
              className="flex items-center gap-2 px-2.5 py-1.5 font-sans text-lg font-black tracking-tight text-[#111110] no-underline"
            >
              {tienda?.logoUrl ? (
                <img src={tienda.logoUrl} alt={tienda?.nombre ?? 'Índice'} className="h-6 w-6 rounded-full object-cover" />
              ) : (
                <span className="relative h-[22px] w-[22px] rounded-full" style={{ background: acento }}>
                  <span className="absolute inset-[6px] rounded-full bg-[#ffd23f]" />
                </span>
              )}
              <span>{tienda?.nombre ?? 'Índice'}</span>
            </Link>
            <div className="hidden items-center gap-1 min-[760px]:flex" aria-label="Navegación principal">
              <Link
                to={`/t/${slug}/tienda`}
                className="rounded-full px-3 py-2 text-xs font-semibold text-[#6e6c62] no-underline hover:bg-[#f7f6f1] hover:text-[#111110]"
              >
                Tienda
              </Link>
              <Link
                to={`/t/${slug}/nosotros`}
                className="rounded-full px-3 py-2 text-xs font-semibold text-[#6e6c62] no-underline hover:bg-[#f7f6f1] hover:text-[#111110]"
              >
                Nosotros
              </Link>
              <Link
                to={`/t/${slug}/contacto`}
                className="rounded-full px-3 py-2 text-xs font-semibold text-[#6e6c62] no-underline hover:bg-[#f7f6f1] hover:text-[#111110]"
              >
                Contacto
              </Link>
            </div>
          </>
        )}
        {busquedaAbierta && (
          <input
            id="indice-nav-search"
            autoFocus
            className="min-w-0 flex-1 bg-transparent px-3 py-2 text-sm text-[#111110] outline-none"
            placeholder="Buscar en el catálogo..."
            onChange={(e) =>
              window.dispatchEvent(new CustomEvent('indice-search', { detail: e.target.value }))
            }
            onKeyDown={(e) => {
              if (e.key === 'Escape') setBusquedaAbierta(false);
            }}
          />
        )}
        <button
          type="button"
          onClick={alternarBusqueda}
          className="grid h-[38px] w-[38px] shrink-0 place-items-center rounded-full text-[#111110] hover:bg-[#f7f6f1]"
          aria-label={busquedaAbierta ? 'Cerrar búsqueda' : 'Buscar'}
        >
          <Search className="h-4 w-4" />
        </button>
        <Link
          to={`/t/${slug}/cuenta`}
          className="grid h-[38px] w-[38px] shrink-0 place-items-center rounded-full text-[#111110] no-underline hover:bg-[#f7f6f1]"
          aria-label={clienteEmail ?? 'Mi cuenta'}
          title={clienteEmail ?? 'Mi cuenta'}
        >
          <UserRound className="h-4 w-4" />
        </Link>
        <Link
          to={`/t/${slug}/carrito`}
          className="relative grid h-[38px] w-[38px] shrink-0 place-items-center rounded-full text-[#111110] no-underline hover:bg-[#f7f6f1]"
          aria-label={`Abrir bolsa${unidadesCarrito ? ` (${unidadesCarrito})` : ''}`}
        >
          <ShoppingBag className="h-4 w-4" />
          {unidadesCarrito > 0 && (
            <span
              className="absolute -right-1 -top-1 grid h-4 min-w-4 place-items-center rounded-full px-1 text-[10px] font-bold text-white"
              style={{ background: acento }}
            >
              {unidadesCarrito}
            </span>
          )}
        </Link>
      </nav>
    </header>
  );
}

/** Pie oscuro con la marca y enlace a la cuenta. */
export function IndiceFooter({ tienda }: { tienda?: VitrinaTienda | null }) {
  const slug = tienda?.slug ?? '';
  if (tienda?.tema?.pieVisible === false) return null;
  return (
    <footer className="border-t border-[#e7e4da] bg-[#111110] px-5 py-10 text-[13px] text-white/70">
      <div className="mx-auto flex max-w-[1080px] flex-wrap items-center justify-between gap-4 max-[640px]:flex-col max-[640px]:items-start">
        <span>
          <strong className="text-white">{tienda?.nombre ?? 'Índice'}</strong>
          <br />
          Catálogo contado como revista.
        </span>
        {tienda && (
          <nav className="flex flex-wrap gap-3">
            <Link
              to={`/t/${slug}/cuenta`}
              className="text-white/70 no-underline hover:text-white hover:underline"
            >
              Mi cuenta
            </Link>
            <Link
              to={`/t/${slug}/carrito`}
              className="text-white/70 no-underline hover:text-white hover:underline"
            >
              Mi bolsa
            </Link>
          </nav>
        )}
      </div>
    </footer>
  );
}
