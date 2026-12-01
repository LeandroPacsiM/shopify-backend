/** Pedidos de la tienda (RF-ADMIN-03): listar, cancelar y archivar.
 * Requiere sesión staff del dueño + tienda activa (X-Tienda-Slug). */

import { etiquetaEstadoPedido } from '../cliente/api';

export { etiquetaEstadoPedido };

export interface PedidoTienda {
  id: number;
  numeroPedido: string;
  estado: string;
  total: number;
  realizadoEn: string | null;
  emailContacto?: string | null;
  telefonoContacto?: string | null;
  notasCliente?: string | null;
}

export interface PaginaPedidos {
  content: PedidoTienda[];
  totalElements: number;
  totalPages: number;
  number: number;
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

function conTienda(accessToken: string, slug: string): Record<string, string> {
  return {
    Authorization: `Bearer ${accessToken}`,
    'X-Tienda-Slug': slug,
  };
}

/** Página de pedidos, opcionalmente filtrada por estado. */
export async function listarPedidos(
  accessToken: string,
  slug: string,
  filtro: { estado?: string | null; page?: number; size?: number } = {},
): Promise<PaginaPedidos> {
  const q = new URLSearchParams();
  if (filtro.estado) q.set('estado', filtro.estado);
  if (filtro.page != null) q.set('page', String(filtro.page));
  if (filtro.size != null) q.set('size', String(filtro.size));
  const res = await fetch(`/api/tienda/pedidos?${q.toString()}`, {
    headers: conTienda(accessToken, slug),
    credentials: 'include',
  });
  if (!res.ok) throw new Error(await leerError(res));
  return (await res.json()) as PaginaPedidos;
}

/** Cancela (solo pendiente/pagado sin despacho; el pagado exige reembolso). */
export async function cancelarPedido(
  accessToken: string,
  slug: string,
  id: number,
): Promise<PedidoTienda> {
  const res = await fetch(`/api/tienda/pedidos/${id}/cancelar`, {
    method: 'PATCH',
    headers: conTienda(accessToken, slug),
    credentials: 'include',
  });
  if (!res.ok) throw new Error(await leerError(res));
  return (await res.json()) as PedidoTienda;
}

/** Archiva o desarchiva (organiza el panel sin borrar historia). */
export async function archivarPedido(
  accessToken: string,
  slug: string,
  id: number,
  archivar: boolean,
): Promise<PedidoTienda> {
  const res = await fetch(`/api/tienda/pedidos/${id}/${archivar ? 'archivar' : 'desarchivar'}`, {
    method: 'PATCH',
    headers: conTienda(accessToken, slug),
    credentials: 'include',
  });
  if (!res.ok) throw new Error(await leerError(res));
  return (await res.json()) as PedidoTienda;
}

/** Colores de badge por estado (paleta Guía, sin verde Shopify). */
export function claseEstadoAdmin(estado: string): string {
  switch (estado.trim().toLowerCase()) {
    case 'pagado':
      return 'bg-[#e7f3ec] text-[#0d5926]';
    case 'pendiente':
      return 'bg-[#fdf3e0] text-[#8a6116]';
    case 'en_preparacion':
      return 'bg-[#eef1fb] text-[#3d4da1]';
    case 'enviado':
    case 'entregado':
      return 'bg-[#e3f0f7] text-[#0b5e8a]';
    case 'cancelado':
    case 'reembolsado':
      return 'bg-[#fbe9e7] text-[#a33a2a]';
    default:
      return 'bg-[#f1f2f4] text-[#565d6d]';
  }
}
