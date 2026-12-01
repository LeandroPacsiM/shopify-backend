export interface DashboardKpis {
  storeownersActivos: number;
  tiendasActivas: number;
  mrr: number;
  nuevasSuscripciones30d: number;
}

export interface StoreownerRow {
  tiendaId: number;
  tiendaNombre: string;
  slug: string;
  storeownerNombre: string;
  storeownerApellido: string;
  storeownerEmail: string;
  planTier: string;
  estadoSuscripcion: string;
  fechaAlta: string | null;
  mrr: number;
}

export interface FichaStoreowner {
  tiendaId: number;
  tiendaNombre: string;
  slug: string;
  activa: boolean;
  storeownerUsuarioId: number | null;
  storeownerNombre: string;
  storeownerApellido: string;
  storeownerEmail: string;
  planTier: string;
  estadoSuscripcion: string;
  fechaAlta: string | null;
  mrr: number;
  proximaRenovacion: string | null;
  stripeCustomerId: string | null;
}

export interface Plan {
  id: number;
  codigo: string;
  nombre: string;
  precioMensual: number;
  precioAnual: number;
  limiteProductos: number | null;
  limiteStaff: number | null;
  almacenamientoGb: number | null;
  features: string | null;
  activo: boolean;
  orden: number;
}

export interface PlatformChatConversacion {
  id: number;
  tiendaId: number;
  tiendaNombre: string;
  tiendaSlug: string;
  storeownerUsuarioId: number;
  storeownerNombre: string;
  storeownerEmail: string;
  ultimoMensaje: string | null;
  noLeidos: number;
  actualizadoEn: string;
}

export interface PlatformChatMensaje {
  id: number;
  autorTipo: string;
  autorId: number;
  texto: string | null;
  tieneImagen: boolean;
  imagenMime: string | null;
  creadoEn: string;
  _imgUrl?: string;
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

function headers(token: string) {
  return { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };
}

export async function dashboard(token: string): Promise<DashboardKpis> {
  const res = await fetch('/api/ops/dashboard', { headers: headers(token), credentials: 'include' });
  if (!res.ok) throw new Error(await leerError(res));
  return (await res.json()) as DashboardKpis;
}

export async function listarStoreowners(token: string, plan?: string, estado?: string, q?: string): Promise<StoreownerRow[]> {
  const params = new URLSearchParams();
  if (plan) params.set('plan', plan);
  if (estado) params.set('estado', estado);
  if (q) params.set('q', q);
  const res = await fetch(`/api/ops/storeowners?${params.toString()}`, { headers: headers(token), credentials: 'include' });
  if (!res.ok) throw new Error(await leerError(res));
  return (await res.json()) as StoreownerRow[];
}

export async function fichaStoreowner(token: string, tiendaId: number): Promise<FichaStoreowner> {
  const res = await fetch(`/api/ops/storeowners/${tiendaId}/ficha`, { headers: headers(token), credentials: 'include' });
  if (!res.ok) throw new Error(await leerError(res));
  return (await res.json()) as FichaStoreowner;
}

export async function listarPlanes(token: string): Promise<Plan[]> {
  const res = await fetch('/api/ops/planes', { headers: headers(token), credentials: 'include' });
  if (!res.ok) throw new Error(await leerError(res));
  return (await res.json()) as Plan[];
}

export async function actualizarPlan(token: string, id: number, body: Partial<Plan>): Promise<Plan> {
  const res = await fetch(`/api/ops/planes/${id}`, {
    method: 'PATCH',
    headers: headers(token),
    credentials: 'include',
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(await leerError(res));
  return (await res.json()) as Plan;
}

export async function listarConversaciones(token: string): Promise<PlatformChatConversacion[]> {
  const res = await fetch('/api/ops/chat/conversaciones', { headers: headers(token), credentials: 'include' });
  if (!res.ok) throw new Error(await leerError(res));
  return (await res.json()) as PlatformChatConversacion[];
}

export async function listarMensajes(token: string, conversacionId: number): Promise<PlatformChatMensaje[]> {
  const res = await fetch(`/api/ops/chat/conversaciones/${conversacionId}/mensajes`, { headers: headers(token), credentials: 'include' });
  if (!res.ok) throw new Error(await leerError(res));
  return (await res.json()) as PlatformChatMensaje[];
}

export async function enviarMensaje(token: string, tiendaId: number, storeownerUsuarioId: number, body: { texto?: string; imagenBase64?: string; imagenMime?: string }): Promise<PlatformChatMensaje> {
  const res = await fetch(`/api/ops/chat/conversaciones/${tiendaId}/storeowner/${storeownerUsuarioId}/mensajes`, {
    method: 'POST',
    headers: headers(token),
    credentials: 'include',
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(await leerError(res));
  return (await res.json()) as PlatformChatMensaje;
}

export async function marcarLeidos(token: string, conversacionId: number): Promise<void> {
  await fetch(`/api/ops/chat/conversaciones/${conversacionId}/leer`, {
    method: 'POST',
    headers: headers(token),
    credentials: 'include',
  });
}

export function urlImagenMensaje(mensajeId: number): string {
  return `/api/ops/chat/mensajes/${mensajeId}/imagen`;
}