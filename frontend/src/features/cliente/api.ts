/** Sesión CUSTOMER por tienda (vitrina). Access en memoria + refresh en cookie. */

export interface SesionCliente {
  accessToken: string;
  clienteId: number;
  email: string;
  slug: string;
}

async function leerError(res: Response): Promise<string> {
  try {
    const data = await res.json();
    if (typeof data === 'string') return data;
    if (data?.mensaje) return String(data.mensaje);
    return `HTTP ${res.status}`;
  } catch {
    return `HTTP ${res.status}`;
  }
}

interface TokensCliente {
  accessToken: string;
  clienteId: number;
}

import { conEstado } from '../auth/api';

async function post<T>(url: string, cuerpo: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(cuerpo),
  });
  if (!res.ok) throw conEstado(res, await leerError(res));
  return (await res.json()) as T;
}

/** Crea la cuenta en el storefront e inicia sesión. */
export async function registrarCliente(input: {
  slug: string;
  nombre: string;
  email: string;
  password: string;
}): Promise<SesionCliente> {
  const t = await post<TokensCliente>('/auth/cliente/registro', {
    tiendaSlug: input.slug,
    nombre: input.nombre.trim(),
    email: input.email.trim(),
    password: input.password,
  });
  return { ...t, email: input.email.trim(), slug: input.slug };
}

/** Entra con email + contraseña de ESA tienda. */
export async function entrarCliente(input: {
  slug: string;
  email: string;
  password: string;
}): Promise<SesionCliente> {
  const t = await post<TokensCliente>('/auth/cliente/login', {
    tiendaSlug: input.slug,
    email: input.email.trim(),
    password: input.password,
  });
  return { ...t, email: input.email.trim(), slug: input.slug };
}

/** Rota el refresh (cookie). Devuelve sesión si la cookie sigue válida. */
export async function restaurarCliente(slug: string, email: string): Promise<SesionCliente | null> {
  try {
    const t = await post<TokensCliente>('/auth/cliente/refresh', {});
    return { ...t, email, slug };
  } catch {
    return null;
  }
}

/** Cierra la sesión (revoca el refresh). */
export async function salirCliente(): Promise<void> {
  try {
    await post<void>('/auth/cliente/logout', {});
  } catch {
    /* igual se limpia local */
  }
}

/* ---------- Mis pedidos (RF-STORE-02) ---------- */

export interface PedidoMio {
  id: number;
  numeroPedido: string;
  estado: string;
  total: number;
  realizadoEn: string | null;
  emailContacto?: string | null;
  telefonoContacto?: string | null;
  notasCliente?: string | null;
}

export interface ItemPedidoMio {
  productoTitulo: string;
  varianteTitulo: string | null;
  sku: string | null;
  cantidad: number;
  precioUnitario: number;
  precioTotal: number;
}

export interface DireccionEnvioMia {
  linea1: string | null;
  linea2: string | null;
  ciudad: string | null;
  departamento: string | null;
  codigoPostal: string | null;
  pais: string | null;
}

export interface DetallePedidoMio {
  id: number;
  numeroPedido: string;
  estado: string;
  realizadoEn: string | null;
  subtotal: number;
  descuentoTotal: number;
  impuestoTotal: number;
  envioTotal: number;
  total: number;
  emailContacto: string | null;
  telefonoContacto: string | null;
  notasCliente: string | null;
  items: ItemPedidoMio[];
  direccionEnvio: DireccionEnvioMia | null;
}

async function getConSesion<T>(s: SesionCliente, url: string): Promise<T> {
  return requestConSesion<T>(s, url, 'GET');
}

async function requestConSesion<T>(s: SesionCliente, url: string, metodo: string, cuerpo?: unknown): Promise<T> {
  const res = await fetch(url, {
    method: metodo,
    headers: {
      ...(cuerpo !== undefined ? { 'Content-Type': 'application/json' } : {}),
      Authorization: `Bearer ${s.accessToken}`,
      'X-Tienda-Slug': s.slug,
    },
    credentials: 'include',
    ...(cuerpo !== undefined ? { body: JSON.stringify(cuerpo) } : {}),
  });
  if (!res.ok) throw new Error(await leerError(res));
  return (await res.json()) as T;
}

/** Pedidos del customer en ESTA tienda (solo propios, back valida). */
export function misPedidos(s: SesionCliente): Promise<PedidoMio[]> {
  return getConSesion<PedidoMio[]>(s, `/api/storefront/${s.slug}/cuenta/pedidos`);
}

/** Detalle de un pedido propio: items, dirección y totales. */
export function detallePedido(s: SesionCliente, id: number): Promise<DetallePedidoMio> {
  return getConSesion<DetallePedidoMio>(s, `/api/storefront/${s.slug}/cuenta/pedidos/${id}`);
}

export interface PerfilCliente {
  nombre: string | null;
  apellido: string | null;
  telefono: string | null;
  aceptaMarketing: boolean;
}

/** Perfil del customer (nombre, teléfono) para el área de cliente. */
export function perfilCliente(s: SesionCliente): Promise<PerfilCliente> {
  return getConSesion<PerfilCliente>(s, `/api/storefront/${s.slug}/cuenta/perfil`);
}

/** Actualiza el perfil (PATCH parcial; el back valida tamaños). */
export function actualizarPerfil(
  s: SesionCliente,
  input: {
    nombre?: string | null;
    apellido?: string | null;
    telefono?: string | null;
    aceptaMarketing?: boolean | null;
  },
): Promise<PerfilCliente> {
  return requestConSesion<PerfilCliente>(s, `/api/storefront/${s.slug}/cuenta/perfil`, 'PATCH', input);
}

/** Etiqueta amigable para el estado crudo del back (`pagado` → `Pagado`). */
const ETIQUETAS_ESTADO: Record<string, string> = {
  pendiente: 'Pendiente',
  pagado: 'Pagado',
  en_preparacion: 'En preparación',
  enviado: 'Enviado',
  entregado: 'Entregado',
  cancelado: 'Cancelado',
  reembolsado: 'Reembolsado',
};

export function etiquetaEstadoPedido(estado: string | null | undefined): string {
  const crudo = (estado ?? '').trim().toLowerCase();
  if (ETIQUETAS_ESTADO[crudo]) return ETIQUETAS_ESTADO[crudo];
  if (!crudo) return 'Pendiente';
  return crudo.charAt(0).toUpperCase() + crudo.slice(1);
}
