import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, LayoutGrid, Menu, Package, Search, ShoppingBag, Sparkles, User, X } from 'lucide-react';
import type { VitrinaTienda } from './tipos';
import { acentoDe } from './tipos';

/* ---------- Header + announcement (Gummi, sin cuentas: vitrina pública) ---------- */

export function GummiSiteHeader({
  tienda,
  unidadesCarrito,
  favoritos,
  alBuscar,
  clienteEmail,
}: {
  tienda?: VitrinaTienda | null;
  unidadesCarrito: number;
  favoritos: number;
  alBuscar?: (texto: string) => void;
  clienteEmail?: string | null;
}) {
  const [menuAbierto, setMenuAbierto] = useState(false);
  const [buscando, setBuscando] = useState(false);
  const [texto, setTexto] = useState('');
  const nombre = tienda?.nombre ?? 'Mi tienda';
  const acento = acentoDe(tienda ?? null);
  const anuncio = tienda?.tema.anuncio;
  const base = tienda ? `/t/${tienda.slug}` : '/';

  function enviarBusqueda(e: React.FormEvent) {
    e.preventDefault();
    alBuscar?.(texto);
    setBuscando(false);
  }

  return (
    <>
      {anuncio?.visible && (
        <div className="bg-white px-4 py-1.5 text-[11px] text-[#9d9d9d]">
          <div className="mx-auto flex max-w-[1260px] items-center justify-between gap-4">
            <span className="truncate">{anuncio.texto}</span>
            <span className="flex shrink-0 items-center gap-3">
              <span className="font-semibold" style={{ color: acento }}>
                {nombre}
              </span>
              <span>PEN ▾</span>
            </span>
          </div>
        </div>
      )}

      <header className="sticky top-0 z-10 border-b border-[#f0e6e2] bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1260px] items-center gap-6 px-5 py-4">
          <button
            type="button"
            className="cursor-pointer border-none bg-transparent p-1 text-[#454545] min-[861px]:hidden"
            onClick={() => setMenuAbierto(!menuAbierto)}
            aria-label={menuAbierto ? 'Cerrar menú' : 'Abrir menú'}
          >
            {menuAbierto ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
          <Link
            to={base}
            className="flex items-center gap-2 text-xl font-extrabold tracking-[0.18em] text-[#454545] no-underline"
          >
            {tienda?.logoUrl ? (
              <img src={tienda.logoUrl} alt={nombre} className="h-8 w-8 rounded-full object-cover" />
            ) : (
              <span
                className="flex h-8 w-8 items-center justify-center rounded-full text-sm font-black text-white"
                style={{ background: acento }}
              >
                {nombre.slice(0, 1).toUpperCase()}
              </span>
            )}
            {nombre.toUpperCase().slice(0, 12)}
          </Link>
          <nav className="flex flex-1 items-center justify-center gap-7 text-[13px] font-semibold tracking-[0.08em] max-[860px]:hidden">
            <Link to={base} className="no-underline" style={{ color: acento }}>
              INICIO
            </Link>
            <Link to={`${base}/tienda`} className="text-[#454545] no-underline hover:opacity-80">
              TIENDA
            </Link>
            <Link to={`${base}/nosotros`} className="text-[#454545] no-underline hover:opacity-80">
              NOSOTROS
            </Link>
            <Link to={`${base}/contacto`} className="text-[#454545] no-underline hover:opacity-80">
              CONTACTO
            </Link>
          </nav>
          <div className="ml-auto flex items-center gap-1 min-[861px]:ml-0">
            <button
              type="button"
              className="cursor-pointer border-none bg-transparent p-2 text-[#454545] hover:opacity-70"
              onClick={() => setBuscando((v) => !v)}
              aria-label="Buscar productos"
            >
              <Search className="h-[18px] w-[18px]" />
            </button>
            <Link
              to={tienda ? `/t/${tienda.slug}/guardados` : '/'}
              className="relative hidden p-2 text-[#454545] hover:opacity-70 min-[861px]:block"
              aria-label={favoritos > 0 ? `Guardados (${favoritos})` : 'Guardados'}
              title="Guardados"
            >
              <Heart className="h-[18px] w-[18px]" aria-hidden="true" />
              {favoritos > 0 && (
                <span
                  className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold text-white"
                  style={{ background: acento }}
                >
                  {favoritos}
                </span>
              )}
            </Link>
            <Link
              to={tienda ? `/t/${tienda.slug}/carrito` : '/'}
              className="relative p-2 text-[#454545] hover:opacity-70"
              aria-label={`Abrir bolsa${unidadesCarrito > 0 ? ` (${unidadesCarrito})` : ''}`}
            >
              <ShoppingBag className="h-[18px] w-[18px]" />
              {unidadesCarrito > 0 && (
                <span
                  className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold text-white"
                  style={{ background: acento }}
                >
                  {unidadesCarrito}
                </span>
              )}
            </Link>
            <Link
              to={tienda ? `/t/${tienda.slug}${clienteEmail ? '/pedidos' : '/cuenta'}` : '/'}
              className="relative p-2 text-[#454545] hover:opacity-70"
              title={clienteEmail ? `Mis pedidos (${clienteEmail})` : 'Mi cuenta'}
              aria-label={clienteEmail ? `Mis pedidos (${clienteEmail})` : 'Mi cuenta'}
            >
              {clienteEmail ? (
                <span
                  className="flex h-[18px] w-[18px] items-center justify-center rounded-full text-[10px] font-black text-white"
                  style={{ background: acento }}
                >
                  {clienteEmail.slice(0, 1).toUpperCase()}
                </span>
              ) : (
                <User className="h-[18px] w-[18px]" />
              )}
            </Link>
          </div>
        </div>
        {buscando && (
          <form onSubmit={enviarBusqueda} className="border-t border-[#f0e6e2] px-5 py-2">
            <input
              autoFocus
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              placeholder="Buscar en la tienda…"
              className="w-full bg-transparent py-1 text-[14px] text-[#454545] outline-none placeholder:text-[#9d9d9d]"
            />
          </form>
        )}
        {menuAbierto && tienda && (
          <nav className="flex flex-col gap-1 border-t border-[#f0e6e2] px-5 py-3 text-sm font-semibold min-[861px]:hidden">
            <Link to={base} className="rounded-sm px-2 py-2 text-[#454545] no-underline">
              INICIO
            </Link>
            <Link to={`${base}/tienda`} className="rounded-sm px-2 py-2 text-[#454545] no-underline">
              TIENDA
            </Link>
            <Link to={`${base}/nosotros`} className="rounded-sm px-2 py-2 text-[#454545] no-underline">
              NOSOTROS
            </Link>
            <Link to={`${base}/contacto`} className="rounded-sm px-2 py-2 text-[#454545] no-underline">
              CONTACTO
            </Link>
          </nav>
        )}
      </header>
    </>
  );
}

/* ---------- Header mínimo del carrito ---------- */

export function GummiCartHeader({
  tienda,
  unidades,
}: {
  tienda: VitrinaTienda | null;
  unidades: number;
}) {
  return (
    <header className="sticky top-0 z-40 bg-[#fff8f6]/90 backdrop-blur-xl">
      <div className="flex h-16 items-center justify-between border-b border-[#eae0de] px-4">
        <h1 className="m-0 text-base font-bold uppercase tracking-[0.08em] text-[#1f1b1a]">
          Tu bolsa <span className="font-normal" style={{ color: acentoDe(tienda) }}>({unidades})</span>
        </h1>
        <Link
          to={tienda ? `/t/${tienda.slug}` : '/'}
          aria-label="Volver a la tienda"
          className="flex h-10 w-10 items-center justify-center text-[#1f1b1a] transition-all hover:opacity-70 active:scale-90"
        >
          <X className="h-6 w-6" aria-hidden="true" />
        </Link>
      </div>
    </header>
  );
}

/* ---------- Tabs inferiores (solo móvil) ---------- */

export function GummiTabs({
  tienda,
  activo,
}: {
  tienda?: VitrinaTienda | null;
  activo?: 'inicio' | 'tienda' | 'guardados' | 'pedidos' | null;
}) {
  if (!tienda) return null;
  const base = `/t/${tienda.slug}`;
  const item = (esta: boolean) =>
    `flex min-h-11 min-w-11 flex-col items-center justify-center border-none bg-transparent px-2 no-underline transition-colors ${
      esta ? 'font-semibold' : 'text-[#59413c]'
    }`;
  return (
    <nav
      aria-label="Secciones de la tienda"
      className="fixed bottom-0 z-40 w-full bg-white/90 pb-[env(safe-area-inset-bottom,0px)] backdrop-blur-xl min-[861px]:hidden"
      style={{ boxShadow: '0 -4px 16px rgba(43,38,37,0.05)' }}
    >
      <div className="flex h-16 items-center justify-around px-2">
        <Link
          to={base}
          className={item(activo === 'inicio')}
          style={activo === 'inicio' ? { color: acentoDe(tienda) } : undefined}
        >
          <Sparkles className="h-[22px] w-[22px]" aria-hidden="true" />
          <span className="mt-1 text-[10px] font-bold tracking-[0.08em]">INICIO</span>
        </Link>
        <Link
          to={`${base}/tienda`}
          className={item(activo === 'tienda')}
          style={activo === 'tienda' ? { color: acentoDe(tienda) } : undefined}
        >
          <LayoutGrid className="h-[22px] w-[22px]" aria-hidden="true" />
          <span className="mt-1 text-[10px] font-bold tracking-[0.08em]">TIENDA</span>
        </Link>
        <Link
          to={`${base}/guardados`}
          className={item(activo === 'guardados')}
          style={activo === 'guardados' ? { color: acentoDe(tienda) } : undefined}
        >
          <Heart className="h-[22px] w-[22px]" aria-hidden="true" />
          <span className="mt-1 text-[10px] font-bold tracking-[0.08em]">GUARDADOS</span>
        </Link>
        <Link
          to={`${base}/pedidos`}
          className={item(activo === 'pedidos')}
          style={activo === 'pedidos' ? { color: acentoDe(tienda) } : undefined}
        >
          <Package className="h-[22px] w-[22px]" aria-hidden="true" />
          <span className="mt-1 text-[10px] font-bold tracking-[0.08em]">PEDIDOS</span>
        </Link>
        <Link to={`${base}/carrito`} className={item(false)}>
          <ShoppingBag className="h-[22px] w-[22px]" aria-hidden="true" />
          <span className="mt-1 text-[10px] font-bold tracking-[0.08em]">BOLSA</span>
        </Link>
      </div>
    </nav>
  );
}

/* ---------- Mini-nav del área cliente (Pedidos · Mi cuenta) ---------- */

/** Pestañas de la zona del comprador, como el "My account" de ASOS/Zara:
 * pedidos y cuenta viven en la misma área y se cruzan entre sí. */
export function GummiAreaClienteNav({
  slug,
  activo,
}: {
  slug: string;
  activo: 'pedidos' | 'cuenta';
}) {
  const item = (esta: boolean) =>
    `inline-block rounded-full px-4 py-1.5 text-[11px] font-bold tracking-[0.1em] no-underline transition-colors ${
      esta ? 'bg-[#454545] text-white' : 'bg-white text-[#9d9d9d] hover:text-[#454545]'
    }`;
  return (
    <nav aria-label="Área de cliente" className="mb-4 flex gap-2">
      <Link to={`/t/${slug}/pedidos`} className={item(activo === 'pedidos')}>
        PEDIDOS
      </Link>
      <Link to={`/t/${slug}/cuenta`} className={item(activo === 'cuenta')}>
        MI CUENTA
      </Link>
    </nav>
  );
}

/* ---------- Footer ---------- */

export function GummiFooter({ tienda }: { tienda?: VitrinaTienda | null }) {
  const [email, setEmail] = useState('');
  const [suscrito, setSuscrito] = useState(false);
  const nombre = tienda?.nombre ?? 'Mi tienda';
  const acento = acentoDe(tienda ?? null);
  const boletin = tienda?.tema.boletin;
  if (tienda && !tienda.tema.pieVisible) return null;

  return (
    <footer id="gummi-contacto" className="border-t border-[#f0e6e2] bg-white px-5 pb-6 pt-12 text-[13px]">
      <div className="mx-auto grid max-w-[1260px] grid-cols-3 gap-10 max-[860px]:grid-cols-1">
        <div>
          <div className="mb-3 text-base font-extrabold tracking-[0.18em] text-[#454545]">
            {nombre.toUpperCase().slice(0, 12)}
          </div>
          <p className="m-0 max-w-[280px] leading-relaxed text-[#9d9d9d]">
            {tienda?.descripcion ?? 'Catálogo directo de la tienda.'}
          </p>
        </div>
        <div className="text-center max-[860px]:text-left">
          {boletin?.visible ? (
            <>
              <div className="mb-2 text-[15px] font-bold text-[#454545]">{boletin.titulo}</div>
              <p className="m-0 mb-4 text-[#9d9d9d]">{boletin.texto}</p>
              {suscrito ? (
                <p className="font-semibold" style={{ color: acento }}>
                  ¡Gracias! Te avisaremos.
                </p>
              ) : (
                <form
                  className="mx-auto flex max-w-[360px] items-center gap-2 border-b border-[#454545] pb-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (email.trim()) setSuscrito(true);
                  }}
                >
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Tu correo"
                    className="min-w-0 flex-1 border-none bg-transparent font-sans text-[13px] text-[#454545] outline-none placeholder:text-[#9d9d9d]"
                  />
                  <button
                    type="submit"
                    className="cursor-pointer border-none bg-transparent p-0 text-[13px] font-bold tracking-[0.08em]"
                    style={{ color: acento }}
                  >
                    UNIRME
                  </button>
                </form>
              )}
            </>
          ) : (
            <p className="m-0 text-[#9d9d9d]">Compra directa a {nombre}.</p>
          )}
        </div>
        <div className="text-right max-[860px]:text-left">
          <div className="mb-2 text-[15px] font-bold text-[#454545]">MÁS INFO</div>
          {tienda && (
            <nav className="flex flex-col gap-1.5">
              <Link to={`/t/${tienda.slug}/envios`} className="text-[#9d9d9d] no-underline hover:opacity-70">
                Envíos y entregas
              </Link>
              <Link to={`/t/${tienda.slug}/devoluciones`} className="text-[#9d9d9d] no-underline hover:opacity-70">
                Reembolsos
              </Link>
              <Link to={`/t/${tienda.slug}/nosotros`} className="text-[#9d9d9d] no-underline hover:opacity-70">
                Nosotros
              </Link>
              <Link to={`/t/${tienda.slug}/contacto`} className="text-[#9d9d9d] no-underline hover:opacity-70">
                Contacto
              </Link>
            </nav>
          )}
        </div>
      </div>
      <div className="mx-auto mt-10 flex max-w-[1260px] flex-wrap items-center justify-between gap-3 border-t border-[#f0e6e2] pt-4 text-[12px] text-[#9d9d9d]">
        <span>© 2026 {nombre}.</span>
        <span className="flex gap-2 font-bold">
          {['VISA', 'MC', 'AMEX', 'PAYPAL', 'YAPE'].map((p) => (
            <span key={p} className="rounded-[3px] border border-[#e5e5e5] px-1.5 py-0.5 text-[10px]">
              {p}
            </span>
          ))}
        </span>
      </div>
    </footer>
  );
}
