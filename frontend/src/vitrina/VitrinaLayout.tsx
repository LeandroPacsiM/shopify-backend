import { useCallback, useEffect, useMemo, useState } from 'react';
import { Outlet, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { intentarRestaurar, useCliente } from '../features/cliente/ClienteAuthContext';
import { obtenerTiendaPublica } from './gummi/api';
import { parsearTemaConfig } from './gummi/tema';
import { normalizarPlantilla } from './plantillas';
import { GummiCartHeader, GummiFooter, GummiSiteHeader, GummiTabs } from './gummi/chrome';
import { IndiceFooter, IndiceSiteHeader } from './indice/chrome';
import type { VitrinaEstado } from './VitrinaContext';
import { VitrinaContexto } from './VitrinaContext';
import StorefrontChatWidget from './StorefrontChatWidget';

/**
 * Layout persistente del storefront `/t/:slug` (fix del "recargado"):
 * la tienda se consulta UNA vez y el header/footer/tabs nunca se
 * desmontan al navegar — solo se reemplaza el contenido (`<Outlet/>`).
 *
 * El buscador del header SIEMPRE navega a `/t/:slug/tienda?q=` y el
 * catálogo filtra por URL: sin registros ni setState cruzado entre
 * componentes (patrón anterior que generaba renders en cascada).
 * `?borrador=`/`?plantilla=` siguen funcionando para la vista previa
 * del editor de temas.
 */
export function VitrinaLayout() {
  const { slug = '' } = useParams();
  const [params] = useSearchParams();
  const nav = useNavigate();
  const { sesion, guardar } = useCliente();
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [pathname]);

  const [tienda, setTienda] = useState<VitrinaEstado['tienda']>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sesionLista, setSesionLista] = useState(false);
  const [unidadesCarrito, setUnidadesCarrito] = useState(0);
  const [favoritosTotal, setFavoritosTotal] = useState(0);

  // Tienda una sola vez por slug; dependencia de query como STRING.
  const querystring = params.toString();
  useEffect(() => {
    let viva = true;
    setCargando(true);
    setError(null);
    const query = new URLSearchParams(querystring);
    obtenerTiendaPublica(slug)
      .then((t) => {
        if (!viva) return;
        const borrador = query.get('borrador');
        setTienda(borrador ? { ...t, tema: parsearTemaConfig(borrador) } : t);
      })
      .catch(() => viva && setError('Esta tienda no existe o está en pausa.'))
      .finally(() => viva && setCargando(false));
    return () => {
      viva = false;
    };
  }, [slug, querystring]);

  // Sesión del customer una sola vez (cookie refresh_customer).
  useEffect(() => {
    if (sesion) {
      setSesionLista(true);
      return;
    }
    let viva = true;
    intentarRestaurar(slug)
      .then((s) => s && guardar(s))
      .catch(() => {})
      .finally(() => viva && setSesionLista(true));
    return () => {
      viva = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  // Tracking propio (Fase 3): una visita por carga de página y slug.
  // Silencioso: si falla (adblock, sin red) la tienda sigue funcionando.
  useEffect(() => {
    fetch(`/api/storefront/${slug}/visita`, { method: 'POST', credentials: 'include' }).catch(
      () => {},
    );
  }, [slug]);

  const esIndice = useMemo(
    () => normalizarPlantilla(params.get('plantilla') ?? tienda?.templateId) === 'indice',
    [params, tienda],
  );

  /** Tab inferior y modo "carrito" derivados de la URL. */
  const tabActivo = useMemo<VitrinaEstado['tabActivo']>(() => {
    if (pathname === `/t/${slug}`) return 'inicio';
    if (pathname.startsWith(`/t/${slug}/tienda`) || pathname.includes('/producto/')) return 'tienda';
    if (pathname.startsWith(`/t/${slug}/guardados`)) return 'guardados';
    if (pathname.startsWith(`/t/${slug}/pedidos`)) return 'pedidos';
    return null;
  }, [pathname, slug]);
  const modoCarrito = pathname.startsWith(`/t/${slug}/carrito`);

  const alBuscar = useCallback(
    (texto: string) => nav(`/t/${slug}/tienda?q=${encodeURIComponent(texto ?? '')}`),
    [nav, slug],
  );

  // Value ESTABLE del contexto (evita re-renders en cascada).
  const estado: VitrinaEstado = useMemo(
    () => ({
      tienda,
      cargando,
      error,
      sesionLista,
      esIndice,
      unidadesCarrito,
      favoritosTotal,
      tabActivo,
      modoCarrito,
      fijarCarrito: setUnidadesCarrito,
      fijarFavoritos: setFavoritosTotal,
      fijarTab: () => undefined,
      fijarModoCarrito: () => undefined,
    }),
    [
      tienda,
      cargando,
      error,
      sesionLista,
      esIndice,
      unidadesCarrito,
      favoritosTotal,
      tabActivo,
      modoCarrito,
    ],
  );

  return (
    <VitrinaContexto.Provider value={estado}>
      <div className="flex min-h-screen flex-col">
        {modoCarrito && !esIndice ? (
          <GummiCartHeader tienda={tienda} unidades={unidadesCarrito} />
        ) : esIndice ? (
          <IndiceSiteHeader
            tienda={tienda}
            unidadesCarrito={unidadesCarrito}
            clienteEmail={sesion?.email ?? null}
          />
        ) : (
          <GummiSiteHeader
            tienda={tienda}
            unidadesCarrito={unidadesCarrito}
            favoritos={favoritosTotal}
            alBuscar={alBuscar}
            clienteEmail={sesion?.email ?? null}
          />
        )}

        <main className="flex-1">
          <Outlet />
        </main>

        {esIndice ? <IndiceFooter tienda={tienda} /> : <GummiFooter tienda={tienda} />}
        {!esIndice && <GummiTabs tienda={tienda} activo={tabActivo} />}
        <StorefrontChatWidget encimaTabs={!esIndice} />
      </div>
    </VitrinaContexto.Provider>
  );
}
