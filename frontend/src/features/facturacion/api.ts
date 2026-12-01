import { slugActivo } from '../equipo/api';

export interface Suscripcion {
  plan: 'mensual' | 'anual';
  estado: 'pendiente' | 'activa' | 'vencida' | 'cancelada';
  periodoFin: string | null;
  clientSecret: string | null;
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

function conTienda(accessToken: string, metodo: string, slug: string, cuerpo?: unknown) {
  return {
    method: metodo,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
      'X-Tienda-Slug': slug,
    },
    credentials: 'include' as const,
    body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
  };
}

async function llamar<T>(accessToken: string, metodo: string, ruta: string, cuerpo?: unknown): Promise<T> {
  const slug = slugActivo();
  if (!slug) throw new Error('Elige primero tu tienda en Mis tiendas.');
  const res = await fetch(ruta, conTienda(accessToken, metodo, slug, cuerpo));
  if (!res.ok) throw new Error(await leerError(res));
  return (await res.json()) as T;
}

/** Suscripción actual de la tienda activa. */
export function verSuscripcion(accessToken: string): Promise<Suscripcion> {
  const slug = slugActivo();
  if (!slug) return Promise.reject(new Error('Elige primero tu tienda en Mis tiendas.'));
  return fetch('/api/tienda/facturacion', {
    headers: { Authorization: `Bearer ${accessToken}`, 'X-Tienda-Slug': slug },
    credentials: 'include',
  }).then(async (res) => {
    if (!res.ok) throw new Error(await leerError(res));
    return (await res.json()) as Suscripcion;
  });
}

/** Crea o cambia el plan (queda pendiente hasta el primer pago). */
export const suscribir = (t: string, plan: 'mensual' | 'anual') =>
  llamar<Suscripcion>(t, 'POST', '/api/tienda/facturacion/suscribir', { plan });

/** Cancela la suscripción (la tienda se congela al confirmarse). */
export const cancelarSuscripcion = (t: string) =>
  llamar<Suscripcion>(t, 'POST', '/api/tienda/facturacion/cancelar');

export function etiquetaEstado(estado: Suscripcion['estado']): string {
  switch (estado) {
    case 'activa': return 'Activa';
    case 'pendiente': return 'Pendiente de pago';
    case 'vencida': return 'Vencida (congelada)';
    case 'cancelada': return 'Cancelada (congelada)';
  }
}
