import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ArrowLeft, Check, ChevronLeft } from 'lucide-react';
import { useAuth } from '../../features/auth/AuthContext';
import { slugActivo } from '../../features/equipo/api';
import { obtenerTienda, type TiendaDetalle } from '../../features/tienda/api';
import {
  suscribir,
  verSuscripcion,
  type Suscripcion,
} from '../../features/facturacion/api';
import AdminShell from '../../shared/components/AdminShell';
import SettingsSidebar from '../../shared/components/SettingsSidebar';
import PagoPrueba from '../../features/facturacion/PagoPrueba';

const PLANES = [
  {
    id: 'mensual' as const,
    nombre: 'Mensual',
    periodo: '30 días',
    puntos: ['Checkout desbloqueado al activar', 'Renovación automática cada mes', 'Cancela cuando quieras'],
    cta: 'Elegir mensual',
  },
  {
    id: 'anual' as const,
    nombre: 'Anual',
    periodo: '12 meses',
    puntos: ['Checkout desbloqueado al activar', 'Renovación automática cada año', 'Cancela cuando quieras'],
    cta: 'Elegir anual',
  },
];

/** Elegir plan: los 2 planes reales de la plataforma. Al elegir se crea la
 * suscripción (queda pendiente) y aquí mismo se paga con tarjeta de prueba;
 * el webhook la activa. Flujo espejo de Configuración → Plan en Shopify. */
export default function ElegirPlanPage() {
  const { accessToken, email, restaurando } = useAuth();
  const nav = useNavigate();
  const [tienda, setTienda] = useState<TiendaDetalle | null>(null);
  const [sub, setSub] = useState<Suscripcion | null>(null);
  const [eligiendo, setEligiendo] = useState<'mensual' | 'anual' | null>(null);
  const [esperando, setEsperando] = useState(false);
  /** Paso visible: tarjetas o formulario de pago (con flecha para volver). */
  const [paso, setPaso] = useState<'planes' | 'pago'>('planes');
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(true);
  const slug = slugActivo();

  useEffect(() => {
    if (!accessToken) return;
    verSuscripcion(accessToken)
      .then(setSub)
      .catch(() => setSub(null))
      .finally(() => setCargando(false));
    obtenerTienda(accessToken)
      .then(setTienda)
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessToken]);

  useEffect(() => {
    if (!esperando || !accessToken) return;
    let intentos = 0;
    const t = setInterval(async () => {
      intentos += 1;
      try {
        const s = await verSuscripcion(accessToken);
        setSub(s);
        if (s.estado === 'activa') {
          setEsperando(false);
          setMsg('Pago confirmado. Suscripción activa: el checkout ya funciona.');
        } else if (intentos >= 30) {
          setEsperando(false);
          setError('El webhook aún no llega. Revisa que `stripe listen` siga corriendo.');
        }
      } catch {
        /* reintenta en el siguiente ciclo */
      }
    }, 3000);
    return () => clearInterval(t);
  }, [esperando, accessToken]);

  async function onElegir(plan: 'mensual' | 'anual') {
    setMsg(null);
    setError(null);
    setEligiendo(plan);
    try {
      const s = await suscribir(accessToken as string, plan);
      setSub(s);
      if (s.clientSecret) {
        setPaso('pago');
      } else {
        setMsg('Plan registrado. El cobro real (Stripe test) aún no está conectado.');
      }
    } catch (err: unknown) {
      const m = err instanceof Error ? err.message : 'No se pudo suscribir';
      setError(/ya activa/i.test(m) ? 'Ya tienes una suscripción activa.' : m);
    } finally {
      setEligiendo(null);
    }
  }

  if (restaurando) return <p className="muted">Restaurando sesión…</p>;
  if (!accessToken) return <Navigate to="/login" replace />;

  const pagando = sub?.estado === 'pendiente' && sub.clientSecret;
  const activa = sub?.estado === 'activa';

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
      <Link
        to="/tienda/plan"
        className="mb-1 inline-flex items-center gap-1 text-[14px] font-semibold text-zinc-600 lg:hidden"
      >
        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        Plan
      </Link>
      <div className="mb-1 flex items-center gap-2 text-xs text-[#5c5f62]">
        <button
          type="button"
          onClick={() => (paso === 'pago' ? setPaso('planes') : nav('/tienda/plan'))}
          aria-label={paso === 'pago' ? 'Volver a elegir plan' : 'Volver a Plan'}
          className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#d2d5d8]/60 bg-white text-[#202223] transition hover:bg-[#f6f6f7]"
        >
          <ArrowLeft size={14} />
        </button>
        {paso === 'pago' ? (
          <span className="flex items-center gap-1.5 font-medium">
            <button
              type="button"
              onClick={() => setPaso('planes')}
              className="bg-transparent text-[#5c5f62] underline-offset-2 hover:underline"
              style={{ border: 'none', padding: 0, cursor: 'pointer' }}
            >
              Elegir plan
            </button>
            <span className="text-[#9aa0a6]">/</span>
            <span className="text-[#202223]">Pago</span>
          </span>
        ) : (
          <span className="font-medium text-[#202223]">Elegir plan</span>
        )}
      </div>

      <h1 className="m-0 mb-5 mt-3 text-[20px] font-bold tracking-tight text-[#202223]">
        {paso === 'pago' ? 'Pago' : 'Planes de la plataforma'}
      </h1>

      {msg && <p className="banner banner-ok">{msg}</p>}
      {error && <p className="banner banner-error">{error}</p>}

      {cargando ? (
        <p className="muted">Cargando…</p>
      ) : activa ? (
        <div className="card" style={{ maxWidth: 640 }}>
          <h3>Suscripción activa</h3>
          <p className="muted small">
            Plan <b>{sub.plan === 'mensual' ? 'Mensual' : 'Anual'}</b>
            {sub.periodoFin && <> · vigente hasta {new Date(sub.periodoFin).toLocaleDateString()}</>}.
            El checkout ya funciona.
          </p>
          <Link to="/tienda/plan" className="btn" style={{ width: 'auto' }}>
            Volver a Plan
          </Link>
        </div>
      ) : pagando && paso === 'pago' ? (
        <div className="card" style={{ maxWidth: 640 }}>
          <div className="rounded-[10px] bg-[#f3f3f3] p-[10px] text-[13px] text-[#303030]">
            Resumen: <b>Plan {sub.plan === 'mensual' ? 'Mensual' : 'Anual'}</b>
            {' '}· {sub.plan === 'mensual' ? '30 días' : '12 meses'} · modo prueba (Stripe test)
          </div>
          <p className="muted small">
            Completa el pago de prueba para activar la suscripción. Si te equivocaste de plan,
            vuelve con la flecha de arriba y elige el otro: aún no se cobró nada.
          </p>
          {!esperando ? (
            <PagoPrueba
              clientSecret={sub.clientSecret as string}
              email={email}
              onActiva={() => {
                setEsperando(true);
                setMsg('Pago recibido. Esperando confirmación del webhook…');
              }}
            />
          ) : (
            <p className="banner">Confirmando con Stripe… no cierres esta página.</p>
          )}
        </div>
      ) : (
        <>
          {pagando && (
            <p className="banner" style={{ marginTop: 0 }}>
              Tienes el plan <b>{sub.plan === 'mensual' ? 'Mensual' : 'Anual'}</b> pendiente
              de pago.{' '}
              <button
                type="button"
                onClick={() => setPaso('pago')}
                className="underline"
                style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', fontWeight: 700, color: 'inherit' }}
              >
                Continuar al pago
              </button>
            </p>
          )}
          <div className="grid max-w-[860px] grid-cols-1 gap-4 md:grid-cols-2">
            {PLANES.map((p) => (
              <section
                key={p.id}
                className="flex flex-col rounded-2xl border border-[#e1e3e5] bg-white p-5 shadow-[0_0_0_1px_rgba(0,0,0,0.05),0_1px_3px_0_rgba(0,0,0,0.05)]"
              >
                <h2 className="m-0 text-lg font-bold text-[#1a1a1a]">{p.nombre}</h2>
                <p className="mt-0.5 text-[13px] text-[#6d7175]">{p.periodo} · modo prueba</p>
                <ul className="m-0 mt-3 flex list-none flex-col gap-2 p-0">
                  {p.puntos.map((punto) => (
                    <li key={punto} className="flex items-start gap-2 text-[13px] text-[#303030]">
                      <Check size={15} className="mt-0.5 shrink-0 text-[#0d5926]" />
                      <span>{punto}</span>
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  disabled={eligiendo !== null}
                  onClick={() => onElegir(p.id)}
                  className="mt-4 w-full rounded-[10px] bg-[#1a1a1a] px-4 py-2.5 text-[13px] font-bold text-white transition hover:bg-black disabled:opacity-50"
                >
                  {eligiendo === p.id ? 'Registrando…' : p.cta}
                </button>
              </section>
            ))}
          </div>
          <p className="mt-3 max-w-[860px] text-[12px] leading-relaxed text-[#6d7175]">
            El cobro es de prueba (Stripe test, tarjeta 4242). Sin suscripción activa el
            checkout permanece bloqueado.
          </p>
        </>
      )}
    </AdminShell>
  );
}
