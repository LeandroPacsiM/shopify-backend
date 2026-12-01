import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  BellRing,
  ExternalLink,
  Home,
  LifeBuoy,
  LogOut,
  Menu,
  MessageCircle,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  ShoppingBag,
  Store as StoreIconLucide,
  Tag,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../../features/auth/AuthContext';
import { slugActivo } from '../../features/equipo/api';
import StoreSwitcher from './StoreSwitcher';
import logoDark from '../../assets/shopify-logo-dark.svg';

const MENU: {
  label: string;
  Icon: typeof Home;
  to: string;
  hijos?: { etiqueta: string; to?: string }[];
}[] = [
  { label: 'Inicio', Icon: Home, to: '/tienda' },
  { label: 'Pedidos', Icon: ShoppingBag, to: '/tienda/pedidos' },
  {
    label: 'Productos',
    Icon: Tag,
    to: '/tienda/productos',
    hijos: [
      { etiqueta: 'Colecciones', to: '/tienda/colecciones' },
      { etiqueta: 'Inventario', to: '/tienda/inventario' },
    ],
  },
  { label: 'Clientes', Icon: User, to: '/tienda/clientes' },
  { label: 'Chat', Icon: MessageCircle, to: '/tienda/chat' },
  { label: 'Temas', Icon: Palette, to: '/tienda/temas' },
  { label: 'Informes y estadísticas', Icon: BarChart3, to: '/tienda/informes' },
  { label: 'Ayuda', Icon: LifeBuoy, to: '/tienda/ayuda' },
];

export default function AdminShell({
  children,
  ancho,
  barraSecundaria,
}: {
  children: ReactNode;
  /** `completo` = sin tope de ancho, para el editor de temas. */
  ancho?: 'normal' | 'completo';
  /** Barra lateral secundaria (solo Configuración): se muestra junto al sidebar. */
  barraSecundaria?: ReactNode;
}) {
  const { accessToken, email, salir } = useAuth();
  const nav = useNavigate();
  const ruta = useLocation().pathname;
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [ruta]);
  /** Submenú de Productos visible también en Inventario. */
  const enSeccionProductos =
    ruta.startsWith('/tienda/productos') ||
    ruta.startsWith('/tienda/colecciones') ||
    ruta.startsWith('/tienda/inventario');
  const [colapsada, setColapsada] = useState<boolean>(() => {
    try {
      return localStorage.getItem('sidebarColapsada') === '1';
    } catch {
      return false;
    }
  });

  /** Drawer móvil (< lg): el sidebar de desktop se oculta y la navegación
   * vive en un panel lateral sobre velo. Se cierra solo al cambiar de ruta. */
  const [menuMovil, setMenuMovil] = useState(false);
  /** Filtro del menú (drawer + sidebar): coincide con nombre o subsección. */
  const [filtroMenu, setFiltroMenu] = useState('');
  useEffect(() => {
    setMenuMovil(false);
    setFiltroMenu('');
  }, [ruta]);
  useEffect(() => {
    document.body.style.overflow = menuMovil ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [menuMovil]);

  function alternarSidebar() {
    setColapsada((v) => {
      try {
        localStorage.setItem('sidebarColapsada', v ? '0' : '1');
      } catch {
        /* sin almacenamiento */
      }
      return !v;
    });
  }

  /** Con barra secundaria (Configuración) la principal se contrae sola al
   * entrar y se abre sola al salir; moverse entre secciones no la toca.
   * Se usa sessionStorage porque cada página remonta el shell al navegar. */
  const conBarraSecundaria = barraSecundaria != null;
  useEffect(() => {
    let anterior = false;
    try {
      anterior = sessionStorage.getItem('ajustesBarra') === '1';
      sessionStorage.setItem('ajustesBarra', conBarraSecundaria ? '1' : '0');
    } catch {
      /* sin almacenamiento */
    }
    if (conBarraSecundaria && !anterior && !colapsada) {
      setColapsada(true);
      try {
        localStorage.setItem('sidebarColapsada', '1');
      } catch {
        /* sin almacenamiento */
      }
    } else if (!conBarraSecundaria && anterior && colapsada) {
      setColapsada(false);
      try {
        localStorage.setItem('sidebarColapsada', '0');
      } catch {
        /* sin almacenamiento */
      }
    }
  }, [conBarraSecundaria, ruta, colapsada]);

  // Atajo tipo captura: Ctrl+B (o Cmd+B) contrae/expande la navegación.
  useEffect(() => {
    function alTeclado(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && (e.key === 'b' || e.key === 'B')) {
        e.preventDefault();
        alternarSidebar();
      }
    }
    window.addEventListener('keydown', alTeclado);
    return () => window.removeEventListener('keydown', alTeclado);
  }, []);

  async function onSalir() {
    await salir();
    nav('/login', { replace: true });
  }

  const qMenu = filtroMenu.trim().toLowerCase();
  const menuFiltrado = qMenu
    ? MENU.filter(
        (n) =>
          n.label.toLowerCase().includes(qMenu) ||
          n.hijos?.some((h) => h.etiqueta.toLowerCase().includes(qMenu)),
      )
    : MENU;
  const mostrarCanal =
    !qMenu || 'tienda online'.includes(qMenu) || 'canales de ventas'.includes(qMenu);
  let slugTienda: string | null = null;
  try {
    slugTienda = slugActivo();
  } catch {
    slugTienda = null;
  }

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <div className="flex min-w-0 flex-1">
      {/* Sidebar (solo desktop). En móvil la navegación vive abajo. */}
      <aside
        className={`sticky top-0 hidden h-screen shrink-0 flex-col border-r border-[#262626] bg-[#1a1a1a] px-[10px] py-[15px] lg:flex ${
          colapsada ? 'w-[64px] items-center' : 'w-[240px] items-stretch'
        }`}
      >
        <div
          className={`flex w-full items-center px-1 ${
            colapsada ? 'justify-center' : 'justify-between'
          }`}
        >
          {!colapsada && (
            <Link
              to="/tienda"
              aria-label="Inicio"
              title="Inicio"
              className="flex h-9 items-center overflow-hidden rounded px-2"
            >
              <img src={logoDark} alt="Shopify" className="h-[23px] w-[82px]" />
            </Link>
          )}
          <button
            type="button"
            onClick={alternarSidebar}
            title={colapsada ? 'Expandir navegación (Ctrl+B)' : 'Contraer navegación (Ctrl+B)'}
            aria-label={colapsada ? 'Expandir navegación' : 'Contraer navegación'}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-zinc-400 hover:bg-[#303030] hover:text-zinc-200"
          >
            {colapsada ? (
              <PanelLeftOpen size={18} className="shrink-0" />
            ) : (
              <PanelLeftClose size={18} className="shrink-0" />
            )}
          </button>
        </div>
        {colapsada ? (
          <button
            type="button"
            onClick={alternarSidebar}
            title="Expandir para buscar"
            aria-label="Expandir para buscar"
            className="mb-3 mt-3 flex h-8 w-full items-center justify-center"
          >
            <Search size={18} className="shrink-0 text-zinc-400" />
          </button>
        ) : (
          <label className="mb-3 mt-3 flex h-7 w-full items-center gap-2 overflow-hidden rounded-lg bg-[#303030] px-2.5 focus-within:ring-1 focus-within:ring-zinc-500">
            <Search size={14} className="shrink-0 text-zinc-400" />
            <input
              value={filtroMenu}
              onChange={(e) => setFiltroMenu(e.target.value)}
              placeholder="Buscar"
              aria-label="Buscar en el menú"
              className="min-w-0 flex-1 bg-transparent text-xs text-zinc-200 outline-none placeholder:text-zinc-500"
            />
          </label>
        )}
          {menuFiltrado.map((n) => (
            <div key={n.label} className="w-full">
              <NavLink
                to={n.to}
                title={n.label}
                end={n.to === '/tienda'}
                className={({ isActive }) =>
                  `group relative flex h-7 w-full items-center gap-[5px] overflow-visible rounded-lg px-[10px] text-[13px] font-medium text-zinc-300 hover:bg-[#282828] hover:text-white hover:no-underline ${
                    colapsada ? 'justify-center' : ''
                  } ${isActive || (n.hijos && enSeccionProductos) ? 'bg-[#303030] text-white' : ''}`
                }
              >
                <n.Icon size={20} className="shrink-0" />
                {!colapsada && <span className="leading-[22px]">{n.label}</span>}
                {colapsada && (
                  <span className="pointer-events-none absolute left-full z-50 ml-2 flex items-center gap-2 whitespace-nowrap rounded-md bg-white px-2.5 py-1.5 text-xs font-semibold text-[#1a1a1a] opacity-0 shadow-lg transition-opacity group-hover:opacity-100">
                    {n.label}
                  </span>
                )}
              </NavLink>
              {!colapsada && n.hijos && enSeccionProductos && (
                <div className="ml-4 space-y-0.5 border-l border-zinc-700/60 py-1 pl-3 text-xs text-zinc-400">
                  {n.hijos.map((h) =>
                    h.to ? (
                      <Link
                        key={h.etiqueta}
                        to={h.to}
                        className={`block truncate rounded-md px-2 py-1 hover:text-white ${
                          ruta === h.to ? 'bg-[#303030] text-white' : ''
                        }`}
                      >
                        {h.etiqueta}
                      </Link>
                    ) : (
                      <span
                        key={h.etiqueta}
                        title={`${h.etiqueta} (disponible próximamente)`}
                        className="block cursor-default truncate py-1 hover:text-white"
                      >
                        {h.etiqueta}
                      </span>
                    ),
                  )}
                </div>
              )}
            </div>
          ))}
          {!colapsada && (
            <div className="flex h-12 w-full items-end overflow-hidden rounded px-[10px]">
              <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                Tienda
              </span>
            </div>
          )}
          {(() => {
            const slugTienda = (() => {
              try {
                return slugActivo();
              } catch {
                return null;
              }
            })();
            const href = slugTienda ? `/t/${slugTienda}` : '/tiendas';
            return (
              <a
                href={href}
                {...(slugTienda ? { target: '_blank', rel: 'noreferrer' } : {})}
                title="Ver tienda"
                className={`group relative flex h-7 w-full items-center gap-[5px] overflow-visible rounded-lg px-[10px] text-[13px] font-medium text-zinc-300 hover:bg-[#282828] hover:text-white hover:no-underline ${
                  colapsada ? 'justify-center' : ''
                }`}
              >
                <StoreIconLucide size={20} className="shrink-0" />
                {!colapsada && (
                  <>
                    <span className="min-w-0 flex-1 leading-[22px]">Ver tienda</span>
                    <ExternalLink size={14} className="shrink-0 text-zinc-500" />
                  </>
                )}
                {colapsada && (
                  <span className="pointer-events-none absolute left-full z-50 ml-2 whitespace-nowrap rounded-md bg-white px-2.5 py-1.5 text-xs font-semibold text-[#1a1a1a] opacity-0 shadow-lg transition-opacity group-hover:opacity-100">
                    Ver tienda
                  </span>
                )}
              </a>
            );
          })()}
          <div className="mt-auto flex w-full flex-col gap-1">
            <NavLink
              to="/tienda/configuracion"
              title="Configuración"
              className={({ isActive }) =>
                `group relative flex h-[33px] w-full items-center gap-[5px] overflow-visible rounded-lg px-[10px] text-[13px] font-medium text-zinc-300 hover:bg-[#282828] hover:text-white hover:no-underline ${
                  colapsada ? 'justify-center' : ''
                } ${isActive ? 'bg-[#303030] text-white' : ''}`
              }
            >
              <Settings size={20} className="shrink-0" />
              {!colapsada && <span className="leading-[22px]">Configuración</span>}
              {colapsada && (
                <span className="pointer-events-none absolute left-full z-50 ml-2 whitespace-nowrap rounded-md bg-white px-2.5 py-1.5 text-xs font-semibold text-[#1a1a1a] opacity-0 shadow-lg transition-opacity group-hover:opacity-100">
                  Configuración
                </span>
              )}
            </NavLink>
            <button
              type="button"
              onClick={onSalir}
              title="Salir"
              className={`group relative flex h-[33px] w-full items-center gap-[5px] overflow-visible rounded-lg px-[10px] text-left text-[13px] font-medium text-zinc-300 hover:bg-[#282828] hover:text-white ${
                colapsada ? 'justify-center' : ''
              }`}
            >
              <LogOut size={20} className="shrink-0" />
              {!colapsada && <span>Salir</span>}
              {colapsada && (
                <span className="pointer-events-none absolute left-full z-50 ml-2 whitespace-nowrap rounded-md bg-white px-2.5 py-1.5 text-xs font-semibold text-[#1a1a1a] opacity-0 shadow-lg transition-opacity group-hover:opacity-100">
                  Salir
                </span>
              )}
            </button>
            {/* Tarjeta de tienda al fondo (estilo Shopify actual): abre hacia arriba.
                En expandido el trigger ya trae su campana; en colapsado va aparte. */}
            <div className={`flex w-full items-center gap-1 pt-1 ${colapsada ? 'flex-col' : ''}`}>
              <div className="min-w-0 flex-1">
                <StoreSwitcher
                  accessToken={accessToken}
                  email={email}
                  onSalir={onSalir}
                  apertura="arriba"
                  conCrear
                  compacto={colapsada}
                />
              </div>
              {colapsada && (
                <span
                  className="flex h-8 w-full items-center justify-center text-zinc-400"
                  title="Notificaciones"
                >
                  <BellRing size={16} className="shrink-0" />
                </span>
              )}
            </div>
          </div>
        </aside>
        {/* Drawer móvil: mismo contenido del sidebar sobre velo (solo < lg). */}
        <div
          className={`fixed inset-0 z-50 flex justify-start bg-black/50 transition-opacity duration-300 ease-out lg:hidden ${
            menuMovil ? 'opacity-100' : 'pointer-events-none opacity-0'
          }`}
          onClick={(e) => {
            if (e.target === e.currentTarget) setMenuMovil(false);
          }}
          aria-hidden={!menuMovil}
        >
          <div
            className={`flex h-full w-[84%] max-w-[320px] shrink-0 flex-col overflow-y-auto border-r border-[#262626] bg-[#1a1a1a] px-[10px] py-[15px] shadow-2xl transition-transform duration-300 ease-out ${
              menuMovil ? 'translate-x-0' : '-translate-x-full'
            }`}
            role="dialog"
            aria-label="Menú"
          >
            <div className="flex w-full items-center px-1">
              <Link
                to="/tienda"
                aria-label="Inicio"
                onClick={() => setMenuMovil(false)}
                className="flex h-9 items-center overflow-hidden rounded px-2"
              >
                <img src={logoDark} alt="Shopify" className="h-[23px] w-[82px]" />
              </Link>
            </div>
            <label className="mb-1 mt-3 flex h-11 w-full items-center gap-2 rounded-lg bg-[#303030] px-3 focus-within:ring-1 focus-within:ring-zinc-500">
              <Search size={16} className="shrink-0 text-zinc-400" />
              <input
                value={filtroMenu}
                onChange={(e) => setFiltroMenu(e.target.value)}
                placeholder="Buscar"
                aria-label="Buscar en el menú"
                className="min-w-0 flex-1 bg-transparent text-[13px] text-zinc-100 outline-none placeholder:text-zinc-500"
              />
            </label>
            {menuFiltrado.map((n) => (
              <div key={n.label} className="w-full">
                <NavLink
                  to={n.to}
                  end={n.to === '/tienda'}
                  onClick={() => setMenuMovil(false)}
                  className={({ isActive }) =>
                    `flex h-11 w-full items-center gap-2 overflow-visible rounded-lg px-[10px] text-[13px] font-medium text-zinc-300 hover:bg-[#282828] hover:text-white hover:no-underline ${
                      isActive || (n.hijos && enSeccionProductos) ? 'bg-[#303030] text-white' : ''
                    }`
                  }
                >
                  <n.Icon size={20} className="shrink-0" />
                  <span className="leading-[22px]">{n.label}</span>
                </NavLink>
                {n.hijos && enSeccionProductos && (
                  <div className="ml-4 space-y-0.5 border-l border-zinc-700/60 py-1 pl-3 text-xs text-zinc-400">
                    {n.hijos.map((h) =>
                      h.to ? (
                        <Link
                          key={h.etiqueta}
                          to={h.to}
                          onClick={() => setMenuMovil(false)}
                          className={`block truncate rounded-md px-2 py-1.5 hover:text-white ${
                            ruta === h.to ? 'bg-[#303030] text-white' : ''
                          }`}
                        >
                          {h.etiqueta}
                        </Link>
                      ) : (
                        <span
                          key={h.etiqueta}
                          title={`${h.etiqueta} (disponible próximamente)`}
                          className="block cursor-default truncate px-2 py-1.5 hover:text-white"
                        >
                          {h.etiqueta}
                        </span>
                      ),
                    )}
                  </div>
                )}
              </div>
            ))}
            {menuFiltrado.length === 0 && !mostrarCanal && (
              <p className="px-2 py-3 text-xs text-zinc-500">
                Sin resultados para “{filtroMenu.trim()}”.
              </p>
            )}
            {mostrarCanal && (
              <>
                <p className="flex h-11 w-full items-center px-[10px] pt-2 text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                  Canales de ventas
                </p>
                <div className="flex h-11 w-full items-center gap-2 rounded-lg px-[10px] text-[13px] font-medium text-zinc-300">
                  <StoreIconLucide size={20} className="shrink-0" />
                  <span className="min-w-0 flex-1 leading-[22px]">Tienda online</span>
                  <Link
                    to="/tienda/temas"
                    onClick={() => setMenuMovil(false)}
                    title="Editar tema"
                    aria-label="Editar tema"
                    className="grid h-8 w-8 place-items-center rounded-md text-zinc-400 hover:bg-[#282828] hover:text-white"
                  >
                    <Palette size={16} className="shrink-0" />
                  </Link>
                  <a
                    href={slugTienda ? `/t/${slugTienda}` : '/tiendas'}
                    target={slugTienda ? '_blank' : undefined}
                    rel="noreferrer"
                    onClick={() => setMenuMovil(false)}
                    title="Ver tienda"
                    aria-label="Ver tienda"
                    className="grid h-8 w-8 place-items-center rounded-md text-zinc-400 hover:bg-[#282828] hover:text-white"
                  >
                    <ExternalLink size={16} className="shrink-0" />
                  </a>
                </div>
              </>
            )}
            <div className="mt-auto flex w-full flex-col gap-1 pt-4">
              <div className="min-w-0 flex-1 pt-1">
                <StoreSwitcher
                  accessToken={accessToken}
                  email={email}
                  onSalir={onSalir}
                  apertura="arriba"
                  conCrear
                />
              </div>
              <button
                type="button"
                onClick={onSalir}
                className="flex h-11 w-full items-center gap-2 overflow-visible rounded-lg px-[10px] text-left text-[13px] font-medium text-zinc-300 hover:bg-[#282828] hover:text-white"
              >
                <LogOut size={20} className="shrink-0" />
                <span>Salir</span>
              </button>
              {/* Estilo Shopify: píldora de Configuración + X para cerrar. */}
              <div className="flex w-full items-center gap-2 pt-1">
                <NavLink
                  to="/tienda/configuracion"
                  onClick={() => setMenuMovil(false)}
                  className="flex h-12 min-w-0 flex-1 items-center justify-center gap-2 rounded-full bg-[#303030] px-4 text-[13px] font-medium text-white hover:no-underline"
                >
                  <Settings size={18} className="shrink-0" />
                  <span className="truncate">Configuración</span>
                </NavLink>
                <button
                  type="button"
                  onClick={() => setMenuMovil(false)}
                  aria-label="Cerrar menú"
                  title="Cerrar menú"
                  className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[#303030] text-white transition-transform active:scale-95"
                >
                  <X className="h-5 w-5" aria-hidden />
                </button>
              </div>
            </div>
          </div>
        </div>
        {barraSecundaria}
        <div className="flex min-w-0 flex-1 flex-col">
          <main className={ancho === 'completo' ? 'w-full p-4 pb-24 lg:pb-4' : 'mx-auto w-full max-w-[1080px] p-4 pb-24 sm:p-6 sm:pb-24 lg:p-7'}>
            {children}
          </main>
        </div>

        {/* Dock inferior móvil (del diseño Stitch): accesos directos +
            botón que abre el drawer. Solo < lg, con zona segura. */}
        <nav
          aria-label="Navegación principal"
          className="fixed inset-x-0 bottom-0 z-40 flex justify-center px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden"
        >
          <div className="flex h-14 w-full max-w-[395px] items-center justify-around rounded-full border border-[#e1e3e5]/70 bg-white/95 px-2 shadow-[0_4px_16px_rgba(0,0,0,0.12)] backdrop-blur-md">
            {[
              { to: '/tienda', etiqueta: 'Inicio', Icon: Home, fin: true },
              { to: '/tienda/pedidos', etiqueta: 'Pedidos', Icon: ShoppingBag, fin: false },
              { to: '/tienda/productos', etiqueta: 'Productos', Icon: Tag, fin: false },
            ].map(({ to, etiqueta, Icon, fin }) => (
              <NavLink
                key={to}
                to={to}
                end={fin}
                aria-label={etiqueta}
                title={etiqueta}
                className={({ isActive }) =>
                  `grid h-10 min-w-[52px] place-items-center rounded-full px-3.5 transition-colors ${
                    isActive ? 'bg-[#f6f6f7] text-[#202223]' : 'text-[#6d7175] hover:text-[#202223]'
                  }`
                }
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
              </NavLink>
            ))}
            <button
              type="button"
              onClick={() => setMenuMovil(true)}
              aria-label="Abrir menú"
              title="Abrir menú"
              className="grid h-10 min-w-[52px] place-items-center rounded-full px-3.5 text-[#202223] transition-transform active:scale-95"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </nav>
      </div>
    </div>
  );
}
