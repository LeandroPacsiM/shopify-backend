import { slugActivo } from '../equipo/api';

export interface MetodoEnvioAdmin {
  id: number;
  nombre: string;
  descripcion: string | null;
  precio: number;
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

/** Métodos visibles en el checkout (público, sin auth). */
export async function listarMetodos(slug: string): Promise<MetodoEnvioAdmin[]> {
  const res = await fetch(`/api/storefront/${slug}/envios`);
  if (!res.ok) throw new Error(await leerError(res));
  return (await res.json()) as MetodoEnvioAdmin[];
}

/** Alta de método (solo owner). */
export async function crearMetodo(
  accessToken: string,
  input: { nombre: string; descripcion?: string | null; precio: number },
): Promise<MetodoEnvioAdmin> {
  const slug = slugActivo();
  if (!slug) throw new Error('Elige primero tu tienda en Mis tiendas.');
  const res = await fetch('/api/tienda/envios/metodos', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
      'X-Tienda-Slug': slug,
    },
    credentials: 'include',
    body: JSON.stringify(input),
  });
  if (!res.ok) throw new Error(await leerError(res));
  return (await res.json()) as MetodoEnvioAdmin;
}
