import { slugActivo } from '../equipo/api';

export interface Coleccion {
  id: number;
  titulo: string;
  slug: string;
  descripcion: string | null;
  activo: boolean;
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

function conTienda(accessToken: string, metodo: string, cuerpo?: unknown) {
  const slug = slugActivo();
  if (!slug) throw new Error('Elige primero tu tienda en Mis tiendas.');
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
  const res = await fetch(ruta, conTienda(accessToken, metodo, cuerpo));
  if (!res.ok) throw new Error(await leerError(res));
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

/** Lista colecciones de la tienda. */
export const listarColecciones = (t: string) =>
  llamar<Coleccion[]>(t, 'GET', '/api/tienda/colecciones');

export const crearColeccion = (t: string, input: { titulo: string; slug: string; descripcion?: string }) =>
  llamar<Coleccion>(t, 'POST', '/api/tienda/colecciones', input);

export const editarColeccion = (t: string, id: number, input: { titulo?: string; descripcion?: string | null; activo?: boolean }) =>
  llamar<Coleccion>(t, 'PATCH', `/api/tienda/colecciones/${id}`, input);

export const asignarProducto = (t: string, id: number, input: { productoId: number; posicion: number }) =>
  llamar<void>(t, 'POST', `/api/tienda/colecciones/${id}/productos`, input);

export const quitarProducto = (t: string, id: number, productoId: number) =>
  llamar<void>(t, 'DELETE', `/api/tienda/colecciones/${id}/productos/${productoId}`);
