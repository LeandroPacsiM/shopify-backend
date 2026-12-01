import { slugActivo } from '../equipo/api';

export interface Producto {
  id: number;
  titulo: string;
  slug: string;
  estado: 'borrador' | 'activo' | 'archivado';
  /** Vendible total (suma de variantes con tope); null = sin variantes o
   * todas sin seguimiento. 0 = agotado (solo en el listado). */
  inventario?: number | null;
}

export interface Variante {
  id: number;
  sku: string;
  precio: number;
  /** Costo para margen (Nivel 2); null = por definir. */
  costo?: number | null;
  activo: boolean;
  /** BORRADOR = nueva, no comprable hasta Publicar (V37). */
  estado: string;
  skuPublicado: string | null;
  precioPublicado: number | null;
  costoPublicado?: number | null;
  activoPublicado: boolean | null;
}

export interface Imagen {
  id: number;
  url: string;
  textoAlt: string | null;
  posicion: number;
  /** Variante del borrador (V34b); null = general (todas). */
  varianteId: number | null;
  /** Portada del borrador (V35). */
  esPortada: boolean;
  /** Variante vigente en tienda (V36; lo pendiente espera a Publicar). */
  variantePublicadaId: number | null;
  /** Portada vigente en tienda (V36). */
  portadaPublicada: boolean;
  /** BORRADOR = invisible en tienda hasta Publicar (V36). */
  estado: string;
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

export interface ProductoAdmin extends Producto {
  descripcion: string | null;
  /** Valores vigentes en tienda (V37); título/descripción son el borrador. */
  tituloPublicado: string;
  descripcionPublicada: string | null;
}

async function llamar<T>(accessToken: string, metodo: string, ruta: string, cuerpo?: unknown): Promise<T> {
  const slug = slugActivo();
  if (!slug) throw new Error('Elige primero tu tienda en Mis tiendas.');
  const res = await fetch(ruta, conTienda(accessToken, metodo, slug, cuerpo));
  if (!res.ok) throw new Error(await leerError(res));
  // 204 o 200 vacío (p. ej. Publicar cambios): no hay JSON que leer.
  const texto = await res.text();
  return (texto ? JSON.parse(texto) : undefined) as T;
}

/** Lista por estado (default: activos). */
export function listarProductos(accessToken: string, estado = 'activo'): Promise<Producto[]> {
  const slug = slugActivo();
  if (!slug) return Promise.reject(new Error('Elige primero tu tienda en Mis tiendas.'));
  return fetch(`/api/tienda/productos?estado=${estado}`, {
    headers: { Authorization: `Bearer ${accessToken}`, 'X-Tienda-Slug': slug },
    credentials: 'include',
  }).then(async (res) => {
    if (!res.ok) throw new Error(await leerError(res));
    return (await res.json()) as Producto[];
  });
}

export const crearProducto = (t: string, input: { titulo: string; slug: string; descripcion?: string }) =>
  llamar<Producto>(t, 'POST', '/api/tienda/productos', input);

export const detalleProducto = (t: string, id: number) =>
  llamar<ProductoAdmin>(t, 'GET', `/api/tienda/productos/${id}`);

export const editarProducto = (t: string, id: number, input: { titulo?: string; descripcion?: string }) =>
  llamar<Producto>(t, 'PATCH', `/api/tienda/productos/${id}`, input);

export const publicarProducto = (t: string, id: number) =>
  llamar<Producto>(t, 'PATCH', `/api/tienda/productos/${id}/publicar`);

export const archivarProducto = (t: string, id: number) =>
  llamar<Producto>(t, 'PATCH', `/api/tienda/productos/${id}/archivar`);

/** Despublica un producto activo (pasa a borrador; sale de la tienda). */
export const despublicarProducto = (t: string, id: number) =>
  llamar<Producto>(t, 'PATCH', `/api/tienda/productos/${id}/despublicar`);

/** Elimina un producto sin pedidos asociados (con historial: 409, archivar). */
export const eliminarProducto = (t: string, id: number) =>
  llamar<void>(t, 'DELETE', `/api/tienda/productos/${id}`);

export const listarVariantes = (t: string, id: number) =>
  llamar<Variante[]>(t, 'GET', `/api/tienda/productos/${id}/variantes`);

export const crearVariante = (
  t: string,
  id: number,
  input: { sku?: string; precio: number; costo?: number | null },
) => llamar<Variante>(t, 'POST', `/api/tienda/productos/${id}/variantes`, input);

export const editarVariante = (
  t: string,
  id: number,
  varianteId: number,
  input: { sku?: string; precio?: number; costo?: number | null; activo?: boolean },
) => llamar<Variante>(t, 'PATCH', `/api/tienda/productos/${id}/variantes/${varianteId}`, input);

export const listarImagenes = (t: string, id: number) =>
  llamar<Imagen[]>(t, 'GET', `/api/tienda/productos/${id}/imagenes`);

export const agregarImagen = (t: string, id: number, input: { url: string; textoAlt?: string }) =>
  llamar<Imagen>(t, 'POST', `/api/tienda/productos/${id}/imagenes`, input);

export const quitarImagen = (t: string, id: number, imgId: number) =>
  llamar<void>(t, 'DELETE', `/api/tienda/productos/${id}/imagenes/${imgId}`);

/** Asigna la foto a una variante (null = todas). */
export const asignarImagen = (t: string, id: number, imgId: number, varianteId: number | null) =>
  llamar<Imagen>(t, 'PATCH', `/api/tienda/productos/${id}/imagenes/${imgId}`, { varianteId });

/** Reordena la galería COMPLETA (V38): la primera imagen es la portada
 * (estilo Shopify, sin marca explícita). Devuelve la lista recalculada. */
export const reordenarImagenes = (t: string, id: number, orden: number[]) =>
  llamar<Imagen[]>(t, 'PATCH', `/api/tienda/productos/${id}/imagenes/orden`, { orden });

/** Publica todo lo pendiente de la página: datos, variantes y galería. */
export const publicarTodo = (t: string, id: number) =>
  llamar<void>(t, 'PATCH', `/api/tienda/productos/${id}/publicar-cambios`);

/** slug desde el título (minúsculas, guiones). */
export function slugDesdeTitulo(titulo: string): string {
  return titulo
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 100);
}
