import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { sesionMuerta } from '../auth/api';
import { restaurarCliente, salirCliente, type SesionCliente } from './api';

interface ClienteCtx {
  sesion: SesionCliente | null;
  guardar: (s: SesionCliente) => void;
  salir: () => Promise<void>;
}

const Ctx = createContext<ClienteCtx | null>(null);

const CLAVE = 'cliente.sesion';

/** Lee `slug`+`email` guardados para intentar restaurar con la cookie. */
export function marcaSesion(): { slug: string; email: string } | null {
  try {
    const crudo = localStorage.getItem(CLAVE);
    if (!crudo) return null;
    const o = JSON.parse(crudo) as { slug?: unknown; email?: unknown };
    if (typeof o.slug === 'string' && typeof o.email === 'string') return { slug: o.slug, email: o.email };
    return null;
  } catch {
    return null;
  }
}

function guardarMarca(slug: string, email: string): void {
  try {
    localStorage.setItem(CLAVE, JSON.stringify({ slug, email }));
  } catch {
    /* sin storage: la sesión vive en memoria */
  }
}

function borrarMarca(): void {
  try {
    localStorage.removeItem(CLAVE);
  } catch {
    /* nada */
  }
}

export function ClienteAuthProvider({ children }: { children: ReactNode }) {
  const [sesion, setSesion] = useState<SesionCliente | null>(null);

  const guardar = useCallback((s: SesionCliente) => {
    guardarMarca(s.slug, s.email);
    setSesion(s);
  }, []);

  const salir = useCallback(async () => {
    await salirCliente();
    borrarMarca();
    setSesion(null);
  }, []);

  const value = useMemo(() => ({ sesion, guardar, salir }), [sesion, guardar, salir]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCliente(): ClienteCtx {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useCliente fuera de ClienteAuthProvider');
  return ctx;
}

/** Un restore por tienda a la vez (StrictMode remonta en dev). */
const enCurso = new Map<string, Promise<SesionCliente | null>>();

/** Intenta restaurar la sesión de ESTA tienda con la cookie (una vez).
 * Si la sesión murió (401/403), borra la marca para no reintentar. */
export async function intentarRestaurar(slug: string): Promise<SesionCliente | null> {
  const marca = marcaSesion();
  if (!marca || marca.slug !== slug) return null;
  let p = enCurso.get(slug);
  if (!p) {
    p = restaurarCliente(slug, marca.email).catch((err: unknown) => {
      if (sesionMuerta(err)) borrarMarca();
      return null;
    });
    enCurso.set(slug, p);
    void p.finally(() => {
      enCurso.delete(slug);
    });
  }
  return p;
}
