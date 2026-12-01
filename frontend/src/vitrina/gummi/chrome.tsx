import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation } from 'react-router-dom';
import {
  ArrowRight,
  Bell,
  ChevronRight,
  Heart,
  LayoutGrid,
  LogOut,
  Menu,
  MessageCircle,
  ReceiptText,
  Search,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  Store,
  User,
  X,
} from 'lucide-react';
import type { VitrinaTienda } from './tipos';
import { acentoDe } from './tipos';
import type { TabVitrina } from '../VitrinaContext';
import { useCliente } from '../../features/cliente/ClienteAuthContext';

/** WhatsApp de contacto (páginas del tema): solo dígitos para wa.me; null si no está. */
function whatsappDe(tienda: VitrinaTienda | null | undefined): string | null {
  try {
    const crudo = tienda?.temaCrudo as unknown as {
      paginas?: { contacto?: { whatsapp?: unknown } };
    } | null;
    const w = crudo?.paginas?.contacto?.whatsapp;
    const digitos = String(w ?? '').replace(/\D/g, '');
    return digitos || null;
  } catch {
    return null;
  }
}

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
  const ruta = useLocation().pathname;
  const { sesion, salir } = useCliente();
  const nombre = tienda?.nombre ?? 'Mi tienda';
  const acento = acentoDe(tienda ?? null);
  const anuncio = tienda?.tema.anuncio;
  const base = tienda ? `/t/${tienda.slug}` : '/';
  const whatsapp = whatsappDe(tienda);

  function enviarBusqueda(e: React.FormEvent) {
    e.preventDefault();
    alBuscar?.(texto);
    setBuscando(false);
  }

  function enviarBusquedaCajero(e: React.FormEvent) {
    e.preventDefault();
    alBuscar?.(texto);
    setMenuAbierto(false);
  }

  useEffect(() => {
    document.body.style.overflow = menuAbierto ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [menuAbierto]);

  const enlacesMenu = [
    { to: base, etiqueta: 'Inicio', Icon: Store, extra: null as React.ReactNode, activa: ruta === base },
    {
      to: `${base}/tienda`,
      etiqueta: 'Tienda',
      Icon: LayoutGrid,
      extra: (
        <span className="rounded-full bg-[#f0e6e2] px-2 py-0.5 text-[10px] font-bold uppercase text-[#9d9d9d]">
          Catálogo
        </span>
      ),
      activa: ruta.startsWith(`${base}/tienda`),
    },
    { to: `${base}/nosotros`, etiqueta: 'Nosotros', Icon: Sparkles, extra: null, activa: ruta.startsWith(`${base}/nosotros`) },
    { to: `${base}/contacto`, etiqueta: 'Contacto', Icon: MessageCircle, extra: null, activa: ruta.startsWith(`${base}/contacto`) },
    {
      to: tienda ? `/t/${tienda.slug}${clienteEmail ? '/pedidos' : '/cuenta'}` : '/',
      etiqueta: 'Mi cuenta',
      Icon: User,
      extra: null,
      activa: ruta.startsWith(`${base}/cuenta`) || ruta.startsWith(`${base}/pedidos`),
    },
  ];

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-[#f0e6e2] bg-white/90 backdrop-blur-xl" style={{ boxShadow: '0 1px 8px rgba(0,0,0,0.03)' }}>
        <div className="mx-auto flex h-16 max-w-[1260px] items-center justify-between gap-4 px-5">
          <Link
            to={base}
            className="flex min-w-0 items-center gap-2 text-xl font-extrabold tracking-[0.18em] text-[#454545] no-underline"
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
          <nav className="hidden flex-1 items-center justify-center gap-7 text-[13px] font-semibold tracking-[0.08em] min-[861px]:flex">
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
          <div className="ml-auto hidden items-center gap-1 min-[861px]:flex">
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
          <div className="flex shrink-0 items-center gap-0.5 min-[861px]:hidden">
            <Link
              to={tienda ? `/t/${tienda.slug}/guardados` : '/'}
              className="relative grid h-10 w-10 place-items-center rounded-full text-[#454545] no-underline"
              aria-label={favoritos > 0 ? `Guardados (${favoritos})` : 'Guardados'}
            >
              <Heart className="h-[22px] w-[22px]" aria-hidden="true" />
              {favoritos > 0 && (
                <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold text-white" style={{ background: acento }}>
                  {favoritos}
                </span>
              )}
            </Link>
            <button
              type="button"
              className="grid h-10 w-10 cursor-pointer place-items-center rounded-full border-none bg-transparent text-[#454545]"
              onClick={() => setMenuAbierto(true)}
              aria-label="Abrir menú"
            >
              <Menu className="h-6 w-6" />
            </button>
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
        {menuAbierto &&
          createPortal(
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Menú de navegación"
              className="fixed inset-0 z-[60] min-[861px]:hidden"
            >
            <div
              onClick={() => setMenuAbierto(false)}
              className={`absolute inset-0 bg-black/50 backdrop-blur-md transition-opacity duration-300 ${menuAbierto ? 'opacity-100' : 'opacity-0'}`}
            />
            <aside
              aria-label="Menú de navegación"
              className={`relative ml-auto flex h-full w-[84%] max-w-[325px] flex-col bg-white shadow-2xl transition-transform duration-300 ${menuAbierto ? 'translate-x-0' : 'translate-x-full'}`}
            >
              <div className="flex items-center justify-between border-b border-[#f0e6e2] px-5 pb-4 pt-5">
                <span className="flex min-w-0 items-center gap-2.5">
                  <span
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-black text-white"
                    style={{ background: acento }}
                  >
                    {nombre.slice(0, 1).toUpperCase()}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-[15px] font-bold uppercase tracking-[0.08em] text-[#454545]">
                      {nombre}
                    </span>
                    {tienda && (
                      <span className="block truncate text-[9px] uppercase tracking-[0.14em] text-[#9d9d9d]">
                        {tienda.slug}.mitienda.com
                      </span>
                    )}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => setMenuAbierto(false)}
                  aria-label="Cerrar menú"
                  className="grid h-10 w-10 cursor-pointer place-items-center rounded-full border-none bg-transparent text-[#9d9d9d] transition hover:text-[#454545] active:scale-90"
                >
                  <X className="h-[22px] w-[22px]" />
                </button>
              </div>
              <form
                onSubmit={enviarBusquedaCajero}
                className="flex items-center gap-2 px-4 pt-3"
                role="search"
              >
                <Search className="h-4 w-4 shrink-0 text-[#9d9d9d]" aria-hidden="true" />
                <input
                  value={texto}
                  onChange={(e) => setTexto(e.target.value)}
                  placeholder="Buscar en la tienda…"
                  aria-label="Buscar en la tienda"
                  className="min-w-0 flex-1 rounded-full bg-[#f6f6f7] px-4 py-2.5 text-[14px] text-[#454545] outline-none placeholder:text-[#9d9d9d]"
                />
              </form>
              <nav className="flex flex-col gap-1.5 p-4" aria-label="Secciones">
                {enlacesMenu.map(({ to, etiqueta, Icon, extra, activa }, i) => (
                  <Link
                    key={to}
                    to={to}
                    onClick={() => setMenuAbierto(false)}
                    style={{ transitionDelay: menuAbierto ? `${50 + i * 50}ms` : '0ms' }}
                    className={`flex items-center justify-between rounded-2xl px-4 py-3.5 no-underline transition-all duration-200 active:scale-[0.98] ${
                      activa ? 'font-semibold' : 'text-[#454545]'
                    } ${menuAbierto ? 'translate-x-0 opacity-100' : 'translate-x-4 opacity-0'}`}
                    {...(activa ? { style: { background: `${acento}26`, color: acento, transitionDelay: menuAbierto ? `${50 + i * 50}ms` : '0ms' } } : {})}
                  >
                    <span className="flex items-center gap-3">
                      <span
                        className="grid h-8 w-8 place-items-center rounded-full"
                        style={activa ? { background: `${acento}1a`, color: acento } : { background: '#f0e6e2', color: '#9d9d9d' }}
                      >
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <span className="text-[15px]">{etiqueta}</span>
                    </span>
                    <span className="flex items-center gap-1.5">
                      {extra}
                      <ChevronRight className="h-4 w-4 opacity-40" aria-hidden="true" />
                    </span>
                  </Link>
                ))}
              </nav>
              {whatsapp && (
                <div className="px-4 pb-2">
                  <a
                    href={`https://wa.me/${whatsapp}`}
                    target="_blank"
                    rel="noreferrer"
                    className="flex h-11 items-center justify-between rounded-2xl bg-[#1e3a2f] px-4 text-[12px] font-bold uppercase tracking-[0.08em] text-white no-underline"
                  >
                    <span className="flex items-center gap-2">
                      <MessageCircle className="h-[19px] w-[19px]" aria-hidden="true" />
                      Pedir por WhatsApp
                    </span>
                    <ArrowRight className="h-[18px] w-[18px]" aria-hidden="true" />
                  </a>
                </div>
              )}
              <div className="mt-auto border-t border-[#f0e6e2] p-4">
                {sesion ? (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuAbierto(false);
                      void salir();
                    }}
                    className="flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full border-none bg-[#f6ecea] text-[12px] font-bold uppercase tracking-[0.08em] text-[#a33a2a]"
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    Cerrar sesión
                  </button>
                ) : (
                  <Link
                    to={`${base}/cuenta`}
                    onClick={() => setMenuAbierto(false)}
                    className="flex h-11 w-full items-center justify-center gap-2 rounded-full text-[12px] font-bold uppercase tracking-[0.08em] text-white no-underline"
                    style={{ background: acento }}
                  >
                    <User className="h-4 w-4" aria-hidden="true" />
                    Entrar a mi cuenta
                  </Link>
                )}
                <p className="m-0 mt-3 text-center text-[11px] text-[#9d9d9d]">
                  © {new Date().getFullYear()} {nombre}
                </p>
              </div>
            </aside>
          </div>,
          document.body,
        )}
      </header>
      {anuncio?.visible && (
        <div className="px-4 py-2 text-center" style={{ background: `${acento}26` }}>
          <p className="m-0 text-[10px] font-bold uppercase tracking-[0.12em]" style={{ color: acento }}>
            {anuncio.texto}
          </p>
        </div>
      )}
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
          Tu carrito <span className="font-normal" style={{ color: acentoDe(tienda) }}>({unidades})</span>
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
  activo?: TabVitrina;
}) {
  if (!tienda) return null;
  const base = `/t/${tienda.slug}`;
  const item = (esta: boolean) =>
    `flex min-h-11 min-w-[56px] flex-col items-center justify-center border-none bg-transparent px-2 py-1 no-underline transition-colors ${
      esta ? 'font-bold' : 'text-[#59413c]'
    }`;
  const icono = 'h-[22px] w-[22px]';
  const etiqueta = 'mt-0.5 text-[9px] font-bold uppercase tracking-[0.1em]';
  return (
    <nav
      aria-label="Secciones de la tienda"
      className="fixed bottom-0 z-40 w-full bg-white/90 pb-[env(safe-area-inset-bottom,0px)] backdrop-blur-xl min-[861px]:hidden"
      style={{ boxShadow: '0 -2px 12px rgba(0,0,0,0.04)' }}
    >
      <div className="flex h-16 items-center justify-around px-2">
        <Link
          to={base}
          className={item(activo === 'inicio')}
          style={activo === 'inicio' ? { color: acentoDe(tienda) } : undefined}
        >
          <Store className={icono} aria-hidden="true" />
          <span className={etiqueta}>INICIO</span>
        </Link>
        <Link
          to={`${base}/tienda`}
          className={item(activo === 'tienda')}
          style={activo === 'tienda' ? { color: acentoDe(tienda) } : undefined}
        >
          <LayoutGrid className={icono} aria-hidden="true" />
          <span className={etiqueta}>TIENDA</span>
        </Link>
        <Link
          to={`${base}/pedidos`}
          className={item(activo === 'pedidos')}
          style={activo === 'pedidos' ? { color: acentoDe(tienda) } : undefined}
        >
          <ReceiptText className={icono} aria-hidden="true" />
          <span className={etiqueta}>PEDIDOS</span>
        </Link>
        <Link to={`${base}/carrito`} className={item(false)}>
          <ShoppingCart className={icono} aria-hidden="true" />
          <span className={etiqueta}>CARRITO</span>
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
  const nombre = tienda?.nombre ?? 'Mi tienda';
  const acento = acentoDe(tienda ?? null);
  const boletin = tienda?.tema.boletin;
  if (tienda && !tienda.tema.pieVisible) return null;

  return (
    <footer className="mt-8 rounded-t-[2rem] bg-[#f5ede8] px-4 pb-6 pt-8 text-[13px]">
      <div className="mx-auto flex max-w-[1260px] flex-col gap-4">
        <div className="rounded-2xl bg-white p-4 shadow-sm">
          <div className="flex items-center gap-2">
            <Bell className="h-[18px] w-[18px]" style={{ color: acento }} aria-hidden="true" />
            <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#454545]">Novedades</span>
          </div>
          {boletin?.visible ? (
            <>
              <p className="m-0 mt-1 text-[15px] font-bold text-[#454545]">{boletin.titulo}</p>
              <p className="m-0 mt-1 leading-relaxed text-[#9d9d9d]">{boletin.texto}</p>
            </>
          ) : (
            <p className="m-0 mt-1 leading-relaxed text-[#9d9d9d]">Compra directa a {nombre}.</p>
          )}
        </div>
        {tienda && (
          <nav aria-label="Enlaces de pie" className="flex items-center justify-center gap-5 py-2">
            <Link to={`/t/${tienda.slug}/devoluciones`} className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#9d9d9d] no-underline hover:opacity-70">
              Reembolsos
            </Link>
            <span aria-hidden="true" className="text-[#e1bfb7]">·</span>
            <Link to={`/t/${tienda.slug}/nosotros`} className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#9d9d9d] no-underline hover:opacity-70">
              Nosotros
            </Link>
            <span aria-hidden="true" className="text-[#e1bfb7]">·</span>
            <Link to={`/t/${tienda.slug}/contacto`} className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#9d9d9d] no-underline hover:opacity-70">
              Contacto
            </Link>
          </nav>
        )}
        <p className="m-0 pb-4 text-center text-[11px] text-[#9d9d9d]">
          © {new Date().getFullYear()} {nombre}
        </p>
      </div>
    </footer>
  );
}
