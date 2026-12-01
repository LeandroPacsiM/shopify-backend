import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { leerMfa, logout as apiLogout, refreshSesion, sesionMuerta } from './api';
import type { TokensResponse } from './api';

interface Sesion {
  accessToken: string | null;
  roles: string[];
  email: string | null;
  mfa: 'pendiente' | 'completa' | null;
}

interface AuthCtx extends Sesion {
  restaurando: boolean;
  guardarSesion: (accessToken: string, roles: string[], email: string) => void;
  limpiar: () => void;
  refrescar: () => Promise<boolean>;
  salir: () => Promise<void>;
}

const Ctx = createContext<AuthCtx | null>(null);

const EMAIL_KEY = 'plataforma.email';

/** Restaura una sola vez por carga (StrictMode monta dos veces en dev). */
let restauracionGlobal: Promise<{ ok: boolean; tokens?: TokensResponse }> | null = null;

export function AuthProvider({ children }: { children: ReactNode }) {
  const [sesion, setSesion] = useState<Sesion>({ accessToken: null, roles: [], email: null, mfa: null });
  const [restaurando, setRestaurando] = useState(true);

  const guardarSesion = useCallback((accessToken: string, roles: string[], email: string) => {
    restauracionGlobal = null;
    try {
      sessionStorage.setItem(EMAIL_KEY, email);
    } catch {
      /* sin storage: la sesión sigue en memoria */
    }
    setSesion({ accessToken, roles, email, mfa: leerMfa(accessToken) });
  }, []);

  const limpiar = useCallback(() => {
    try {
      sessionStorage.removeItem(EMAIL_KEY);
    } catch {
      /* nada */
    }
    setSesion({ accessToken: null, roles: [], email: null, mfa: null });
  }, []);

  // Al abrir: si hay email guardado, intenta restaurar por refresh (cookie).
  // Un solo intento por carga aunque StrictMode remonte; si la sesión murió
  // (401/403), borra la marca para no reintentar en cada carga.
  useEffect(() => {
    let viva = true;
    (async () => {
      try {
        const email = sessionStorage.getItem(EMAIL_KEY);
        if (!email) return;
        if (!restauracionGlobal) {
          restauracionGlobal = refreshSesion().then(
            (tokens) => ({ ok: true as const, tokens }),
            (err: unknown) => {
              if (sesionMuerta(err)) {
                try {
                  sessionStorage.removeItem(EMAIL_KEY);
                } catch {
                  /* nada */
                }
              }
              return { ok: false as const };
            },
          );
        }
        const res = await restauracionGlobal;
        if (viva && res.ok && res.tokens) {
          const t = res.tokens;
          setSesion({ accessToken: t.accessToken, roles: t.roles, email, mfa: leerMfa(t.accessToken) });
        }
      } finally {
        if (viva) setRestaurando(false);
      }
    })();
    return () => {
      viva = false;
    };
  }, []);

  const refrescar = useCallback(async () => {
    try {
      const r = await refreshSesion();
      setSesion((s) => ({ ...s, accessToken: r.accessToken, roles: r.roles, mfa: leerMfa(r.accessToken) }));
      return true;
    } catch {
      return false;
    }
  }, []);

  // Renueva solo antes de que venza el access (75% de su vida, mín. 1 min).
  // El nuevo token reprograma el temporizador; si falla, el 401 manda a /login.
  useEffect(() => {
    if (!sesion.accessToken) return;
    let demoraMs = 45 * 60 * 1000;
    try {
      const payload = JSON.parse(
        atob(sesion.accessToken.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')),
      );
      const expiraMs = Number(payload?.exp) * 1000;
      if (Number.isFinite(expiraMs)) {
        demoraMs = Math.max(60 * 1000, (expiraMs - Date.now()) * 0.75);
      }
    } catch {
      /* usa el defecto */
    }
    const t = setTimeout(() => {
      void refrescar();
    }, demoraMs);
    return () => clearTimeout(t);
  }, [sesion.accessToken, refrescar]);

  const salir = useCallback(async () => {
    restauracionGlobal = null;
    try {
      await apiLogout();
    } finally {
      try {
        sessionStorage.removeItem(EMAIL_KEY);
      } catch {
        /* nada */
      }
      setSesion({ accessToken: null, roles: [], email: null, mfa: null });
    }
  }, []);

  const value = useMemo(
    () => ({ ...sesion, restaurando, guardarSesion, limpiar, refrescar, salir }),
    [sesion, restaurando, guardarSesion, limpiar, refrescar, salir],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth(): AuthCtx {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useAuth fuera de AuthProvider');
  return ctx;
}
