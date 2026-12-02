import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { ChevronLeft, CreditCard, KeyRound, Plus } from 'lucide-react';
import { useAuth } from '../../features/auth/AuthContext';
import { slugActivo } from '../../features/equipo/api';
import { listarPasarelas, registrarPasarela, type PasarelaTienda } from '../../features/pasarelas/api';
import AdminShell from '../../shared/components/AdminShell';
import SettingsSidebar from '../../shared/components/SettingsSidebar';

/** Configuración → Pagos: conecta Stripe en modo prueba (sk_test_ + whsec).
 * Sin pasarela, el checkout aprueba simulado; con Stripe test, el pedido
 * nace PENDIENTE y lo confirma el webhook. Modo vivo bloqueado en el back. */
export default function PagosPage() {
  const { accessToken, restaurando } = useAuth();
  const [pasarelas, setPasarelas] = useState<PasarelaTienda[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [clavePublica, setClavePublica] = useState('');
  const [secreto, setSecreto] = useState('');
  const slug = slugActivo();

  async function recargar(token: string) {
    try {
      setPasarelas(await listarPasarelas(token));
      setError(null);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'No se pudo cargar');
      setPasarelas([]);
    }
  }

  useEffect(() => {
    if (accessToken) void recargar(accessToken);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessToken]);

  if (restaurando) return <p className="muted">Restaurando sesión…</p>;
  if (!accessToken) return <Navigate to="/login" replace />;

  const stripe = pasarelas?.find((p) => p.codigo === 'stripe');

  async function onGuardar(e: FormEvent) {
    e.preventDefault();
    if (!clavePublica.trim() || !secreto.trim() || guardando) return;
    setGuardando(true);
    setMsg(null);
    setError(null);
    try {
      await registrarPasarela(accessToken as string, {
        codigo: 'stripe',
        clavePublica: clavePublica.trim(),
        secreto: secreto.trim(),
        modo: 'test',
      });
      setClavePublica('');
      setSecreto('');
      await recargar(accessToken as string);
      setMsg('Pasarela Stripe (test) conectada. Los pedidos nuevos pedirán pago real de prueba.');
    } catch (err: unknown) {
      const m = err instanceof Error ? err.message : 'No se pudo guardar';
      setError(/owner|propietario|403/i.test(m) ? 'Solo el propietario conecta pasarelas.' : m);
    } finally {
      setGuardando(false);
    }
  }

  return (
    <AdminShell
      barraSecundaria={
        <SettingsSidebar
          nombre={null}
          slug={slug}
          colorPrincipal={null}
          activo="pagos"
        />
      }
    >
      <div className="mx-auto flex max-w-[860px] flex-col gap-4 pb-16">
        <Link
          to="/tienda/configuracion"
          className="inline-flex items-center gap-1 text-[14px] font-semibold text-zinc-600 lg:hidden"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          Configuración
        </Link>

        <div>
          <h1 className="m-0 text-xl font-bold tracking-tight text-[#202223]">Pagos</h1>
          <p className="mt-1 text-xs text-[#6d7175]">
            Conecta Stripe en modo prueba. Sin pasarela, el checkout aprueba simulado (sin cargos).
          </p>
        </div>

        {msg && <p className="banner banner-ok" style={{ margin: 0 }}>{msg}</p>}
        {error && <p className="banner banner-error" style={{ margin: 0 }}>{error}</p>}

        <section className="rounded-2xl border border-[#e1e3e5] bg-white p-5 shadow-[0_0_0_1px_rgba(0,0,0,0.02)]">
          <h2 className="m-0 flex items-center gap-2 text-sm font-semibold text-[#202223]">
            <CreditCard className="h-4 w-4 text-[#0d5926]" aria-hidden="true" />
            Stripe (modo prueba)
          </h2>
          {stripe ? (
            <div className="mt-3 flex flex-wrap items-center gap-2 rounded-[10px] bg-[#f3f3f3] p-3 text-[13px]">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0d5926] px-2.5 py-0.5 text-[11px] font-bold text-white">
                Conectada · test
              </span>
              <span className="font-mono text-xs text-[#565d6d]">{stripe.nombre}</span>
            </div>
          ) : (
            <p className="mt-3 rounded-[10px] bg-[#f3f3f3] p-3 text-[13px] text-[#565d6d]">
              Sin pasarela: el checkout sigue aprobando simulado. Conecta Stripe test para cobrar de verdad (prueba).
            </p>
          )}
          <form onSubmit={onGuardar} className="mt-4 flex flex-col gap-3">
            <label className="flex flex-col gap-1.5 text-xs font-medium text-[#303030]">
              Clave pública (pk_test_…)
              <input
                value={clavePublica}
                onChange={(e) => setClavePublica(e.target.value)}
                placeholder="pk_test_…"
                maxLength={255}
                autoComplete="off"
                className="w-full rounded-[10px] border border-[#e1e3e5] bg-white px-3 py-2 font-mono text-[13px] font-normal text-[#202223] outline-none focus:border-[#303030]"
              />
            </label>
            <label className="flex flex-col gap-1.5 text-xs font-medium text-[#303030]">
              <span className="flex items-center gap-1.5">
                <KeyRound className="h-3.5 w-3.5 text-[#6d7175]" aria-hidden="true" />
                Secreto (sk_test_… ; whsec_… opcional)
              </span>
              <input
                type="password"
                value={secreto}
                onChange={(e) => setSecreto(e.target.value)}
                placeholder="sk_test_…;whsec_…"
                maxLength={500}
                autoComplete="new-password"
                className="w-full rounded-[10px] border border-[#e1e3e5] bg-white px-3 py-2 font-mono text-[13px] font-normal text-[#202223] outline-none focus:border-[#303030]"
              />
            </label>
            <p className="m-0 text-[12px] leading-relaxed text-[#565d6d]">
              Pega la secreta test y, tras <code>;</code>, el <code>whsec_…</code> que imprime tu{' '}
              <code>stripe listen</code>. Sin whsec, el webhook se rechaza y el pedido queda pendiente.
            </p>
            <button
              type="submit"
              disabled={guardando || !clavePublica.trim() || !secreto.trim()}
              className="btn w-full shrink-0 sm:w-auto"
              style={{ background: '#303030', borderColor: '#303030', color: '#fff' }}
            >
              <Plus size={14} />
              {guardando ? 'Guardando…' : stripe ? 'Rotar credenciales' : 'Conectar Stripe test'}
            </button>
          </form>
        </section>

        <section className="rounded-2xl border border-[#e1e3e5] bg-white p-5">
          <h2 className="m-0 text-sm font-semibold text-[#202223]">Cómo probar</h2>
          <ol className="m-0 mt-2 list-decimal space-y-1 pl-5 text-[13px] leading-relaxed text-[#565d6d]">
            <li>Levanta <code>stripe listen</code> hacia <code>/api/webhooks/pagos/stripe</code> y copia el <code>whsec_…</code>.</li>
            <li>Registra las llaves arriba (se cifran en la BD; nunca se muestran).</li>
            <li>Compra como cliente con la tarjeta <code>4242 4242 4242 4242</code>: el pedido nace pendiente y el webhook lo marca pagado.</li>
          </ol>
        </section>
      </div>
    </AdminShell>
  );
}
