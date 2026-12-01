export interface Invitacion {
  id: number;
  tiendaId: number;
  tiendaSlug: string;
  tiendaNombre: string;
  email: string;
  estado: 'pendiente' | 'aceptada' | 'rechazada' | 'revocada';
  creadoEn: string;
  creadaPorEmail: string | null;
}

export interface InvitacionCreada {
  id: number;
  email: string;
  estado: string;
  token: string;
  aceptarUrl: string;
}

export interface Miembro {
  usuarioId: number;
  email: string;
  rol: string;
  nombre: string | null;
  totpHabilitado: boolean;
}

/** Etiqueta visible del rol de tienda (el backend manda `store_owner`/`admin`/`staff`). */
export function etiquetaRolTienda(rol: string): string {
  if (rol === 'store_owner') return 'Propietario';
  if (rol === 'staff') return 'Staff';
  return rol;
}

const CLAVE_SLUG = 'tiendaSlug';

export function slugActivo(): string | null {
  try {
    return localStorage.getItem(CLAVE_SLUG);
  } catch {
    return null;
  }
}

export function fijarSlugActivo(slug: string): void {
  try {
    localStorage.setItem(CLAVE_SLUG, slug.trim().toLowerCase());
  } catch {
    /* sin almacenamiento: se pide el slug igual */
  }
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
    'Content-Type': 'application/json',
    Authorization: `Bearer ${accessToken}`,
    'X-Tienda-Slug': slug,
  };
}

export async function invitar(
  accessToken: string,
  slug: string,
  email: string,
): Promise<InvitacionCreada> {
  const res = await fetch('/api/tienda/invitaciones', {
    method: 'POST',
    headers: conTienda(accessToken, slug),
    credentials: 'include',
    body: JSON.stringify({ email: email.trim() }),
  });
  if (!res.ok) throw new Error(await leerError(res));
  return (await res.json()) as InvitacionCreada;
}

export async function invitacionesEnviadas(
  accessToken: string,
  slug: string,
): Promise<Invitacion[]> {
  const res = await fetch('/api/tienda/invitaciones', {
    headers: { Authorization: `Bearer ${accessToken}`, 'X-Tienda-Slug': slug },
    credentials: 'include',
  });
  if (!res.ok) throw new Error(await leerError(res));
  return (await res.json()) as Invitacion[];
}

export async function revocarInvitacion(
  accessToken: string,
  slug: string,
  id: number,
): Promise<void> {
  const res = await fetch(`/api/tienda/invitaciones/${id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${accessToken}`, 'X-Tienda-Slug': slug },
    credentials: 'include',
  });
  if (!res.ok) throw new Error(await leerError(res));
}

export async function recibidas(accessToken: string): Promise<Invitacion[]> {
  const res = await fetch('/auth/invitaciones/recibidas', {
    headers: { Authorization: `Bearer ${accessToken}` },
    credentials: 'include',
  });
  if (!res.ok) throw new Error(await leerError(res));
  return (await res.json()) as Invitacion[];
}

export async function aceptarInvitacion(accessToken: string, id: number): Promise<Invitacion> {
  const res = await fetch(`/auth/invitaciones/${id}/aceptar`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${accessToken}` },
    credentials: 'include',
  });
  if (!res.ok) throw new Error(await leerError(res));
  return (await res.json()) as Invitacion;
}

export async function rechazarInvitacion(accessToken: string, id: number): Promise<Invitacion> {
  const res = await fetch(`/auth/invitaciones/${id}/rechazar`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${accessToken}` },
    credentials: 'include',
  });
  if (!res.ok) throw new Error(await leerError(res));
  return (await res.json()) as Invitacion;
}

/** Miembros con rol y 2FA (solo el owner los ve). */
export async function listarMiembros(accessToken: string, slug: string): Promise<Miembro[]> {
  const res = await fetch('/api/tienda/usuarios', {
    headers: { Authorization: `Bearer ${accessToken}`, 'X-Tienda-Slug': slug },
    credentials: 'include',
  });
  if (!res.ok) throw new Error(await leerError(res));
  return (await res.json()) as Miembro[];
}

/** Resetea el 2FA de un staff (owner). El miembro re-enrola al entrar. */
export async function resetear2FA(
  accessToken: string,
  slug: string,
  usuarioId: number,
): Promise<void> {
  const res = await fetch(`/api/tienda/usuarios/${usuarioId}/2fa/reset`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${accessToken}`, 'X-Tienda-Slug': slug },
    credentials: 'include',
  });
  if (!res.ok) throw new Error(await leerError(res));
}

/** Transfiere la propiedad a otro miembro (atómica; tú bajas a staff). */
export async function transferirPropiedad(
  accessToken: string,
  slug: string,
  nuevoOwnerId: number,
): Promise<void> {
  const res = await fetch('/api/tienda/tienda/propietario', {
    method: 'PATCH',
    headers: conTienda(accessToken, slug),
    credentials: 'include',
    body: JSON.stringify({ nuevoOwnerId }),
  });
  if (!res.ok) throw new Error(await leerError(res));
}
