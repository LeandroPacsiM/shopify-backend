import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { Pencil } from 'lucide-react';
import { useAuth } from '../../features/auth/AuthContext';
import { slugActivo } from '../../features/equipo/api';
import {
  actualizarTienda,
  obtenerTienda,
  type TiendaDetalle,
} from '../../features/tienda/api';
import { crearMetodo, listarMetodos, type MetodoEnvioAdmin } from '../../features/envios/api';
import AdminShell from '../../shared/components/AdminShell';
import SettingsSidebar from '../../shared/components/SettingsSidebar';
import AjustesListaMovil from '../../shared/components/AjustesListaMovil';
import { letrasTienda } from '../../shared/components/StoreSwitcher';

const PROXIMAMENTE = 'Disponible próximamente: aún no se puede configurar.';

/** Configuración → General: identidad real editable (descripción), marca en el
 * editor de temas y métodos de envío. Contacto y valores predeterminados van
 * deshabilitados con tooltip hasta tener backend. */
export default function ConfiguracionPage() {
  const { accessToken, restaurando } = useAuth();
  const [tienda, setTienda] = useState<TiendaDetalle | null>(null);
  const [descripcion, setDescripcion] = useState('');
  const [metodos, setMetodos] = useState<MetodoEnvioAdmin[]>([]);
  const [nombreMetodo, setNombreMetodo] = useState('');
  const [precioMetodo, setPrecioMetodo] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [msgMetodo, setMsgMetodo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [guardandoMetodo, setGuardandoMetodo] = useState(false);
  const slugLocal = slugActivo();

  useEffect(() => {
    if (!accessToken) return;
    obtenerTienda(accessToken)
      .then((t) => {
        setTienda(t);
        setDescripcion(t.descripcion ?? '');
        setError(null);
      })
      .catch((err: unknown) => setError(err instanceof Error ? err.message : 'No se pudo cargar'))
      .finally(() => setCargando(false));
    if (slugLocal) {
      listarMetodos(slugLocal)
        .then(setMetodos)
        .catch(() => setMetodos([]));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessToken]);

  const sucia = descripcion !== (tienda?.descripcion ?? '');
  const color = tienda?.colorPrincipal ?? '#303030';

  async function guardarDescripcion() {
    if (!sucia || guardando) return;
    setGuardando(true);
    setMsg(null);
    setError(null);
    try {
      const t = await actualizarTienda(accessToken as string, {
        descripcion: descripcion.trim() ? descripcion.trim() : null,
      });
      setTienda(t);
      setDescripcion(t.descripcion ?? '');
      setMsg('Descripción guardada.');
    } catch (err: unknown) {
      const m = err instanceof Error ? err.message : 'No se pudo guardar';
      setError(/403|Forbidden|owner|propietario/i.test(m) ? 'Solo el propietario puede guardar cambios.' : m);
    } finally {
      setGuardando(false);
    }
  }

  async function onCrearMetodo(e: FormEvent) {
    e.preventDefault();
    const valor = Number(precioMetodo.replace(',', '.'));
    if (!nombreMetodo.trim() || !Number.isFinite(valor) || valor < 0) {
      setError('Nombre y precio válido (≥ 0).');
      return;
    }
    setGuardandoMetodo(true);
    setMsgMetodo(null);
    setError(null);
    try {
      await crearMetodo(accessToken as string, { nombre: nombreMetodo.trim(), precio: valor });
      setNombreMetodo('');
      setPrecioMetodo('');
      if (slugLocal) setMetodos(await listarMetodos(slugLocal));
      setMsgMetodo('Método creado. Ya sale en el checkout.');
    } catch (err: unknown) {
      const m = err instanceof Error ? err.message : 'No se pudo crear';
      setError(/403|Forbidden|owner|propietario/i.test(m) ? 'Solo el propietario puede crear métodos de envío.' : m);
    } finally {
      setGuardandoMetodo(false);
    }
  }

  if (restaurando) return <p className="muted">Restaurando sesión…</p>;
  if (!accessToken) return <Navigate to="/login" replace />;

  return (
    <AdminShell
      barraSecundaria={
        <SettingsSidebar
          nombre={tienda?.nombre ?? null}
          slug={slugLocal}
          colorPrincipal={tienda?.colorPrincipal ?? null}
          activo="general"
        />
      }
    >
      <div className="mx-auto flex max-w-[860px] flex-col gap-4 pb-16">
        <AjustesListaMovil
          activo="general"
          nombre={tienda?.nombre ?? null}
          slug={slugLocal}
          colorPrincipal={tienda?.colorPrincipal ?? null}
        />
        {/* En móvil solo la lista (estilo Shopify): el contenido de General
            vive aquí mismo pero oculto hasta lg. */}
        <div className="hidden flex-col gap-4 lg:contents">
        <section className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <span
              aria-hidden
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-sm font-bold text-white"
              style={{ background: color }}
            >
              {letrasTienda(tienda?.nombre ?? '')}
            </span>
            <h1 className="truncate text-xl font-bold tracking-tight text-[#202223]">
              {cargando && !tienda ? 'Configuración' : (tienda?.nombre ?? 'Configuración')}
            </h1>
          </div>
          {tienda && (
            <span
              className="banner banner-ok shrink-0"
              style={{ margin: 0, borderRadius: 9999, padding: '4px 12px', fontSize: 12, fontWeight: 600 }}
            >
              Estado: {tienda.activa ? 'Activa' : 'Suspendida'}
            </span>
          )}
        </section>

        {msg && <p className="banner banner-ok" style={{ margin: 0 }}>{msg}</p>}
        {error && <p className="banner banner-error" style={{ margin: 0 }}>{error}</p>}

        {!slugLocal && !cargando && (
          <section className="overflow-hidden rounded-2xl border border-[#e1e3e5] bg-white">
            <p className="p-4 text-[13px] text-[#565d6d]">
              Elige primero tu tienda en <Link to="/tiendas">Mis tiendas</Link>.
            </p>
          </section>
        )}

        {(cargando || tienda) && (
          <section className="rounded-2xl border border-[#e1e3e5] bg-white p-5 shadow-[0_0_0_1px_rgba(0,0,0,0.02)]">
            <h2 className="m-0 text-sm font-semibold text-[#202223]">Identidad y marca</h2>
            <p className="mt-0.5 text-xs text-[#6d7175]">
              Configura la descripción y los colores visuales de tu tienda.
            </p>
            {cargando && !tienda ? (
              <p className="muted mt-3 text-[13px]">Cargando…</p>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  guardarDescripcion();
                }}
                className="mt-4 flex flex-col gap-4"
              >
                <label className="flex flex-col gap-1.5 text-xs font-medium text-[#303030]">
                  Descripción de la tienda
                  <input
                    value={descripcion}
                    onChange={(e) => setDescripcion(e.target.value)}
                    maxLength={280}
                    placeholder="Ej. Ropa urbana hecha en Lima"
                    className="w-full rounded-[10px] border border-[#e1e3e5] bg-white px-3 py-2 text-[13px] font-normal text-[#202223] outline-none focus:border-[#303030]"
                  />
                </label>
                <div className="flex flex-col gap-1.5">
                  <span className="text-xs font-medium text-[#303030]">
                    Color principal de la marca
                  </span>
                  <span className="flex w-fit items-center gap-3 rounded-[10px] border border-[#e1e3e5] bg-white p-2">
                    <span
                      aria-hidden
                      className="h-6 w-6 rounded-md border border-black/10"
                      style={{ background: color }}
                    />
                    <span className="mono font-medium uppercase text-[#303030]">
                      {tienda?.colorPrincipal ?? '—'}
                    </span>
                  </span>
                </div>
                <Link
                  to="/tienda/temas"
                  className="btn w-full no-underline"
                  style={{ background: '#303030', borderColor: '#303030', color: '#fff' }}
                >
                  <Pencil size={14} />
                  Editar marca y tema
                </Link>
              </form>
            )}
          </section>
        )}

        <section
          aria-label="Detalles de contacto de la tienda"
          title={PROXIMAMENTE}
          className="overflow-hidden rounded-2xl border border-[#e1e3e5] bg-white opacity-70"
        >
          <div className="flex items-center justify-between gap-2 p-5 pb-2">
            <h2 className="m-0 text-sm font-semibold text-[#202223]">
              Detalles de contacto de la tienda
            </h2>
            <span className="shrink-0 rounded-full bg-[#f3f3f3] px-2 py-0.5 text-[11px] font-semibold text-[#6d7175]">
              Próximamente
            </span>
          </div>
          <div className="cursor-not-allowed divide-y divide-[#e1e3e5]">
            <div className="flex items-center justify-between gap-3 px-5 py-3.5">
              <div>
                <p className="m-0 text-xs font-semibold text-[#202223]">
                  {tienda?.nombre ?? 'Tu tienda'}
                </p>
                <p className="m-0 mt-0.5 text-xs text-[#6d7175]">
                  Email y teléfono de contacto de la tienda.
                </p>
              </div>
              <span aria-hidden className="text-[#9aa0a6]">›</span>
            </div>
            <div className="flex items-center justify-between gap-3 px-5 py-3.5">
              <div>
                <p className="m-0 text-xs font-semibold text-[#202223]">Dirección principal</p>
                <p className="m-0 mt-0.5 text-xs text-[#6d7175]">
                  Ubicación física de tu negocio.
                </p>
              </div>
              <span aria-hidden className="text-[#9aa0a6]">›</span>
            </div>
          </div>
        </section>

        <section
          aria-label="Valores predeterminados de la tienda"
          title={PROXIMAMENTE}
          className="rounded-2xl border border-[#e1e3e5] bg-white p-5 opacity-70"
        >
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="m-0 text-sm font-semibold text-[#202223]">
              Valores predeterminados de la tienda
            </h2>
            <span className="shrink-0 rounded-full bg-[#f3f3f3] px-2 py-0.5 text-[11px] font-semibold text-[#6d7175]">
              Próximamente
            </span>
          </div>
          <div className="flex items-center justify-between gap-3 border-b border-[#e1e3e5] pb-4">
            <p className="m-0 text-xs font-medium text-[#202223]">Visualización de la moneda</p>
            <span className="inline-flex cursor-not-allowed items-center rounded-md border border-[#e1e3e5] bg-[#f3f3f3] px-3 py-1 text-xs font-medium text-[#6d7175]">
              Sol peruano (PEN)
            </span>
          </div>
          <div className="pointer-events-none space-y-4 pt-4" aria-disabled="true">
            <label className="flex flex-col gap-1 text-xs font-medium text-[#303030]">
              Región predeterminada
              <select
                disabled
                defaultValue="PE"
                className="w-full rounded-[10px] border border-[#e1e3e5] bg-[#f3f3f3] px-3 py-2 text-xs text-[#6d7175]"
              >
                <option value="PE">Perú</option>
                <option value="CO">Colombia</option>
                <option value="MX">México</option>
                <option value="CL">Chile</option>
              </select>
            </label>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="flex flex-col gap-1 text-xs font-medium text-[#303030]">
                Sistema de unidades
                <select
                  disabled
                  defaultValue="metrico"
                  className="w-full rounded-[10px] border border-[#e1e3e5] bg-[#f3f3f3] px-3 py-2 text-xs text-[#6d7175]"
                >
                  <option value="metrico">Sistema métrico</option>
                  <option value="imperial">Sistema imperial</option>
                </select>
              </label>
              <label className="flex flex-col gap-1 text-xs font-medium text-[#303030]">
                Unidad de peso
                <select
                  disabled
                  defaultValue="kg"
                  className="w-full rounded-[10px] border border-[#e1e3e5] bg-[#f3f3f3] px-3 py-2 text-xs text-[#6d7175]"
                >
                  <option value="kg">Kilogramo (kg)</option>
                  <option value="g">Gramo (g)</option>
                  <option value="lb">Libra (lb)</option>
                  <option value="oz">Onza (oz)</option>
                </select>
              </label>
            </div>
            <label className="flex flex-col gap-1 text-xs font-medium text-[#303030]">
              Zona horaria
              <select
                disabled
                defaultValue="lima"
                className="w-full rounded-[10px] border border-[#e1e3e5] bg-[#f3f3f3] px-3 py-2 text-xs text-[#6d7175]"
              >
                <option value="lima">(GMT-05:00) Lima, Quito</option>
                <option value="santiago">(GMT-04:00) Santiago</option>
                <option value="cdmx">(GMT-06:00) Ciudad de México</option>
                <option value="bogota">(GMT-05:00) Bogotá</option>
              </select>
            </label>
          </div>
        </section>

        {slugLocal && !cargando && (
          <section className="rounded-2xl border border-[#e1e3e5] bg-white p-5">
            <p className="m-0 text-xl font-extrabold leading-6 text-[#303030]">
              Métodos de envío
            </p>
            <p className="mt-1 text-[13px] leading-5 text-[#565d6d]">
              Los activos aparecen en el checkout para que el cliente elija.
            </p>
            {metodos.length === 0 ? (
              <p className="mt-3 rounded-[10px] bg-[#f3f3f3] p-[10px] text-[13px] text-[#565d6d]">
                Sin métodos todavía: el checkout sigue funcionando sin costo de envío
                (S/ 0.00); tú coordinas la entrega con el cliente.
              </p>
            ) : (
              <ul className="m-0 mt-3 list-none divide-y divide-[#e8e8ed] rounded-[10px] border border-[#e8e8ed] p-0">
                {metodos.map((m) => (
                  <li key={m.id} className="flex items-center justify-between gap-2 px-3 py-2">
                    <span className="text-[14px] font-semibold text-[#303030]">{m.nombre}</span>
                    <span className="mono text-[#565d6d]">S/ {m.precio.toFixed(2)}</span>
                  </li>
                ))}
              </ul>
            )}
            <form onSubmit={onCrearMetodo} className="mt-3 flex flex-col gap-2">
              <div className="flex gap-2">
                <input
                  value={nombreMetodo}
                  onChange={(e) => setNombreMetodo(e.target.value)}
                  placeholder="Ej. Estándar"
                  maxLength={100}
                  className="min-w-0 flex-1 rounded-[10px] border border-[#e8e8ed] bg-white px-2 py-1.5 text-[14px] text-[#171a1f] outline-none focus:border-[#303030]"
                />
                <input
                  value={precioMetodo}
                  onChange={(e) => setPrecioMetodo(e.target.value)}
                  placeholder="9.90"
                  inputMode="decimal"
                  maxLength={12}
                  className="mono w-24 rounded-[10px] border border-[#e8e8ed] bg-white px-2 py-1.5 text-[14px] text-[#171a1f] outline-none focus:border-[#303030]"
                />
                <button
                  type="submit"
                  disabled={guardandoMetodo || !nombreMetodo.trim()}
                  className="btn shrink-0"
                  style={{ width: 'auto', background: '#303030', borderColor: '#303030', color: '#fff' }}
                >
                  {guardandoMetodo ? '…' : 'Agregar'}
                </button>
              </div>
              {msgMetodo && <p className="m-0 text-[13px] font-semibold text-[#0d5926]">{msgMetodo}</p>}
              <p className="m-0 text-[12px] text-[#565d6d]">
                Precio en soles. Solo el propietario puede crear métodos.
              </p>
            </form>
          </section>
        )}

        <div className="flex items-center justify-end pt-1">
          <button
            type="button"
            onClick={guardarDescripcion}
            disabled={!sucia || guardando || !tienda}
            title={sucia ? 'Guardar descripción' : 'Sin cambios'}
            className="btn btn-primary"
            style={{ width: 'auto' }}
          >
            {guardando ? 'Guardando…' : 'Guardar cambios'}
          </button>
        </div>
        </div>
      </div>
    </AdminShell>
  );
}
