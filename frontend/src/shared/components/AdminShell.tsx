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

  return (
    <div className="flex min-h-screen bg-canvas text-ink">
      {/* Sidebar full-height estilo Shopify actual (sin navbar superior). */}
      <aside
        className={`sticky top-0 flex h-screen shrink-0 flex-col border-r border-[#262626] bg-[#1a1a1a] px-[10px] py-[15px] ${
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
          <div
            className="mb-3 mt-3 flex h-8 w-full items-center justify-center"
            title="Buscar"
          >
            <Search size={18} className="shrink-0 text-zinc-400" />
          </div>
        ) : (
          <div className="mb-3 mt-3 flex h-7 w-full items-center gap-2 overflow-hidden rounded-lg bg-[#303030] px-2.5 hover:bg-[#383838]">
            <Search size={14} className="shrink-0 text-zinc-400" />
            <span className="min-w-0 flex-1 truncate text-xs text-zinc-400">Buscar</span>
            <span className="shrink-0 text-[10px] text-zinc-400">Ctrl K</span>
          </div>
        )}
          {MENU.map((n) => (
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
        {barraSecundaria}
        <div className="flex min-w-0 flex-1 flex-col">
          <main className={ancho === 'completo' ? 'w-full p-4' : 'mx-auto w-full max-w-[1080px] p-7'}>
            {children}
          </main>
        </div>
    </div>
  );
}
