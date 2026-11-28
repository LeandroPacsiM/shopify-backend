import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { MapPin, Search, ShoppingBag } from 'lucide-react';
import { useCliente } from '../../features/cliente/ClienteAuthContext';
import type { SesionCliente } from '../../features/cliente/api';
import { detallePedido, etiquetaEstadoPedido, misPedidos } from '../../features/cliente/api';
import type { DetallePedidoMio, PedidoMio } from '../../features/cliente/api';
import { SidebarAreaCliente } from './SidebarAreaCliente';
import { useVitrinaCtx } from '../../vitrina/VitrinaContext';
import { acentoDe, formatoPrecio } from '../../vitrina/gummi/tipos';
import type { VitrinaTienda } from '../../vitrina/gummi/tipos';

/** Tema visual según la plantilla (Índice = revista). */
function temaPedidos(esIndice: boolean) {
  if (esIndice) {
    return {
      page: 'min-h-screen bg-white text-[#111110]',
      muted: 'text-[#6e6c62]',
      card: 'rounded-2xl border border-[#e7e4da] bg-white p-5 shadow-sm',
      input:
        'w-full rounded-lg border border-[#e7e4da] bg-white px-3.5 py-2.5 text-xs text-[#111110] outline-none placeholder:text-[#6e6c62]/60 focus:border-[#111110] focus:ring-1 focus:ring-[#111110]',
      btn: 'rounded-lg bg-[#111110] px-4 py-2.5 text-xs font-bold text-white transition hover:opacity-90 disabled:opacity-50',
      btnGhost:
        'rounded-lg border border-[#e7e4da] bg-white px-3.5 py-2 text-xs font-semibold text-[#111110] transition hover:bg-[#f7f6f1]',
      heading: 'text-[#111110]',
      border: 'border-[#e7e4da]',
      bgSoft: 'bg-[#f7f6f1]',
    };
  }
  return {
    page: 'min-h-screen bg-[#FAF8F5] text-[#2D2826]',
    muted: 'text-[#7A726E]',
    card: 'rounded-2xl border border-[#EFEBE7] bg-white p-5 shadow-sm',
    input:
      'w-full rounded-xl border border-[#EFEBE7] bg-white px-3.5 py-2.5 text-xs text-[#2D2826] outline-none placeholder:text-[#7A726E]/60 focus:border-[#2D2826] focus:ring-1 focus:ring-[#2D2826]',
    btn: 'rounded-xl bg-[#2D2826] px-4 py-2.5 text-xs font-bold text-white transition hover:opacity-90 disabled:opacity-50',
    btnGhost:
      'rounded-xl border border-[#EFEBE7] bg-white px-3.5 py-2 text-xs font-semibold text-[#2D2826] transition hover:bg-[#FAF8F5]',
    heading: 'text-[#2D2826]',
    border: 'border-[#EFEBE7]',
    bgSoft: 'bg-[#FAF8F5]',
  };
}

/** Área de cliente `/t/:slug/pedidos`: dashboard con sidebar (diseño aprobado). */
export default function PedidosPage() {
  const { slug = '' } = useParams();
  const { sesion, salir } = useCliente();
  const { tienda, sesionLista, esIndice } = useVitrinaCtx();
  const T = temaPedidos(!!esIndice);

  return (
    <div className={`${T.page} ${esIndice ? 'pt-28 pb-8 sm:pb-10' : 'py-8 sm:py-10'}`}>
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <nav aria-label="Ruta de navegación" className={`mb-6 flex items-center gap-2 text-xs ${T.muted}`}>
          <Link to={`/t/${slug}`} className="transition-colors hover:opacity-70">
            Inicio
          </Link>
          <span>/</span>
          <Link to={`/t/${slug}/cuenta`} className="transition-colors hover:opacity-70">
            Mi Cuenta
          </Link>
          <span>/</span>
          <span className={`font-medium ${T.heading}`}>Mis Pedidos</span>
        </nav>

        {!sesionLista ? (
          <p className={`text-xs ${T.muted}`}>Verificando sesión.</p>
        ) : !sesion ? (
          <div className={`${T.card} text-center`}>
            <p className={`m-0 text-[14px] ${T.muted}`}>
              Entra con tu cuenta de esta tienda para ver tus pedidos.
            </p>
            <Link
              to={`/t/${slug}/cuenta`}
              className={`mt-4 inline-block px-6 py-2.5 text-xs font-semibold tracking-wide text-white no-underline shadow-sm transition-all hover:brightness-90 ${esIndice ? 'rounded-lg' : 'rounded-xl'}`}
              style={{ background: acentoDe(tienda) }}
            >
              ENTRAR A MI CUENTA
            </Link>
          </div>
        ) : (
          <DashboardPedidos sesion={sesion} tienda={tienda} alSalir={() => void salir()} esIndice={!!esIndice} T={T} />
        )}
      </div>
    </div>
  );
}

/* ==================== Dashboard ==================== */

function DashboardPedidos({
  sesion,
  tienda,
  alSalir,
  esIndice,
  T,
}: {
  sesion: SesionCliente;
  tienda: VitrinaTienda | null;
  alSalir: () => void;
  esIndice: boolean;
  T: ReturnType<typeof temaPedidos>;
}) {
  const [pedidos, setPedidos] = useState<PedidoMio[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [abierto, setAbierto] = useState<number | null>(null);
  const [detalles, setDetalles] = useState<Record<number, DetallePedidoMio>>({});
  const [cargandoDetalle, setCargandoDetalle] = useState(false);
  const [filtro, setFiltro] = useState<'todos' | 'pagado' | 'reparto'>('todos');
  const [busqueda, setBusqueda] = useState('');

  useEffect(() => {
    let viva = true;
    misPedidos(sesion)
      .then((lista) => {
        if (!viva) return;
        setPedidos(lista);
        setAbierto(lista.length > 0 ? lista[0].id : null);
      })
      .catch(() => viva && setError('No se pudieron cargar tus pedidos. Vuelve a intentar.'));
    return () => {
      viva = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sesion]);

  useEffect(() => {
    if (abierto == null || detalles[abierto]) return;
    let viva = true;
    setCargandoDetalle(true);
    detallePedido(sesion, abierto)
      .then((d) => viva && setDetalles((prev) => ({ ...prev, [d.id]: d })))
      .catch(() => {})
      .finally(() => viva && setCargandoDetalle(false));
    return () => {
      viva = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [abierto, pedidos]);

  async function alToggle(id: number) {
    if (abierto === id) {
      setAbierto(null);
      return;
    }
    setAbierto(id);
    if (detalles[id]) return;
    setCargandoDetalle(true);
    try {
      const d = await detallePedido(sesion, id);
      setDetalles((prev) => ({ ...prev, [d.id]: d }));
    } catch {
      /* la fila ya resume el pedido; el detalle simplemente no abre */
    } finally {
      setCargandoDetalle(false);
    }
  }

  const metricas = useMemo(() => {
    const lista = pedidos ?? [];
    const invertido = lista.reduce((n, p) => n + (p.total ?? 0), 0);
    const ultima = lista.reduce<string | null>(
      (acc, p) => (!acc || (p.realizadoEn ?? '') > acc ? p.realizadoEn : acc),
      null,
    );
    return { total: lista.length, invertido, ultima };
  }, [pedidos]);

  const filtrados = useMemo(() => {
    const lista = pedidos ?? [];
    const q = busqueda.trim().toLowerCase();
    return lista.filter((p) => {
      if (filtro === 'pagado' && p.estado.toLowerCase() !== 'pagado') return false;
      if (filtro === 'reparto' && p.estado.toLowerCase() !== 'enviado' && p.estado.toLowerCase() !== 'en_reparto') return false;
      if (q && !`${p.id} ${p.estado}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [pedidos, filtro, busqueda]);

  return (
    <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
      <SidebarAreaCliente
        sesion={sesion}
        tienda={tienda}
        activo="pedidos"
        totalPedidos={metricas.total}
        alSalir={alSalir}
      />

      <div className="space-y-6 lg:col-span-8 xl:col-span-9">
        {/* Métricas */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className={T.card}>
            <p className={`text-[11px] font-bold uppercase tracking-wider ${T.muted}`}>Pedidos totales</p>
            <p className={`mt-2 text-2xl font-extrabold ${T.heading}`}>{metricas.total}</p>
          </div>
          <div className={T.card}>
            <p className={`text-[11px] font-bold uppercase tracking-wider ${T.muted}`}>Invertido</p>
            <p className={`mt-2 text-2xl font-extrabold ${T.heading}`}>{formatoPrecio(metricas.invertido)}</p>
          </div>
          <div className={T.card}>
            <p className={`text-[11px] font-bold uppercase tracking-wider ${T.muted}`}>Último pedido</p>
            <p className={`mt-2 text-sm font-bold ${T.heading}`}>
              {metricas.ultima ? new Date(metricas.ultima).toLocaleDateString('es-PE') : '—'}
            </p>
          </div>
        </div>

        {/* Filtros + búsqueda */}
        <div className={`flex flex-col gap-3 rounded-2xl border p-3 shadow-sm sm:flex-row sm:items-center sm:justify-between ${T.border} ${esIndice ? 'bg-white' : 'bg-white'}`}>
          <div className="relative w-full sm:w-72">
            <Search className={`pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 ${T.muted}`} />
            <input
              type="text"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar por estado o número"
              className={`w-full py-2 pl-9 pr-3 text-xs outline-none ${T.input}`}
            />
          </div>
          <div className="flex gap-1.5">
            {(['todos', 'pagado', 'reparto'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFiltro(f)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  filtro === f
                    ? esIndice
                      ? 'bg-[#111110] text-white'
                      : 'bg-[#2D2826] text-white'
                    : `${T.muted} hover:opacity-80`
                }`}
              >
                {f === 'todos' ? 'Todos' : f === 'pagado' ? 'Pagados' : 'En reparto'}
              </button>
            ))}
          </div>
        </div>

        {error && <p className="text-xs font-semibold text-[#d72c0d]">{error}</p>}

        {/* Lista de pedidos */}
        {!pedidos ? (
          <p className={`text-xs ${T.muted}`}>Cargando pedidos…</p>
        ) : filtrados.length === 0 ? (
          <div className={`${T.card} text-center`}>
            <ShoppingBag className={`mx-auto h-8 w-8 ${T.muted}`} />
            <p className={`mt-2 text-xs ${T.muted}`}>
              {pedidos.length === 0 ? 'Aún no tienes pedidos.' : 'Sin resultados para este filtro.'}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtrados.map((p) => (
              <CardPedido
                key={p.id}
                pedido={p}
                detalle={detalles[p.id]}
                expandido={abierto === p.id}
                cargando={cargandoDetalle && abierto === p.id}
                onToggle={() => void alToggle(p.id)}
                esIndice={esIndice}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function claseBadgeEstado(estado: string): string {
  switch (estado.trim().toLowerCase()) {
    case 'pagado':
      return 'border-emerald-200 bg-emerald-50 text-emerald-700';
    case 'enviado':
    case 'entregado':
      return 'border-sky-200 bg-sky-50 text-sky-700';
    case 'en_preparacion':
      return 'border-indigo-200 bg-indigo-50 text-indigo-700';
    case 'pendiente':
      return 'border-amber-200 bg-amber-50 text-amber-700';
    case 'cancelado':
    case 'reembolsado':
      return 'border-red-200 bg-red-50 text-red-700';
    default:
      return 'border-[#e7e4da] bg-[#f7f6f1] text-[#6e6c62]';
  }
}

function CardPedido({
  pedido,
  detalle,
  expandido,
  cargando,
  onToggle,
  esIndice,
}: {
  pedido: PedidoMio;
  detalle: DetallePedidoMio | undefined;
  expandido: boolean;
  cargando: boolean;
  onToggle: () => void;
  esIndice: boolean;
}) {
  const principal = detalle?.items[0];
  const cardClass = esIndice
    ? 'overflow-hidden rounded-2xl border border-[#e7e4da] bg-white shadow-sm transition-colors hover:border-[#111110]/20'
    : 'overflow-hidden rounded-2xl border border-[#EFEBE7] bg-white shadow-sm transition-colors hover:border-[#2D2826]/20';
  const headClass = esIndice ? 'border-[#e7e4da] bg-[#f7f6f1]/50' : 'border-[#EFEBE7] bg-[#FAF8F5]/50';
  const textClass = esIndice ? 'text-[#111110]' : 'text-[#2D2826]';
  const mutedClass = esIndice ? 'text-[#6e6c62]' : 'text-[#7A726E]';
  return (
    <article className={cardClass}>
      <div className={`flex flex-wrap items-center justify-between gap-4 border-b p-5 sm:p-6 ${headClass}`}>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs">
          <span className={`font-bold ${textClass}`}>Pedido #{pedido.id}</span>
          <span className={mutedClass}>{fechaCorta(pedido.realizadoEn)}</span>
          <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${claseBadgeEstado(pedido.estado)}`}>
            {etiquetaEstadoPedido(pedido.estado)}
          </span>
        </div>
        <button
          type="button"
          onClick={onToggle}
          className={`text-xs font-semibold transition ${mutedClass} hover:opacity-80`}
        >
          {expandido ? 'Ocultar detalle' : 'Ver detalle'}
        </button>
      </div>
      <div className="p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0">
            <p className={`truncate text-sm font-bold ${textClass}`}>
              {principal?.productoTitulo ?? 'Pedido'}
            </p>
            <p className={`mt-0.5 text-xs ${mutedClass}`}>
              {principal ? `${principal.cantidad} × ${principal.productoTitulo}` : 'Sin líneas'}
            </p>
          </div>
          <p className={`text-lg font-extrabold ${textClass}`}>{formatoPrecio(pedido.total ?? 0)}</p>
        </div>
        {expandido && (
          <div className={`mt-4 space-y-2 border-t pt-4 ${esIndice ? 'border-[#e7e4da]' : 'border-[#EFEBE7]'}`}>
            {cargando ? (
              <p className={`text-xs ${mutedClass}`}>Cargando detalle…</p>
            ) : detalle ? (
              <>
                <ul className="m-0 list-none space-y-1.5 p-0">
                  {detalle.items.map((it, i) => (
                    <li key={i} className="flex items-center justify-between text-xs">
                      <span className={textClass}>
                        {it.cantidad} × {it.productoTitulo}
                      </span>
                      <span className={mutedClass}>{formatoPrecio(it.precioTotal)}</span>
                    </li>
                  ))}
                </ul>
                {detalle.direccionEnvio && (
                  <p className={`mt-2 flex items-center gap-1.5 text-xs ${mutedClass}`}>
                    <MapPin className="h-3.5 w-3.5" />{' '}
                    {[
                      detalle.direccionEnvio.linea1,
                      detalle.direccionEnvio.linea2,
                      detalle.direccionEnvio.ciudad,
                      detalle.direccionEnvio.departamento,
                      detalle.direccionEnvio.codigoPostal,
                      detalle.direccionEnvio.pais,
                    ]
                      .filter(Boolean)
                      .join(', ')}
                  </p>
                )}
              </>
            ) : (
              <p className={`text-xs ${mutedClass}`}>No se pudo cargar el detalle.</p>
            )}
          </div>
        )}
      </div>
    </article>
  );
}

function fechaCorta(iso: string | null): string {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleDateString('es-PE', { day: '2-digit', month: 'short', year: 'numeric' });
  } catch {
    return iso;
  }
}