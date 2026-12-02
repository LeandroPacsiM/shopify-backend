import { slugActivo } from '../equipo/api';

/** Pasarelas de cobro de la tienda (RF-PAY-01, solo owner). Sin secretos en respuestas. */

export interface PasarelaTienda {
  id: number;
  codigo: string;
  nombre: string;
  modo: string;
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

function cabeceraStaff(accessToken: string) {
  const slug = slugActivo();
  if (!slug) throw new Error('Elige primero tu tienda en Mis tiendas.');
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${accessToken}`,
    'X-Tienda-Slug': slug,
  };
}

/** Lista pasarelas registradas (sin secretos). */
export async function listarPasarelas(accessToken: string): Promise<PasarelaTienda[]> {
  const res = await fetch('/api/tienda/pasarelas', {
    headers: cabeceraStaff(accessToken),
    credentials: 'include',
  });
  if (!res.ok) throw new Error(await leerError(res));
  return (await res.json()) as PasarelaTienda[];
}

/** Registra o rota credenciales (solo owner). Secreto: "sk_test_...[;whsec_...]". */
export async function registrarPasarela(
  accessToken: string,
  input: { codigo: string; clavePublica: string; secreto: string; modo: string },
): Promise<PasarelaTienda> {
  const res = await fetch('/api/tienda/pasarelas', {
    method: 'POST',
    headers: cabeceraStaff(accessToken),
    credentials: 'include',
    body: JSON.stringify(input),
  });
  if (!res.ok) throw new Error(await leerError(res));
  return (await res.json()) as PasarelaTienda;
}

/** Config pública de cobro del storefront (para el checkout). */
export async function configPago(slug: string): Promise<{ proveedor: string; clavePublica: string | null }> {
  const res = await fetch(`/api/storefront/${slug}/pagos/config`);
  if (!res.ok) throw new Error(await leerError(res));
  return (await res.json()) as { proveedor: string; clavePublica: string | null };
}
