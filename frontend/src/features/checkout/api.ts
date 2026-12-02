import type { SesionCliente } from '../cliente/api';

/** Checkout aislado (`/checkout/:slug`): superficie propia sin chrome de tienda. */

export interface MetodoEnvio {
  id: number;
  nombre: string;
  descripcion: string | null;
  precio: number;
}

export interface Direccion {
  id: number;
  linea1: string;
  ciudad: string | null;
  pais: string | null;
  esPrincipal: boolean;
}

export interface Checkout {
  id: number;
  estado: string;
  subtotal: number;
  descuentoTotal: number;
  impuestoTotal: number;
  envioTotal: number;
  total: number;
  expiraEn: string;
  emailContacto: string | null;
  telefonoContacto: string | null;
  notasCliente: string | null;
}

export interface PedidoConfirmado {
  id: number;
  numeroPedido: string;
  estado: string;
  total: number;
  emailContacto: string | null;
  telefonoContacto: string | null;
  notasCliente: string | null;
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

/** Métodos de envío activos (público, sin auth). */
export async function listarMetodosEnvio(slug: string): Promise<MetodoEnvio[]> {
  const res = await fetch(`/api/storefront/${slug}/envios`);
  if (!res.ok) throw new Error(await leerError(res));
  return (await res.json()) as MetodoEnvio[];
}

function conCliente(s: SesionCliente, metodo: string, cuerpo?: unknown) {
  return {
    method: metodo,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${s.accessToken}`,
      'X-Tienda-Slug': s.slug,
    },
    credentials: 'include' as const,
    body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
  };
}

async function llamar<T>(s: SesionCliente, path: string, metodo: string, cuerpo?: unknown): Promise<T> {
  const res = await fetch(path, conCliente(s, metodo, cuerpo));
  if (!res.ok) throw new Error(await leerError(res));
  return (await res.json()) as T;
}

/** Direcciones de la cuenta en esta tienda. */
export const listarDirecciones = (s: SesionCliente) =>
  llamar<Direccion[]>(s, `/api/storefront/${s.slug}/cuenta/direcciones`, 'GET');

/** Crea una dirección de la cuenta. */
export function crearDireccion(
  s: SesionCliente,
  input: {
    linea1: string;
    linea2?: string;
    ciudad?: string;
    departamento?: string;
    codigoPostal?: string;
    pais?: string;
  },
) {
  return llamar<Direccion>(s, `/api/storefront/${s.slug}/cuenta/direcciones`, 'POST', {
    ...input,
    esPrincipal: false,
  });
}

/** Elimina una dirección de la cuenta (204; 404 si no es propia). */
export async function borrarDireccion(s: SesionCliente, id: number): Promise<void> {
  const res = await fetch(
    `/api/storefront/${s.slug}/cuenta/direcciones/${id}`,
    conCliente(s, 'DELETE'),
  );
  if (!res.ok) throw new Error(await leerError(res));
}

export interface CrearOrdenInput {
  carritoToken: string;
  direccionEnvioId: number;
  direccionFacturacionId?: number | null;
  /** Envío opcional: null = sin método, sin costo (el dueño coordina). */
  metodoEnvioId?: number | null;
  codigoDescuento?: string | null;
  emailContacto?: string | null;
  telefonoContacto?: string | null;
  notasCliente?: string | null;
}

/** Crea el checkout congelando totales (requiere CUSTOMER + tienda activa). */
export function crearOrden(s: SesionCliente, input: CrearOrdenInput): Promise<Checkout> {
  return llamar<Checkout>(s, '/api/checkout/orden', 'POST', {
    ...input,
    direccionFacturacionId: input.direccionFacturacionId ?? null,
    codigoDescuento: input.codigoDescuento?.trim() || null,
    emailContacto: input.emailContacto?.trim() || null,
    telefonoContacto: input.telefonoContacto?.trim() || null,
    notasCliente: input.notasCliente?.trim() || null,
  });
}

/** Confirma (mock: pago simulado; stripe: pedido PENDIENTE hasta el webhook). */
export function confirmarOrden(s: SesionCliente, checkoutId: number): Promise<PedidoConfirmado> {
  return llamar<PedidoConfirmado>(s, `/api/checkout/${checkoutId}/confirmar`, 'POST', {});
}

export interface ConfigPago {
  proveedor: string;
  clavePublica: string | null;
}

/** Qué pasarela usa la tienda (público; la clave pública es publicable). */
export async function configPago(slug: string): Promise<ConfigPago> {
  const res = await fetch(`/api/storefront/${slug}/pagos/config`);
  if (!res.ok) throw new Error(await leerError(res));
  return (await res.json()) as ConfigPago;
}

export interface IntentoPago {
  id: number;
  estado: string;
  monto: number;
  transaccionExternaId: string;
  secretoCliente: string | null;
}

/** Crea un intento de cobro por el saldo (requiere CUSTOMER). */
export function crearIntentoPago(
  s: SesionCliente,
  pedidoId: number,
  pasarela: string,
): Promise<IntentoPago> {
  return llamar<IntentoPago>(s, `/api/checkout/pedidos/${pedidoId}/pagos`, 'POST', {
    pasarela,
    idempotencia: crypto.randomUUID(),
  });
}

/** S/ con formato peruano. */
export function formatoPrecio(valor: number): string {
  return new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN' }).format(valor);
}
