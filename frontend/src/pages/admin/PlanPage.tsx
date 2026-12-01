import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';
import { useAuth } from '../../features/auth/AuthContext';
import { slugActivo } from '../../features/equipo/api';
import { obtenerTienda, type TiendaDetalle } from '../../features/tienda/api';
import {
  cancelarSuscripcion,
  etiquetaEstado,
  verSuscripcion,
  type Suscripcion,
} from '../../features/facturacion/api';
import AdminShell from '../../shared/components/AdminShell';
import SettingsSidebar from '../../shared/components/SettingsSidebar';
/** Plan de la tienda con la plataforma (modo prueba). Solo muestra estado;
 * elegir y pagar vive en `/tienda/plan/elegir`. */
export default function PlanPage() {
  const { accessToken, restaurando } = useAuth();
  const [sub, setSub] = useState<Suscripcion | null>(null);
  const [tienda, setTienda] = useState<TiendaDetalle | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(true);
  const [actuando, setActuando] = useState(false);
  const slug = slugActivo();

  async function recargar(token: string) {
    try {
      const s = await verSuscripcion(token);
      setSub(s);
      setError(null);
    } catch (err: unknown) {
      const m = err instanceof Error ? err.message : 'No se pudo cargar';
      if (/no encontrad/i.test(m)) {
        setSub(null);
        setError(null);
      } else {
        setError(m);
      }
    } finally {
      setCargando(false);
    }
    try {
      setTienda(await obtenerTienda(token));
    } catch {
      /* badge opcional */
    }
  }

  useEffect(() => {
    if (!accessToken) return;
    recargar(accessToken).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessToken]);

  if (restaurando) return <p className="muted">Restaurando sesión…</p>;
  if (!accessToken) return <Navigate to="/login" replace />;

  async function onCancelar() {
    if (!window.confirm('¿Cancelar la suscripción? La tienda se congelará.')) return;
    setMsg(null);
    setError(null);
    setActuando(true);
    try {
      const s = await cancelarSuscripcion(accessToken as string);
      setSub(s);
      setMsg('Suscripción cancelada. La tienda queda congelada (sin checkout).');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'No se pudo cancelar');
    } finally {
      setActuando(false);
    }
  }

  return (
    <AdminShell
      barraSecundaria={
        <SettingsSidebar
          nombre={tienda?.nombre ?? null}
          slug={slug}
          colorPrincipal={tienda?.colorPrincipal ?? null}
          activo="plan"
        />
      }
    >
      <div className="mx-auto w-full max-w-[760px]">
        <Link
          to="/tienda/configuracion"
          className="mb-4 inline-flex items-center gap-1 text-[14px] font-semibold text-zinc-600 lg:hidden"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          Configuración
        </Link>
        <h1 className="m-0 mb-8 text-2xl font-semibold tracking-tight text-zinc-900">Plan</h1>

      {msg && <p className="banner banner-ok">{msg}</p>}
      {error && <p className="banner banner-error">{error}</p>}

      {cargando ? (
        <p className="muted">Cargando…</p>
      ) : (
        <section>
          <div className="flex items-center justify-between gap-2 pb-3">
            <h2 className="m-0 text-sm font-semibold text-zinc-800">Información del plan</h2>
            <div className="flex shrink-0 items-center gap-2">
              {(sub?.estado === 'pendiente' || sub?.estado === 'activa') && (
                <button
                  type="button"
                  onClick={onCancelar}
                  disabled={actuando}
                  className="rounded-lg border border-rose-200/60 bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-700 transition-colors hover:bg-rose-100 disabled:opacity-50"
                >
                  {sub?.estado === 'activa' ? 'Cancelar suscripción' : 'Cancelar prueba'}
                </button>
              )}
              <Link
                to="/tienda/plan/elegir"
                className="rounded-lg bg-zinc-900 px-3.5 py-1.5 text-xs font-semibold text-white no-underline shadow-sm transition-colors hover:bg-black"
              >
                Elegir plan
              </Link>
            </div>
          </div>

          <div className="flex items-center rounded-xl border border-zinc-200/90 bg-white px-4 py-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
            {!sub && (
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-zinc-900">Sin plan</span>
                <span className="text-xs text-zinc-500">
                  Usa Elegir plan para suscribirte y completar el pago de prueba.
                </span>
              </div>
            )}
            {sub?.estado === 'pendiente' && (
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-zinc-900">
                  Plan {sub.plan === 'mensual' ? 'Mensual' : 'Anual'}
                </span>
                <span className="text-xs text-zinc-500">
                  {etiquetaEstado(sub.estado)} · el checkout se desbloquea al completar el pago.
                </span>
                <Link
                  to="/tienda/plan/elegir"
                  className="ml-auto shrink-0 rounded-lg bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-white no-underline shadow-sm transition-colors hover:bg-black"
                >
                  Completar pago
                </Link>
              </div>
            )}
            {sub?.estado === 'activa' && (
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-zinc-900">
                  Plan {sub.plan === 'mensual' ? 'Mensual' : 'Anual'}
                </span>
                <span className="text-xs text-zinc-500">
                  {etiquetaEstado(sub.estado)}
                  {sub.periodoFin && <> · vigente hasta {new Date(sub.periodoFin).toLocaleDateString()}</>}
                </span>
              </div>
            )}
            {(sub?.estado === 'vencida' || sub?.estado === 'cancelada') && (
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-zinc-900">
                  Plan {sub.plan === 'mensual' ? 'Mensual' : 'Anual'}
                </span>
                <span className="text-xs text-zinc-500">
                  {etiquetaEstado(sub.estado)} · reactívala desde Elegir plan.
                </span>
              </div>
            )}
          </div>

          <p className="mt-6 text-center text-xs font-normal text-zinc-500">
            Ver <span className="underline text-zinc-600">Términos del Servicio</span> y{' '}
            <span className="underline text-zinc-600">Política de privacidad</span>
          </p>
        </section>
      )}
      </div>
    </AdminShell>
  );
}
