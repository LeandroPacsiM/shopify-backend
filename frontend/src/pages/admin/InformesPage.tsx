import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowUpRight,
  BadgePercent,
  Eye,
  Filter,
  Landmark,
  Lock,
  MousePointerClick,
  Package,
  PiggyBank,
  ShoppingBag,
  TrendingDown,
  TrendingUp,
  Users,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '../../features/auth/AuthContext';
import { slugActivo } from '../../features/equipo/api';
import {
  etiquetaEstadoMetrica,
  formatoSoles,
  resumenMetricas,
  type MetricasResumen,
} from '../../features/metricas/api';
import AdminShell from '../../shared/components/AdminShell';

type Nivel = 1 | 2 | 3;

/** Informes y estadísticas (RF-MET-01): selector de 3 niveles.
 * Nivel 1 funcional con datos reales; niveles 2 (margen/IGV, Fase 2) y
 * 3 (tracking/conversión, Fase 3) marcados Próximamente. */
export default function InformesPage() {
  const { accessToken, restaurando } = useAuth();
  const slug = slugActivo();
  const [nivel, setNivel] = useState<Nivel>(1);
  const [datos, setDatos] = useState<MetricasResumen | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!accessToken || !slug) return;
    resumenMetricas(accessToken, slug)
      .then(setDatos)
      .catch((err: unknown) =>
        setError(err instanceof Error ? err.message : 'No se pudo cargar los informes'),
      );
  }, [accessToken, slug]);

  if (restaurando) return <p className="muted">Restaurando sesión…</p>;
  if (!accessToken) return <Navigate to="/login" replace />;
  if (!slug) {
    return (
      <AdminShell>
        <div className="card">
          <p className="m-0">
            Elige primero tu tienda en <Link to="/tiendas">Mis tiendas</Link> para ver sus
            informes.
          </p>
        </div>
      </AdminShell>
    );
  }

  return (
    <AdminShell>
      <div className="page-head">
        <div>
          <h2>Informes y estadísticas</h2>
          <p className="muted small" style={{ margin: '4px 0 0' }}>
            Cómo va tu negocio · Tienda activa: <b>{slug}</b>
          </p>
        </div>
      </div>

      {/* Selector de nivel */}
      <div className="mb-3 flex flex-wrap gap-2" role="tablist" aria-label="Nivel de detalle">
        {(
          [
            [1, 'Nivel 1 · Simple', 'Ventas y pedidos de un vistazo', true],
            [2, 'Nivel 2 · Negocio', 'Margen, IGV y comparativa', true],
            [3, 'Nivel 3 · Avanzado', 'Conversión y curvas 30 días', true],
          ] as const
        ).map(([n, titulo, sub, disponible]) => {
          const activo = nivel === n;
          return (
            <button
              key={n}
              type="button"
              role="tab"
              aria-selected={activo}
              disabled={!disponible}
              onClick={() => setNivel(n)}
              title={!disponible ? 'Próximamente' : undefined}
              className={`cursor-pointer rounded-2xl border-none px-4 py-2.5 text-left transition-colors ${
                activo ? 'bg-[#303030] text-white' : 'bg-white text-[#303030]'
              } ${disponible ? '' : 'cursor-not-allowed opacity-60'}`}
            >
              <span className="flex items-center gap-1.5 text-[13px] font-bold">
                {!disponible && <Lock className="h-3.5 w-3.5" aria-hidden="true" />}
                {titulo}
              </span>
              <span
                className={`mt-0.5 block text-[11px] ${activo ? 'text-white/70' : 'text-[#565d6d]'}`}
              >
                {disponible ? sub : 'Próximamente'}
              </span>
            </button>
          );
        })}
      </div>

      {error && <p className="banner banner-error">{error}</p>}
      {!datos && !error && <p className="muted">Cargando…</p>}

      {datos && (
        <>
          <NivelSimple datos={datos} />
          {nivel >= 2 && (
            <>
              <div className="mt-4 border-t border-[#e8e8ed] pt-4">
                <p className="muted small m-0 mb-3 font-bold uppercase tracking-wider">
                  Nivel 2 · Negocio (margen, IGV y comparativa)
                </p>
                <NivelNegocio datos={datos} />
              </div>
            </>
          )}
          {nivel >= 3 && (
            <>
              <div className="mt-4 border-t border-[#e8e8ed] pt-4">
                <p className="muted small m-0 mb-3 font-bold uppercase tracking-wider">
                  Nivel 3 · Avanzado (conversión y curva diaria)
                </p>
                <NivelAvanzado datos={datos} />
              </div>
            </>
          )}
        </>
      )}
    </AdminShell>
  );
}

/* ==================== Nivel 1: Simple ==================== */

function NivelSimple({ datos }: { datos: MetricasResumen }) {
  const estados = Object.entries(datos.pedidosPorEstado ?? {});
  const datosBarras = estados.map(([estado, total]) => ({
    estado: etiquetaEstadoMetrica(estado),
    total,
  }));
  const datosTop = (datos.topProductos ?? []).map((p) => ({
    nombre: p.titulo.length > 18 ? `${p.titulo.slice(0, 17)}…` : p.titulo,
    ingresos: p.ingresos,
  }));

  const tarjetas = [
    {
      icono: TrendingUp,
      etiqueta: 'Ventas hoy',
      valor: formatoSoles(datos.ventasHoy),
      nota: `${datos.pedidosHoy} ${datos.pedidosHoy === 1 ? 'pedido' : 'pedidos'} hoy`,
    },
    {
      icono: ShoppingBag,
      etiqueta: 'Ventas últimos 7 días',
      valor: formatoSoles(datos.ventas7d),
      nota: `30 días: ${formatoSoles(datos.ventas30d)}`,
    },
    {
      icono: ArrowUpRight,
      etiqueta: 'Ticket promedio (30 días)',
      valor: formatoSoles(datos.ticketPromedio30d),
      nota: 'Por pedido cobrado',
    },
    {
      icono: Users,
      etiqueta: 'Clientes',
      valor: String(datos.clientesTotal),
      nota: `+${datos.clientesNuevos30d} nuevos en 30 días`,
    },
  ];

  return (
    <>
      {/* Tarjetas */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {tarjetas.map(({ icono: Icono, etiqueta, valor, nota }) => (
          <div key={etiqueta} className="card" style={{ margin: 0 }}>
            <span className="muted small flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider">
              <Icono className="h-4 w-4 text-[#565d6d]" aria-hidden="true" />
              {etiqueta}
            </span>
            <p className="m-0 mt-2 text-[26px] font-extrabold tracking-tight text-[#303030]">
              {valor}
            </p>
            <p className="muted small m-0 mt-1">{nota}</p>
          </div>
        ))}
      </div>

      {/* Pedidos por estado + Top productos */}
      <div className="mt-3 grid grid-cols-1 gap-3 xl:grid-cols-2">
        <div className="card" style={{ margin: 0 }}>
          <h3 className="m-0 text-[15px] font-bold">Pedidos por estado</h3>
          <p className="muted small m-0 mt-1">Toda la historia de la tienda.</p>
          {datosBarras.length === 0 ? (
            <p className="muted mt-3">Aún no hay pedidos.</p>
          ) : (
            <div style={{ height: 260 }} className="mt-2">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={datosBarras} margin={{ top: 8, right: 8, bottom: 0, left: -12 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e8e8ed" vertical={false} />
                  <XAxis dataKey="estado" tick={{ fontSize: 11, fill: '#565d6d' }} interval={0} angle={-18} dy={8} height={52} />
                  <YAxis tick={{ fontSize: 11, fill: '#565d6d' }} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{ borderRadius: 10, border: '1px solid #e8e8ed', fontSize: 12 }}
                  />
                  <Bar dataKey="total" radius={[8, 8, 0, 0]} fill="#303030">
                    {datosBarras.map((_, i) => (
                      <Cell key={i} fill={['#303030', '#0d5926', '#3d4da1', '#0b5e8a', '#a33a2a'][i % 5]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="card" style={{ margin: 0 }}>
          <h3 className="m-0 text-[15px] font-bold">Top productos (30 días)</h3>
          <p className="muted small m-0 mt-1">Por unidades vendidas.</p>
          {(datos.topProductos ?? []).length === 0 ? (
            <p className="muted mt-3">Aún no hay ventas en 30 días.</p>
          ) : (
            <>
              <ul className="m-0 mt-3 list-none space-y-2.5 p-0">
                {(datos.topProductos ?? []).slice(0, 5).map((p, i) => (
                  <li key={p.productoId} className="flex items-center gap-3">
                    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#f1f2f4] text-[12px] font-bold text-[#303030]">
                      {i + 1}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-bold text-[#303030]">
                        {p.titulo}
                      </span>
                      <span className="muted small">
                        {p.unidades} {p.unidades === 1 ? 'unidad' : 'unidades'} ·{' '}
                        {formatoSoles(p.ingresos)}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
              {datosTop.length > 0 && (
                <div style={{ height: 180 }} className="mt-3">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={datosTop} layout="vertical" margin={{ top: 0, right: 16, bottom: 0, left: 8 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e8e8ed" horizontal={false} />
                      <XAxis type="number" hide />
                      <YAxis dataKey="nombre" type="category" width={110} tick={{ fontSize: 11, fill: '#565d6d' }} />
                      <Tooltip
                        formatter={(v) => formatoSoles(Number(v ?? 0))}
                        contentStyle={{ borderRadius: 10, border: '1px solid #e8e8ed', fontSize: 12 }}
                      />
                      <Bar dataKey="ingresos" radius={[0, 8, 8, 0]} fill="#0d5926" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Stock bajo */}
      <div className="card mt-3" style={{ marginBottom: 0 }}>
        <h3 className="m-0 flex items-center gap-1.5 text-[15px] font-bold">
          <AlertTriangle className="h-4 w-4 text-[#8a6116]" aria-hidden="true" />
          Stock bajo (≤ 5 unidades)
        </h3>
        <p className="muted small m-0 mt-1">
          Variantes que necesitan reposición. Repón desde{' '}
          <Link to="/tienda/inventario" className="font-bold text-[#303030]">
            Inventario
          </Link>
          .
        </p>
        {(datos.stockBajo ?? []).length === 0 ? (
          <p className="muted mt-3 flex items-center gap-1.5">
            <Package className="h-4 w-4" aria-hidden="true" /> Sin alertas: todo el stock está
            sano.
          </p>
        ) : (
          <ul className="m-0 mt-3 list-none space-y-2 p-0">
            {(datos.stockBajo ?? []).slice(0, 10).map((a) => (
              <li
                key={a.varianteId}
                className="flex items-center justify-between gap-3 rounded-xl bg-[#fdf3e0] px-3.5 py-2.5"
              >
                <span className="min-w-0">
                  <span className="block truncate text-[13px] font-bold text-[#303030]">
                    {a.productoTitulo} · {a.sku}
                  </span>
                </span>
                <span className="flex shrink-0 items-center gap-2">
                  <span className="inline-block rounded-full bg-[#8a6116] px-2.5 py-1 text-[11px] font-bold text-white">
                    Quedan {a.vendible}
                  </span>
                  <Link
                    to="/tienda/inventario"
                    className="inline-block rounded-full bg-white px-3 py-1.5 text-[11px] font-bold text-[#303030] no-underline"
                  >
                    Reponer
                  </Link>
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Ayuda de niveles (persona de mercado) */}
      <p className="muted small mt-3">
        Nivel 1 muestra lo esencial en lenguaje simple. Sube a Nivel 2 para sumar margen e IGV
        (decidir precios) y a Nivel 3 para ver la conversión y la curva diaria de visitas y ventas.
      </p>
    </>
  );
}

/* ==================== Nivel 2: Negocio ==================== */

function NivelNegocio({ datos }: { datos: MetricasResumen }) {
  const margen = datos.margenBruto30d ?? 0;
  const pct = datos.margenPorcentaje30d;
  const variacion = datos.variacionVentasPct;
  const sube = variacion != null && variacion >= 0;
  const sinMargen = pct == null;
  const top = (datos.topProductos ?? []).slice(0, 5);

  return (
    <>
      {/* Margen + IGV + comparativa */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="card" style={{ margin: 0 }}>
          <span className="muted small flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider">
            <PiggyBank className="h-4 w-4 text-[#0d5926]" aria-hidden="true" />
            Margen bruto (30 días)
          </span>
          <p className="m-0 mt-2 text-[26px] font-extrabold tracking-tight text-[#0d5926]">
            {formatoSoles(margen)}
          </p>
          <p className="muted small m-0 mt-1">
            {pct != null ? `${pct}% de lo vendido` : 'Sin base: define costos para medirlo'}
          </p>
        </div>

        <div className="card" style={{ margin: 0 }}>
          <span className="muted small flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider">
            <Landmark className="h-4 w-4 text-[#565d6d]" aria-hidden="true" />
            IGV cobrado (30 días)
          </span>
          <p className="m-0 mt-2 text-[26px] font-extrabold tracking-tight text-[#303030]">
            {formatoSoles(datos.igvCobrado30d)}
          </p>
          <p className="muted small m-0 mt-1">Suma de impuestos de las ventas</p>
        </div>

        <div className="card" style={{ margin: 0 }}>
          <span className="muted small flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider">
            {sube ? (
              <TrendingUp className="h-4 w-4 text-[#0d5926]" aria-hidden="true" />
            ) : (
              <TrendingDown className="h-4 w-4 text-[#a33a2a]" aria-hidden="true" />
            )}
            Ventas vs mes anterior
          </span>
          <p
            className={`m-0 mt-2 text-[26px] font-extrabold tracking-tight ${
              variacion == null ? 'text-[#565d6d]' : sube ? 'text-[#0d5926]' : 'text-[#a33a2a]'
            }`}
          >
            {variacion == null ? '—' : `${sube ? '+' : ''}${variacion}%`}
          </p>
          <p className="muted small m-0 mt-1">
            Mes previo: {formatoSoles(datos.ventasMesAnterior)}
          </p>
        </div>

        <div className="card" style={{ margin: 0 }}>
          <span className="muted small flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider">
            <BadgePercent className="h-4 w-4 text-[#565d6d]" aria-hidden="true" />
            Líneas sin costo
          </span>
          <p className="m-0 mt-2 text-[26px] font-extrabold tracking-tight text-[#303030]">
            {datos.lineasSinCosto30d}
          </p>
          <p className="muted small m-0 mt-1">Define su costo para margen exacto</p>
        </div>
      </div>

      {sinMargen && datos.lineasSinCosto30d > 0 && (
        <p className="banner mt-3" style={{ marginBottom: 0 }}>
          Tus ventas aún no tienen costo registrado: el margen aparece en 0 hasta que definas el
          costo de cada variante (edita el producto y llena <b>Costo (S/)</b>).
        </p>
      )}

      {/* Top con margen */}
      <div className="card mt-3" style={{ marginBottom: 0 }}>
        <h3 className="m-0 text-[15px] font-bold">Top productos con margen</h3>
        <p className="muted small m-0 mt-1">Unidades, ingresos y ganancia por unidad (30 días).</p>
        {top.length === 0 ? (
          <p className="muted mt-3">Aún no hay ventas en 30 días.</p>
        ) : (
          <ul className="m-0 mt-3 list-none space-y-2.5 p-0">
            {top.map((p, i) => (
              <li key={p.productoId} className="flex items-center gap-3">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#f1f2f4] text-[12px] font-bold text-[#303030]">
                  {i + 1}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-bold text-[#303030]">
                    {p.titulo}
                  </span>
                  <span className="muted small">
                    {p.unidades} {p.unidades === 1 ? 'unidad' : 'unidades'} ·{' '}
                    {formatoSoles(p.ingresos)}
                    {p.margenUnitario != null && (
                      <>
                        {' '}· margen <b className="text-[#0d5926]">{formatoSoles(p.margenUnitario)}/u</b>
                      </>
                    )}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}

/* ==================== Nivel 3: Avanzado (tracking propio) ==================== */

function NivelAvanzado({ datos }: { datos: MetricasResumen }) {
  const curva = (datos.curvaDiaria ?? []).map((p) => ({
    ...p,
    dia: p.fecha.slice(5).replace('-', '/'),
  }));
  const conv = datos.conversion30d;
  const diasConVisitas = curva.filter((p) => p.visitas > 0).length;

  return (
    <>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="card" style={{ margin: 0 }}>
          <span className="muted small flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider">
            <Eye className="h-4 w-4 text-[#565d6d]" aria-hidden="true" />
            Visitas (30 días)
          </span>
          <p className="m-0 mt-2 text-[26px] font-extrabold tracking-tight text-[#303030]">
            {datos.visitas30d}
          </p>
          <p className="muted small m-0 mt-1">
            {diasConVisitas} {diasConVisitas === 1 ? 'día con' : 'días con'} movimiento · tracking propio
          </p>
        </div>

        <div className="card" style={{ margin: 0 }}>
          <span className="muted small flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider">
            <MousePointerClick className="h-4 w-4 text-[#0d5926]" aria-hidden="true" />
            Conversión visita → pedido
          </span>
          <p
            className={`m-0 mt-2 text-[26px] font-extrabold tracking-tight ${
              conv == null ? 'text-[#565d6d]' : 'text-[#0d5926]'
            }`}
          >
            {conv == null ? '—' : `${conv}%`}
          </p>
          <p className="muted small m-0 mt-1">
            {conv == null
              ? 'Sin visitas registradas todavía'
              : 'De cada 100 visitas, compran ' + conv}
          </p>
        </div>

        <div className="card" style={{ margin: 0 }}>
          <span className="muted small flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider">
            <Filter className="h-4 w-4 text-[#565d6d]" aria-hidden="true" />
            Pedidos (30 días)
          </span>
          <p className="m-0 mt-2 text-[26px] font-extrabold tracking-tight text-[#303030]">
            {curva.reduce((n, p) => n + p.pedidos, 0)}
          </p>
          <p className="muted small m-0 mt-1">Base del cálculo de conversión</p>
        </div>

        <div className="card" style={{ margin: 0 }}>
          <span className="muted small flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider">
            <ShoppingBag className="h-4 w-4 text-[#565d6d]" aria-hidden="true" />
            Ventas (30 días)
          </span>
          <p className="m-0 mt-2 text-[26px] font-extrabold tracking-tight text-[#303030]">
            {formatoSoles(curva.reduce((n, p) => n + p.ventas, 0))}
          </p>
          <p className="muted small m-0 mt-1">Suma de la curva diaria</p>
        </div>
      </div>

      <div className="card mt-3" style={{ marginBottom: 0 }}>
        <h3 className="m-0 text-[15px] font-bold">Visitas y ventas por día</h3>
        <p className="muted small m-0 mt-1">Últimos 30 días · naranja = visitas, verde = ventas S/.</p>
        <div style={{ height: 280 }} className="mt-2">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={curva} margin={{ top: 8, right: 8, bottom: 0, left: -8 }}>
              <defs>
                <linearGradient id="gVisitas" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#c96a2c" stopOpacity={0.35} />
                  <stop offset="100%" stopColor="#c96a2c" stopOpacity={0.05} />
                </linearGradient>
                <linearGradient id="gVentas" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#0d5926" stopOpacity={0.35} />
                  <stop offset="100%" stopColor="#0d5926" stopOpacity={0.05} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e8e8ed" vertical={false} />
              <XAxis
                dataKey="dia"
                tick={{ fontSize: 10, fill: '#565d6d' }}
                interval={4}
                minTickGap={12}
              />
              <YAxis
                yAxisId="visitas"
                tick={{ fontSize: 11, fill: '#565d6d' }}
                allowDecimals={false}
              />
              <YAxis yAxisId="ventas" orientation="right" hide />
              <Tooltip
                formatter={(v, nombre) =>
                  nombre === 'ventas' ? formatoSoles(Number(v ?? 0)) : `${v} visitas`
                }
                contentStyle={{ borderRadius: 10, border: '1px solid #e8e8ed', fontSize: 12 }}
              />
              <Area
                yAxisId="visitas"
                type="monotone"
                dataKey="visitas"
                name="visitas"
                stroke="#c96a2c"
                strokeWidth={2}
                fill="url(#gVisitas)"
              />
              <Area
                yAxisId="ventas"
                type="monotone"
                dataKey="ventas"
                name="ventas"
                stroke="#0d5926"
                strokeWidth={2}
                fill="url(#gVentas)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="card mt-3" style={{ marginBottom: 0 }}>
        <h3 className="m-0 text-[15px] font-bold">Detalle por día</h3>
        <p className="muted small m-0 mt-1">Últimos 7 días con movimiento (o los últimos 7).</p>
        <ul className="m-0 mt-3 list-none space-y-2 p-0">
          {curva
            .slice(-30)
            .filter((p) => p.visitas > 0 || p.pedidos > 0)
            .slice(-7)
            .reverse()
            .map((p) => (
              <li
                key={p.fecha}
                className="flex items-center justify-between gap-3 rounded-xl bg-[#f1f2f4] px-3.5 py-2.5"
              >
                <span className="text-[13px] font-bold text-[#303030]">{p.dia}</span>
                <span className="muted small">
                  {p.visitas} {p.visitas === 1 ? 'visita' : 'visitas'} · {p.pedidos}{' '}
                  {p.pedidos === 1 ? 'pedido' : 'pedidos'} · {formatoSoles(p.ventas)}
                </span>
              </li>
            ))}
          {curva.every((p) => p.visitas === 0 && p.pedidos === 0) && (
            <li className="muted">Sin movimiento en 30 días: comparte tu tienda para empezar a medir.</li>
          )}
        </ul>
      </div>

      <p className="muted small mt-3">
        Sin Google ni cookies: cada visita a tu tienda suma 1 al día. La conversión es
        pedidos ÷ visitas de los últimos 30 días.
      </p>
    </>
  );
}
