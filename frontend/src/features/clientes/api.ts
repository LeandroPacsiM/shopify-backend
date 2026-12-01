import { slugActivo } from '../equipo/api';

export interface Cliente {
  id: number;
  email: string;
  nombre: string | null;
  apellido: string | null;
  telefono: string | null;
  aceptaMarketing: boolean;
  creadoEn: string;
  pedidos: number;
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

/** Clientes de la tienda activa (recientes primero). */
export async function listarClientes(accessToken: string): Promise<Cliente[]> {
  const slug = slugActivo();
  if (!slug) throw new Error('Elige primero tu tienda en Mis tiendas.');
  const res = await fetch('/api/tienda/clientes', {
    headers: { Authorization: `Bearer ${accessToken}`, 'X-Tienda-Slug': slug },
    credentials: 'include',
  });
  if (!res.ok) throw new Error(await leerError(res));
  return (await res.json()) as Cliente[];
}

/** Ficha de un cliente (nunca trae contraseña). */
export async function detalleCliente(accessToken: string, id: number): Promise<Cliente> {
  const slug = slugActivo();
  if (!slug) throw new Error('Elige primero tu tienda en Mis tiendas.');
  const res = await fetch(`/api/tienda/clientes/${id}`, {
    headers: { Authorization: `Bearer ${accessToken}`, 'X-Tienda-Slug': slug },
    credentials: 'include',
  });
  if (!res.ok) throw new Error(await leerError(res));
  return (await res.json()) as Cliente;
}
