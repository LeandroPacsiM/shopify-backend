/** Informes y estadísticas del dueño (RF-MET-01, Fase 1 Nivel 1). */

export interface TopProductoTienda {
  productoId: number;
  titulo: string;
  unidades: number;
  ingresos: number;
  /** Margen unitario promedio (null si ninguna línea trae costo). */
  margenUnitario: number | null;
}

export interface AlertaStockTienda {
  varianteId: number;
  sku: string;
  productoTitulo: string;
  vendible: number;
}

export interface MetricasResumen {
  ventasHoy: number;
  ventas7d: number;
  ventas30d: number;
  pedidosHoy: number;
  pedidosPorEstado: Record<string, number>;
  ticketPromedio30d: number;
  clientesTotal: number;
  clientesNuevos30d: number;
  topProductos: TopProductoTienda[];
  stockBajo: AlertaStockTienda[];
  /** ---- Nivel 2 (Fase 2) ---- */
  margenBruto30d: number;
  margenPorcentaje30d: number | null;
  igvCobrado30d: number;
  ventasMesAnterior: number;
  variacionVentasPct: number | null;
  lineasSinCosto30d: number;
  /** ---- Nivel 3 (Fase 3, tracking propio) ---- */
  visitas30d: number;
  conversion30d: number | null;
  curvaDiaria: PuntoCurva[];
}

export interface PuntoCurva {
  fecha: string;
  visitas: number;
  ventas: number;
  pedidos: number;
}

async function leerError(res: Response): Promise<string> {
  try {
    const data = await res.json();
    if (typeof data === 'string') return data;
    if (data?.mensaje) return String(data.mensaje);
    if (data?.detail) return String(data.detail);
    if (data?.message) return String(data.message);
    return `HTTP ${res.status}`;
  } catch {
    return `HTTP ${res.status}`;
  }
}

/** Resumen Nivel 1 de ESTA tienda. */
export async function resumenMetricas(accessToken: string, slug: string): Promise<MetricasResumen> {
  const res = await fetch('/api/tienda/metricas/resumen', {
    headers: { Authorization: `Bearer ${accessToken}`, 'X-Tienda-Slug': slug },
    credentials: 'include',
  });
  if (!res.ok) throw new Error(await leerError(res));
  return (await res.json()) as MetricasResumen;
}

const ETIQUETAS_ESTADO: Record<string, string> = {
  pendiente: 'Pendientes',
  pagado: 'Pagados',
  en_preparacion: 'En preparación',
  enviado: 'Enviados',
  entregado: 'Entregados',
  cancelado: 'Cancelados',
  reembolsado: 'Reembolsados',
};

export function etiquetaEstadoMetrica(estado: string): string {
  const crudo = (estado ?? '').trim().toLowerCase();
  if (ETIQUETAS_ESTADO[crudo]) return ETIQUETAS_ESTADO[crudo];
  if (!crudo) return estado;
  return crudo.charAt(0).toUpperCase() + crudo.slice(1);
}

export function formatoSoles(valor: number): string {
  return new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN' }).format(valor ?? 0);
}
