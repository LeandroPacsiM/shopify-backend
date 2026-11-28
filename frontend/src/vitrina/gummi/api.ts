import type {
  CarritoVitrina,
  CardProducto,
  ColeccionVitrina,
  DetalleProducto,
  VitrinaTienda,
} from './tipos';
import { mezclarTema } from './tema';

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

async function get<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(await leerError(res));
  return (await res.json()) as T;
}

/** Ficha pública de la tienda (nombre, estilo, tema). Tema siempre mezclado;
 * además expone el crudo para plantillas con otro esquema (Índice). */
export async function obtenerTiendaPublica(slug: string): Promise<VitrinaTienda> {
  const cruda = await get<
    Omit<VitrinaTienda, 'tema' | 'temaCrudo'> & { tema: unknown }
  >(`/api/storefront/${slug}/tienda`);
  return { ...cruda, tema: mezclarTema(cruda.tema), temaCrudo: cruda.tema };
}

/** Productos activos con precio desde. */
export function listarProductos(slug: string, q?: string): Promise<CardProducto[]> {
  const params = q?.trim() ? `?q=${encodeURIComponent(q.trim())}` : '';
  return get<CardProducto[]>(`/api/storefront/${slug}/productos${params}`);
}

/** Productos de una colección. */
export const productosDeColeccion = (slug: string, coleccion: string) =>
  get<CardProducto[]>(`/api/storefront/${slug}/colecciones/${coleccion}/productos`);

/** Ficha con variantes activas. */
export const detalleProducto = (slug: string, producto: string) =>
  get<DetalleProducto>(`/api/storefront/${slug}/productos/${producto}`);

/** Colecciones activas. */
export const listarColecciones = (slug: string) =>
  get<ColeccionVitrina[]>(`/api/storefront/${slug}/colecciones`);

const CLAVE_CARRITO = (slug: string) => `carrito-${slug}`;

function tokenGuardado(slug: string): string | null {
  try {
    return localStorage.getItem(CLAVE_CARRITO(slug));
  } catch {
    return null;
  }
}

function guardarToken(slug: string, token: string): void {
  try {
    localStorage.setItem(CLAVE_CARRITO(slug), token);
  } catch {
    /* sin almacenamiento: el carrito vive solo en memoria */
  }
}

/** Recupera o crea el carrito (persiste el token por tienda). */
export async function obtenerCarrito(slug: string): Promise<CarritoVitrina> {
  const token = tokenGuardado(slug);
  const res = await fetch(`/api/storefront/${slug}/carrito`, {
    method: 'POST',
    headers: token ? { 'X-Carrito-Token': token } : {},
  });
  if (!res.ok) throw new Error(await leerError(res));
  const carrito = (await res.json()) as CarritoVitrina;
  guardarToken(slug, carrito.token);
  return carrito;
}

/** Agrega una variante con precio vigente. */
export async function agregarAlCarrito(
  slug: string,
  varianteId: number,
  cantidad: number,
): Promise<CarritoVitrina> {
  const previo = await obtenerCarrito(slug);
  const res = await fetch(`/api/storefront/${slug}/carrito/lineas`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Carrito-Token': previo.token },
    body: JSON.stringify({ varianteId, cantidad }),
  });
  if (!res.ok) throw new Error(await leerError(res));
  return (await res.json()) as CarritoVitrina;
}

export function contarUnidades(carrito: CarritoVitrina | null): number {
  if (!carrito) return 0;
  return carrito.lineas.reduce((n, l) => n + l.cantidad, 0);
}

/** Cambia la cantidad de una línea (precio vigente). */
export async function cambiarCantidad(
  slug: string,
  varianteId: number,
  cantidad: number,
): Promise<CarritoVitrina> {
  const previo = await obtenerCarrito(slug);
  const res = await fetch(`/api/storefront/${slug}/carrito/lineas/${varianteId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', 'X-Carrito-Token': previo.token },
    body: JSON.stringify({ cantidad }),
  });
  if (!res.ok) throw new Error(await leerError(res));
  return (await res.json()) as CarritoVitrina;
}

/** Quita una línea de la bolsa. */
export async function quitarLinea(slug: string, varianteId: number): Promise<CarritoVitrina> {
  const previo = await obtenerCarrito(slug);
  const res = await fetch(`/api/storefront/${slug}/carrito/lineas/${varianteId}`, {
    method: 'DELETE',
    headers: { 'X-Carrito-Token': previo.token },
  });
  if (!res.ok) throw new Error(await leerError(res));
  return (await res.json()) as CarritoVitrina;
}

/** Tema del editor (staff de la tienda; GET lo lee cualquiera). */
export async function obtenerTema(
  accessToken: string,
  slug: string,
): Promise<{ templateId: string; config: string }> {
  const res = await fetch('/api/tienda/tienda/tema', {
    headers: { Authorization: `Bearer ${accessToken}`, 'X-Tienda-Slug': slug },
    credentials: 'include',
  });
  if (!res.ok) throw new Error(await leerError(res));
  const data = (await res.json()) as { templateId: string; temaConfig: string };
  return { templateId: data.templateId, config: data.temaConfig ?? '{}' };
}

/** Guarda el tema (solo owner). Si cambia la plantilla, se envía también. */
export async function guardarTema(
  accessToken: string,
  slug: string,
  config: string,
  templateId?: string,
): Promise<void> {
  const res = await fetch('/api/tienda/tienda/tema', {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
      'X-Tienda-Slug': slug,
    },
    credentials: 'include',
    body: JSON.stringify(templateId ? { config, templateId } : { config }),
  });
  if (!res.ok) throw new Error(await leerError(res));
}

/** Sube (o reemplaza) la imagen de un espacio de la plantilla (V39).
 * Solo archivos: el back verifica bytes mágicos y devuelve la URL servida. */
export async function subirImagenTema(
  accessToken: string,
  slug: string,
  clave: string,
  archivo: File,
): Promise<string> {
  const fd = new FormData();
  fd.append('archivo', archivo);
  const res = await fetch(`/api/tienda/tienda/imagenes/${clave}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${accessToken}`, 'X-Tienda-Slug': slug },
    credentials: 'include',
    body: fd,
  });
  if (!res.ok) throw new Error(await leerError(res));
  const data = (await res.json()) as { clave: string; url: string };
  return `${data.url}`;
}

/** Quita la imagen del espacio: la plantilla vuelve a mostrarse. */
export async function quitarImagenTema(
  accessToken: string,
  slug: string,
  clave: string,
): Promise<void> {
  const res = await fetch(`/api/tienda/tienda/imagenes/${clave}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${accessToken}`, 'X-Tienda-Slug': slug },
    credentials: 'include',
  });
  if (!res.ok) throw new Error(await leerError(res));
}
