import { slugActivo } from '../equipo/api';

export interface Ubicacion {
  id: number;
  nombre: string;
  direccion: string | null;
  ciudad: string | null;
  pais: string | null;
  activo: boolean;
}

export interface NuevaSucursal {
  nombre: string;
  direccion?: string;
  ciudad?: string;
  pais?: string;
}

export interface Nivel {
  nivelId: number;
  varianteId: number;
  ubicacionId: number;
  disponible: number;
  reservado: number;
}

export type TipoMovimiento = 'entrada' | 'salida' | 'ajuste';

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
  return (await res.json()) as T;
}

/** Ubicaciones de la tienda (activas e inactivas, como la página Sucursales). */
export const listarUbicaciones = (t: string) =>
  llamar<Ubicacion[]>(t, 'GET', '/api/tienda/inventario/ubicaciones');

/** Crea una ubicación activa (nombre requerido; dirección opcional). */
export const crearUbicacion = (t: string, input: NuevaSucursal) =>
  llamar<Ubicacion>(t, 'POST', '/api/tienda/inventario/ubicaciones', input);

/** Niveles de stock (disponible + reservado por variante y ubicación). */
export const listarNiveles = (t: string) =>
  llamar<Nivel[]>(t, 'GET', '/api/tienda/inventario/niveles');

/** Entrada, salida o ajuste con bloqueo. La primera entrada crea el artículo. */
export const moverStock = (
  t: string,
  input: { varianteId: number; ubicacionId: number; tipo: TipoMovimiento; cantidad: number; motivo?: string },
) => llamar<Nivel>(t, 'POST', '/api/tienda/inventario/movimientos', input);

/** Ficha de inventario inicial de una variante (sin niveles):
 * controlaStock=false = "sin seguimiento" (vende sin tope, estilo Shopify). */
export const crearArticulo = (
  t: string,
  input: { varianteId: number; controlaStock: boolean; requiereEnvio?: boolean },
) =>
  llamar<{ id: number; varianteId: number; controlaStock: boolean; requiereEnvio: boolean }>(
    t,
    'POST',
    '/api/tienda/inventario/articulos',
    input,
  );

/** Lee la ficha de inventario de una variante (controlaStock). 404 si no existe. */
export const obtenerArticulo = (t: string, varianteId: number) =>
  llamar<{ id: number; varianteId: number; controlaStock: boolean; requiereEnvio: boolean }>(
    t,
    'GET',
    `/api/tienda/inventario/articulos?varianteId=${varianteId}`,
  );

/** Enciende/apaga "Inventario con seguimiento" en una variante ya creada. */
export const actualizarControlaStock = (t: string, varianteId: number, controlaStock: boolean) =>
  llamar<{ id: number; varianteId: number; controlaStock: boolean; requiereEnvio: boolean }>(
    t,
    'PATCH',
    `/api/tienda/inventario/articulos/${varianteId}`,
    { controlaStock },
  );
