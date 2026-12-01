import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { ChevronLeft, Inbox, Lock, Mail, Send, ShieldCheck, UserPlus, Users } from 'lucide-react';
import { useAuth } from '../../features/auth/AuthContext';
import { etiquetaRolTienda, slugActivo } from '../../features/equipo/api';
import { misTiendas, type MiTienda } from '../../features/auth/api';
import {
  aceptarInvitacion,
  invitacionesEnviadas,
  invitar,
  listarMiembros,
  recibidas,
  rechazarInvitacion,
  resetear2FA,
  revocarInvitacion,
  transferirPropiedad,
  type Invitacion,
  type Miembro,
} from '../../features/equipo/api';
import AdminShell from '../../shared/components/AdminShell';
import SettingsSidebar from '../../shared/components/SettingsSidebar';

/** Equipo e Invitaciones: invitar (owner), enviadas, buzón y miembros. */
export default function EquipoPage() {
  const { accessToken, restaurando } = useAuth();
  const [email, setEmail] = useState('');
  const [enviadas, setEnviadas] = useState<Invitacion[] | null>(null);
  const [mias, setMias] = useState<Invitacion[] | null>(null);
  const [miembros, setMiembros] = useState<Miembro[] | null>(null);
  const [miRol, setMiRol] = useState<string | null>(null);
  const [nombreTienda, setNombreTienda] = useState<string | null>(null);
  const [colorTienda, setColorTienda] = useState<string | null>(null);
  const [soloLectura, setSoloLectura] = useState(false);
  const [transfiriendo, setTransfiriendo] = useState<Miembro | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);
  const slug = slugActivo();

  async function recargar(token: string) {
    if (slug) {
      try {
        const [env, mem] = await Promise.all([
          invitacionesEnviadas(token, slug),
          listarMiembros(token, slug),
        ]);
        setEnviadas(env);
        setMiembros(mem);
        setSoloLectura(false);
      } catch {
        setEnviadas([]);
        setMiembros([]);
        setSoloLectura(true);
      }
      try {
        const miasTiendas = await misTiendas(token);
        const mia: MiTienda | undefined = miasTiendas.find((t) => t.slug === slug);
        setMiRol(mia?.rolTienda ?? null);
        setNombreTienda(mia?.nombre ?? null);
        setColorTienda(mia?.colorPrincipal ?? null);
      } catch {
        /* rol opcional */
      }
    }
    try {
      setMias(await recibidas(token));
    } catch {
      setMias([]);
    }
  }

  useEffect(() => {
    if (!accessToken) return;
    recargar(accessToken).catch((err: unknown) =>
      setError(err instanceof Error ? err.message : 'No se pudo cargar'),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessToken]);

  if (restaurando) return <p className="muted">Restaurando sesión…</p>;
  if (!accessToken) return <Navigate to="/login" replace />;

  async function onInvitar(e: React.FormEvent) {
    e.preventDefault();
    if (!slug) {
      setError('Elige primero tu tienda en Mis tiendas.');
      return;
    }
    setMsg(null);
    setError(null);
    setCargando(true);
    try {
      await invitar(accessToken as string, slug, email);
      setMsg(`Invitación enviada a ${email.trim().toLowerCase()}.`);
      setEmail('');
      await recargar(accessToken as string);
    } catch (err: unknown) {
      const m = err instanceof Error ? err.message : 'No se pudo invitar';
      setError(/403|Forbidden/i.test(m) ? 'Solo el propietario puede invitar.' : m);
    } finally {
      setCargando(false);
    }
  }

  async function onRevocar(id: number) {
    if (!slug) return;
    setError(null);
    try {
      await revocarInvitacion(accessToken as string, slug, id);
      await recargar(accessToken as string);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'No se pudo revocar');
    }
  }

  async function onAceptar(id: number) {
    setError(null);
    try {
      await aceptarInvitacion(accessToken as string, id);
      setMsg('Ya eres staff de esa tienda. Mírala en Mis tiendas.');
      await recargar(accessToken as string);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'No se pudo aceptar');
    }
  }

  async function onRechazar(id: number) {
    setError(null);
    try {
      await rechazarInvitacion(accessToken as string, id);
      await recargar(accessToken as string);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'No se pudo rechazar');
    }
  }

  async function onReset2FA(m: Miembro) {
    if (!slug) return;
    if (!window.confirm(`¿Resetear el 2FA de ${m.email}? Re-enrolará al entrar.`)) return;
    setError(null);
    try {
      await resetear2FA(accessToken as string, slug, m.usuarioId);
      setMsg(`2FA reseteado para ${m.email}.`);
      await recargar(accessToken as string);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'No se pudo resetear');
    }
  }

  async function onTransferir(m: Miembro) {
    if (!slug) return;
    setError(null);
    try {
      await transferirPropiedad(accessToken as string, slug, m.usuarioId);
      setTransfiriendo(null);
      setMsg(`${m.email} ahora es el propietario. Tú quedas como staff.`);
      await recargar(accessToken as string);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'No se pudo transferir');
    }
  }

  const pendientesMias = (mias ?? []).filter((i) => i.estado === 'pendiente');

  return (
    <AdminShell
      barraSecundaria={
        <SettingsSidebar
          nombre={nombreTienda}
          slug={slug}
          colorPrincipal={colorTienda}
          activo="usuarios"
        />
      }
    >
      <Link
        to="/tienda/configuracion"
        className="inline-flex items-center gap-1 text-[14px] font-semibold text-zinc-600 lg:hidden"
      >
        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        Configuración
      </Link>
      {/* Encabezado */}
      <div className="flex flex-col gap-1.5">
        <div className="mb-1 flex flex-wrap items-center gap-1 text-[13px] text-[#565d6d]">
          <span>Configuración</span>
          <span>/</span>
          <span className="font-semibold text-[#303030]">Usuarios y permisos</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-[28px] font-extrabold leading-9 text-[#303030]">
            Equipo e Invitaciones
          </h1>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f3f3f3] px-2.5 py-0.5 text-[12px] font-semibold text-[#303030]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#303030]" />
            Tienda activa: {nombreTienda ?? slug ?? 'ninguna'}
            {miRol ? ` · ${etiquetaRolTienda(miRol)}` : ''}
          </span>
        </div>
        <p className="text-base leading-[26px] text-[#565d6d]">
          Solo el propietario puede invitar nuevos miembros, siempre con rol de Staff.
        </p>
      </div>

      {msg && (
        <p className="mt-[10px] flex items-center gap-[10px] overflow-hidden rounded-[10px] bg-[#f3f3f3] p-[10px] text-[14px] font-medium text-[#303030]">
          {msg}
        </p>
      )}
      {error && (
        <p className="mt-[10px] flex items-center gap-[10px] overflow-hidden rounded-[10px] border border-[#e8e8ed] bg-white p-[10px] text-[14px] font-semibold text-[#d72c0d]">
          {error}
        </p>
      )}
      {soloLectura && slug && (
        <p className="mt-[10px] flex items-center gap-[10px] overflow-hidden rounded-[10px] border border-[#e8e8ed] bg-[#f7f7f7] p-[10px] text-[14px] text-[#565d6d]">
          Solo el propietario gestiona el equipo. Abajo está tu buzón de invitaciones.
        </p>
      )}

      {/* Tarjeta 1: invitar */}
      <section className="mt-[10px] overflow-hidden rounded-[15px] border border-[#e8e8ed] bg-white">
        <div className="flex flex-col gap-1 border-b border-[#e8e8ed] bg-white p-[15px]">
          <div className="flex items-center gap-2">
            <UserPlus size={20} className="text-[#303030]" />
            <h2 className="text-xl font-extrabold leading-[19px] text-[#303030]">
              Invitar a un nuevo colaborador
            </h2>
          </div>
          <p className="text-base leading-[26px] text-[#565d6d]">
            El usuario recibirá una invitación por correo electrónico para unirse a esta tienda
            como Staff. Si no tiene cuenta, se le pedirá registrarse.
          </p>
        </div>
        <div className="flex flex-col gap-3 p-[15px]">
          <form
            onSubmit={onInvitar}
            className="grid grid-cols-1 items-end gap-[10px] md:grid-cols-12"
          >
            <div className="flex flex-col gap-1.5 md:col-span-6">
              <label
                htmlFor="inviteStaffEmail"
                className="text-[13px] font-semibold text-[#303030]"
              >
                Dirección de correo electrónico
              </label>
              <div className="relative flex items-center">
                <Mail
                  size={18}
                  className="pointer-events-none absolute left-3 text-[#565d6d]"
                />
                <input
                  id="inviteStaffEmail"
                  type="email"
                  required
                  placeholder="staff@ejemplo.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-10 w-full rounded-[10px] border border-[#e8e8ed] bg-white py-1.5 pl-9 pr-3 text-[14px] text-[#171a1f] outline-none focus:border-[#303030]"
                />
              </div>
            </div>
            <div className="flex flex-col gap-1.5 md:col-span-3">
              <span className="text-[13px] font-semibold text-[#303030]">
                Rol predeterminado
              </span>
              <div className="flex h-10 items-center gap-2 rounded-[10px] bg-[#f3f3f3] px-3 text-[13px] font-semibold text-[#303030]">
                <span>Staff</span>
                <span className="text-[12px] font-normal text-[#565d6d]">(Fijo)</span>
              </div>
            </div>
            <div className="md:col-span-3">
              <button
                type="submit"
                disabled={cargando || !slug}
                className="flex h-10 w-full items-center justify-center gap-2 rounded-[10px] bg-[#303030] px-4 text-[13px] font-bold text-white disabled:opacity-50"
              >
                <Send size={16} />
                {cargando ? 'Enviando…' : 'Enviar invitación'}
              </button>
            </div>
          </form>
          <div className="flex items-center gap-2 border-t border-[#e8e8ed] pt-2 text-[13px] text-[#565d6d]">
            <ShieldCheck size={16} className="text-[#303030]" />
            <span>
              El segundo factor de autenticación (2FA TOTP) es obligatorio para todo el equipo
              al iniciar sesión.
            </span>
          </div>
        </div>
      </section>

      {/* Tarjeta 2: enviadas */}
      <section className="mt-[10px] flex flex-col overflow-hidden rounded-[15px] border border-[#e8e8ed] bg-white">
        <div className="flex flex-col gap-0.5 border-b border-[#e8e8ed] bg-white p-[15px] sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2">
              <Send size={20} className="text-[#303030]" />
              <h2 className="text-xl font-extrabold leading-[19px] text-[#303030]">
                Enviadas por esta tienda
              </h2>
            </div>
            <p className="text-base leading-[26px] text-[#565d6d]">
              Invitaciones enviadas a otros usuarios para unirse como Staff a{' '}
              {nombreTienda ?? slug ?? 'esta tienda'}.
            </p>
          </div>
          <span className="w-max rounded-[10px] border border-[#e8e8ed] bg-white px-2 py-0.5 text-[12px] font-semibold text-[#303030]">
            {enviadas ? `${enviadas.length} registros` : '…'}
          </span>
        </div>
        {!enviadas && <p className="p-[15px] text-[14px] text-[#565d6d]">Cargando…</p>}
        {enviadas && enviadas.length === 0 && (
          <p className="p-[15px] text-[14px] text-[#565d6d]">Sin invitaciones enviadas.</p>
        )}
        {enviadas && enviadas.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead>
                <tr className="border-b border-[#e8e8ed] bg-[#f7f7f7] text-[12px] text-[#565d6d]">
                  <th className="px-[15px] py-2.5 font-semibold">Email</th>
                  <th className="px-[15px] py-2.5 font-semibold">Rol</th>
                  <th className="px-[15px] py-2.5 font-semibold">Fecha de envío</th>
                  <th className="px-[15px] py-2.5 font-semibold">Estado</th>
                  <th className="px-[15px] py-2.5 text-right font-semibold">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e8e8ed]">
                {enviadas.map((i) => (
                  <tr key={i.id} className="transition-colors hover:bg-[#f7f7f7]">
                    <td className="px-[15px] py-3 font-semibold text-[#171a1f]">{i.email}</td>
                    <td className="px-[15px] py-3">
                      <span className="rounded bg-[#f3f3f3] px-2 py-0.5 text-[12px] font-semibold text-[#303030]">
                        Staff
                      </span>
                    </td>
                    <td className="px-[15px] py-3 text-[13px] text-[#565d6d]">
                      {new Date(i.creadoEn).toLocaleString()}
                    </td>
                    <td className="px-[15px] py-3">
                      {i.estado === 'aceptada' ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#1a1a1a] px-2.5 py-0.5 text-[12px] font-semibold text-white">
                          <span className="h-1.5 w-1.5 rounded-full bg-white" />
                          aceptada
                        </span>
                      ) : i.estado === 'pendiente' ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f3f3f3] px-2.5 py-0.5 text-[12px] font-semibold text-[#303030]">
                          <span className="h-1.5 w-1.5 rounded-full bg-[#565d6d]" />
                          pendiente
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#e8e8ed] bg-white px-2.5 py-0.5 text-[12px] font-semibold text-[#565d6d]">
                          <span className="h-1.5 w-1.5 rounded-full bg-[#565d6d]" />
                          {i.estado}
                        </span>
                      )}
                    </td>
                    <td className="px-[15px] py-3 text-right">
                      {i.estado === 'pendiente' ? (
                        <button
                          type="button"
                          onClick={() => onRevocar(i.id)}
                          className="rounded-[10px] border border-[#e8e8ed] bg-white px-2.5 py-1 text-[12px] font-semibold text-[#303030] hover:bg-[#f7f7f7]"
                        >
                          Revocar
                        </button>
                      ) : (
                        <span className="text-[13px] text-[#565d6d]">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Tarjeta 3: buzón */}
      <section className="mt-[10px] flex flex-col overflow-hidden rounded-[15px] border border-[#e8e8ed] bg-white">
        <div className="flex flex-col gap-0.5 border-b border-[#e8e8ed] bg-white p-[15px] sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2">
              <Inbox size={20} className="text-[#303030]" />
              <h2 className="text-xl font-extrabold leading-[19px] text-[#303030]">
                Mi buzón (Invitaciones recibidas)
              </h2>
            </div>
            <p className="text-base leading-[26px] text-[#565d6d]">
              Invitaciones que recibiste de otras tiendas. Al aceptar, pasas a su staff.
            </p>
          </div>
          <span className="w-max rounded-[10px] border border-[#e8e8ed] bg-white px-2 py-0.5 text-[12px] font-semibold text-[#303030]">
            {mias ? `${pendientesMias.length} pendientes` : '…'}
          </span>
        </div>
        {!mias && <p className="p-[15px] text-[14px] text-[#565d6d]">Cargando…</p>}
        {mias && pendientesMias.length === 0 && (
          <p className="p-[15px] text-center text-[14px] text-[#565d6d]">
            Sin invitaciones pendientes
          </p>
        )}
        {pendientesMias.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead>
                <tr className="border-b border-[#e8e8ed] bg-[#f7f7f7] text-[12px] text-[#565d6d]">
                  <th className="px-[15px] py-2.5 font-semibold">Tienda que invita</th>
                  <th className="px-[15px] py-2.5 font-semibold">Enviado por</th>
                  <th className="px-[15px] py-2.5 font-semibold">Rol ofrecido</th>
                  <th className="px-[15px] py-2.5 font-semibold">Fecha</th>
                  <th className="px-[15px] py-2.5 text-right font-semibold">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e8e8ed]">
                {pendientesMias.map((i) => (
                  <tr key={i.id} className="transition-colors hover:bg-[#f7f7f7]">
                    <td className="px-[15px] py-3">
                      <span className="block font-semibold text-[#171a1f]">{i.tiendaNombre}</span>
                      <span className="block font-mono text-[12px] text-[#565d6d]">
                        {i.tiendaSlug}
                      </span>
                    </td>
                    <td className="px-[15px] py-3 text-[13px] text-[#565d6d]">
                      {i.creadaPorEmail ?? '—'}
                    </td>
                    <td className="px-[15px] py-3">
                      <span className="rounded bg-[#f3f3f3] px-2 py-0.5 text-[12px] font-semibold text-[#303030]">
                        Staff
                      </span>
                    </td>
                    <td className="px-[15px] py-3 text-[13px] text-[#565d6d]">
                      {new Date(i.creadoEn).toLocaleString()}
                    </td>
                    <td className="px-[15px] py-3 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => onAceptar(i.id)}
                          className="rounded-[10px] bg-[#303030] px-3 py-1 text-[12px] font-bold text-white"
                        >
                          Aceptar
                        </button>
                        <button
                          type="button"
                          onClick={() => onRechazar(i.id)}
                          className="rounded-[10px] border border-[#e8e8ed] bg-white px-3 py-1 text-[12px] font-semibold text-[#303030] hover:bg-[#f7f7f7]"
                        >
                          Rechazar
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Tarjeta 4: miembros */}
      <section className="mt-[10px] flex flex-col overflow-hidden rounded-[15px] border border-[#e8e8ed] bg-white">
        <div className="flex flex-col gap-0.5 border-b border-[#e8e8ed] bg-white p-[15px] sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2">
              <Users size={20} className="text-[#303030]" />
              <h2 className="text-xl font-extrabold leading-[19px] text-[#303030]">
                Miembros del equipo
              </h2>
            </div>
            <p className="text-base leading-[26px] text-[#565d6d]">
              Personas con acceso a {nombreTienda ?? slug ?? 'esta tienda'}.
            </p>
          </div>
          <span className="w-max rounded-[10px] border border-[#e8e8ed] bg-white px-2 py-0.5 text-[12px] font-semibold text-[#303030]">
            {miembros ? `${miembros.length} miembros` : '…'}
          </span>
        </div>
        {!miembros && !soloLectura && (
          <p className="p-[15px] text-[14px] text-[#565d6d]">Cargando…</p>
        )}
        {miembros && miembros.length === 0 && soloLectura && (
          <p className="p-[15px] text-[14px] text-[#565d6d]">
            Sin acceso al listado (solo propietario).
          </p>
        )}
        {miembros && miembros.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead>
                <tr className="border-b border-[#e8e8ed] bg-[#f7f7f7] text-[12px] text-[#565d6d]">
                  <th className="px-[15px] py-2.5 font-semibold">Email y nombre</th>
                  <th className="px-[15px] py-2.5 font-semibold">Rol</th>
                  <th className="px-[15px] py-2.5 font-semibold">Seguridad</th>
                  <th className="px-[15px] py-2.5 text-right font-semibold">
                    Acciones de propietario
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e8e8ed]">
                {miembros.map((m) => (
                  <tr
                    key={m.usuarioId}
                    className={`transition-colors hover:bg-[#f7f7f7] ${
                      m.rol === 'store_owner' ? 'bg-[#f7f7f7]' : ''
                    }`}
                  >
                    <td className="px-[15px] py-3.5">
                      <div className="flex items-center gap-2">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#f3f3f3] text-[13px] font-bold text-[#303030]">
                          {(m.nombre || m.email).slice(0, 2).toUpperCase()}
                        </span>
                        <span className="flex flex-col">
                          <span className="text-[13px] font-semibold text-[#171a1f]">
                            {m.nombre || m.email}
                          </span>
                          <span className="text-[12px] text-[#565d6d]">{m.email}</span>
                        </span>
                      </div>
                    </td>
                    <td className="px-[15px] py-3.5">
                      {m.rol === 'store_owner' ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#1a1a1a] px-2.5 py-0.5 text-[12px] font-bold text-white">
                          Propietario
                        </span>
                      ) : (
                        <span className="inline-flex items-center rounded bg-[#f3f3f3] px-2 py-0.5 text-[12px] font-semibold text-[#303030]">
                          {etiquetaRolTienda(m.rol)}
                        </span>
                      )}
                    </td>
                    <td className="px-[15px] py-3.5">
                      {m.totpHabilitado ? (
                        <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#303030]">
                          <Lock size={16} />
                          2FA activo
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#565d6d]">
                          <ShieldCheck size={16} />
                          2FA sin activar (opcional)
                        </span>
                      )}
                    </td>
                    <td className="px-[15px] py-3.5 text-right">
                      {m.rol !== 'store_owner' && !soloLectura ? (
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            title="Anula su 2FA; re-enrola al entrar"
                            onClick={() => onReset2FA(m)}
                            className="inline-flex items-center gap-1 rounded-[10px] border border-[#e8e8ed] bg-white px-2.5 py-1 text-[12px] font-semibold text-[#303030] hover:bg-[#f7f7f7]"
                          >
                            Resetear 2FA
                          </button>
                          <button
                            type="button"
                            title="Lo vuelve propietario; tú bajas a staff"
                            onClick={() => setTransfiriendo(m)}
                            className="inline-flex items-center gap-1 rounded-[10px] border border-[#e8e8ed] bg-white px-2.5 py-1 text-[12px] font-semibold text-[#303030] hover:bg-[#f7f7f7]"
                          >
                            Transferir propiedad
                          </button>
                        </div>
                      ) : (
                        <span className="text-[12px] text-[#565d6d]">
                          {m.rol === 'store_owner' ? '(Propietario actual)' : '—'}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {transfiriendo && (
        <section
          role="dialog"
          aria-label="Confirmar transferencia"
          className="mt-[10px] overflow-hidden rounded-[15px] border border-[#e8e8ed] bg-white"
        >
          <div className="border-b border-[#e8e8ed] bg-white p-[15px]">
            <p className="text-xl font-extrabold leading-[19px] text-[#303030]">
              Transferir propiedad a {transfiriendo.email}
            </p>
          </div>
          <div className="flex flex-col gap-3 p-[15px]">
            <p className="text-base leading-[26px] text-[#565d6d]">
              Es atómico e irreversible desde aquí: esa persona será la propietaria y tú
              pasarás a staff. ¿Confirmas?
            </p>
            <div className="flex max-w-[420px] gap-[10px]">
              <button
                type="button"
                onClick={() => onTransferir(transfiriendo)}
                className="rounded-[10px] bg-[#303030] px-4 py-1.5 text-[13px] font-bold text-white"
              >
                Sí, transferir
              </button>
              <button
                type="button"
                onClick={() => setTransfiriendo(null)}
                className="rounded-[10px] border border-[#e8e8ed] bg-white px-4 py-1.5 text-[13px] font-semibold text-[#303030] hover:bg-[#f7f7f7]"
              >
                Cancelar
              </button>
            </div>
          </div>
        </section>
      )}
    </AdminShell>
  );
}
