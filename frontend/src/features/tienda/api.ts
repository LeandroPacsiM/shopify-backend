import { slugActivo } from '../equipo/api';

export interface TiendaDetalle {
  id: number;
  nombre: string;
  slug: string;
  descripcion: string | null;
  activa: boolean;
  logoUrl: string | null;
  bannerUrl: string | null;
  colorPrincipal: string | null;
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

/** Lee la tienda activa (cualquier miembro). Exige slug fijado en Mis tiendas. */
export async function obtenerTienda(accessToken: string): Promise<TiendaDetalle> {
  const slug = slugActivo();
  if (!slug) throw new Error('Elige primero tu tienda en Mis tiendas.');
  const res = await fetch('/api/tienda/tienda', {
    headers: { Authorization: `Bearer ${accessToken}`, 'X-Tienda-Slug': slug },
    credentials: 'include',
  });
  if (!res.ok) throw new Error(await leerError(res));
  return (await res.json()) as TiendaDetalle;
}

/** Edita nombre/descripción/estilo (solo owner; el slug no cambia). */
export async function actualizarTienda(
  accessToken: string,
  input: {
    nombre?: string;
    descripcion?: string | null;
    logoUrl?: string | null;
    bannerUrl?: string | null;
    colorPrincipal?: string;
  },
): Promise<TiendaDetalle> {
  const slug = slugActivo();
  if (!slug) throw new Error('Elige primero tu tienda en Mis tiendas.');
  const res = await fetch('/api/tienda/tienda', {
    method: 'PATCH',
    headers: conTienda(accessToken, slug),
    credentials: 'include',
    body: JSON.stringify(input),
  });
  if (!res.ok) throw new Error(await leerError(res));
  return (await res.json()) as TiendaDetalle;
}
