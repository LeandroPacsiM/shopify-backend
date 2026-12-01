import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { ChevronLeft, MapPin, Plus, Search, Store as StoreIcon } from 'lucide-react';
import { useAuth } from '../../features/auth/AuthContext';
import { slugActivo } from '../../features/equipo/api';
import { crearUbicacion, listarUbicaciones, type Ubicacion } from '../../features/inventario/api';
import { obtenerTienda, type TiendaDetalle } from '../../features/tienda/api';
import AdminShell from '../../shared/components/AdminShell';
import SettingsSidebar from '../../shared/components/SettingsSidebar';

const inputClaro =
  'w-full rounded-lg border border-[#c9cccf] bg-white px-3 py-2 text-xs text-[#202223] outline-none transition placeholder:text-[#9aa0a6] hover:border-[#8c9196] focus:border-[#303030]';

/** Configuración → Sucursales (espejo de Shopify): lista real de ubicaciones
 * con estado, y creación con nombre + dirección opcional. La edición y la
 * desactivación llegan después (backend aún no las tiene). */
export default function SucursalesPage() {
  const { accessToken, restaurando } = useAuth();
  const slugLocal = slugActivo();

  const [sucursales, setSucursales] = useState<Ubicacion[] | null>(null);
  const [tienda, setTienda] = useState<TiendaDetalle | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [busqueda, setBusqueda] = useState('');

  const [formAbierto, setFormAbierto] = useState(false);
  const [nombre, setNombre] = useState('');
  const [direccion, setDireccion] = useState('');
  const [ciudad, setCiudad] = useState('');
  const [pais, setPais] = useState('');
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    if (!accessToken) return;
    obtenerTienda(accessToken)
      .then(setTienda)
      .catch(() => {});
    listarUbicaciones(accessToken)
      .then((l) => {
        setSucursales(l);
        setError(null);
      })
      .catch((err: unknown) =>
        setError(err instanceof Error ? err.message : 'No se pudieron cargar las sucursales'),
      );
  }, [accessToken]);

  const visibles = useMemo(() => {
    const lista = sucursales ?? [];
    const q = busqueda.trim().toLowerCase();
    if (!q) return lista;
    return lista.filter((s) =>
      [s.nombre, s.direccion ?? '', s.ciudad ?? '', s.pais ?? '']
        .join(' ')
        .toLowerCase()
        .includes(q),
    );
  }, [sucursales, busqueda]);

  const activas = (sucursales ?? []).filter((s) => s.activo).length;

  async function crear(e: FormEvent) {
    e.preventDefault();
    if (!nombre.trim() || guardando) return;
    setGuardando(true);
    setError(null);
    setMsg(null);
    try {
      const s = await crearUbicacion(accessToken as string, {
        nombre: nombre.trim(),
        direccion: direccion.trim() || undefined,
        ciudad: ciudad.trim() || undefined,
        pais: pais.trim() || undefined,
      });
      setSucursales((l) => [...(l ?? []), s]);
      setNombre('');
      setDireccion('');
      setCiudad('');
      setPais('');
      setFormAbierto(false);
      setMsg(`Sucursal "${s.nombre}" creada. Ya puedes registrarle inventario en Productos → Inventario.`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'No se pudo crear la sucursal');
    } finally {
      setGuardando(false);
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
          activo="sucursales"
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
          <h1 className="m-0 text-xl font-bold tracking-tight text-[#202223]">Sucursales</h1>
          <p className="mt-1 text-xs text-[#6d7175]">
            {sucursales === null
              ? 'Cargando sucursales…'
              : `Tienes ${activas} ${activas === 1 ? 'sucursal activa' : 'sucursales activas'}. El inventario se registra por sucursal en Productos → Inventario.`}
          </p>
        </div>

        {msg && <p className="banner banner-ok">{msg}</p>}
        {error && <p className="banner banner-error">{error}</p>}

        {/* Crear sucursal: nombre requerido; dirección opcional (Shopify la pide,
            nosotros la dejamos opcional hasta validar envíos desde sucursal). */}
        {formAbierto ? (
          <form
            onSubmit={crear}
            className="space-y-3 rounded-xl border border-[#e1e3e5] bg-white p-4 shadow-sm"
          >
            <span className="block text-xs font-semibold text-[#202223]">Nueva sucursal</span>
            <label className="block">
              <span className="mb-1 block text-[11px] font-medium text-[#6d7175]">Nombre</span>
              <input
                required
                autoFocus
                maxLength={255}
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                placeholder="Ej. Almacén central"
                className={inputClaro}
              />
            </label>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <label className="block">
                <span className="mb-1 block text-[11px] font-medium text-[#6d7175]">
                  Dirección (opcional)
                </span>
                <input
                  maxLength={255}
                  value={direccion}
                  onChange={(e) => setDireccion(e.target.value)}
                  placeholder="Av. Siempre Viva 742"
                  className={inputClaro}
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-[11px] font-medium text-[#6d7175]">
                  Ciudad (opcional)
                </span>
                <input
                  maxLength={100}
                  value={ciudad}
                  onChange={(e) => setCiudad(e.target.value)}
                  placeholder="Lima"
                  className={inputClaro}
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-[11px] font-medium text-[#6d7175]">
                  País (opcional)
                </span>
                <input
                  maxLength={100}
                  value={pais}
                  onChange={(e) => setPais(e.target.value)}
                  placeholder="Perú"
                  className={inputClaro}
                />
              </label>
            </div>
            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setFormAbierto(false)}
                className="rounded-lg border border-[#d2d5d8] bg-white px-3 py-1.5 text-xs font-medium text-[#202223] transition hover:bg-[#f6f6f7]"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={guardando || !nombre.trim()}
                title={!nombre.trim() ? 'Escribe el nombre de la sucursal primero' : undefined}
                className="flex items-center gap-1.5 rounded-md bg-[#202123] px-3.5 py-1.5 text-xs font-semibold text-white shadow transition enabled:hover:bg-black disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Plus size={14} />
                {guardando ? 'Creando…' : 'Crear sucursal'}
              </button>
            </div>
          </form>
        ) : (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setFormAbierto(true)}
              className="flex items-center gap-1.5 rounded-md bg-[#202123] px-3.5 py-1.5 text-xs font-semibold text-white shadow transition hover:bg-black"
            >
              <Plus size={14} />
              Sucursal
            </button>
          </div>
        )}

        {/* Lista de sucursales: nombre + dirección (si tiene) + estado real. */}
        {sucursales !== null && (
          <section className="overflow-hidden rounded-xl border border-[#e1e3e5] bg-white shadow-sm">
            <div className="flex items-center gap-2 border-b border-[#e1e3e5] px-3.5 py-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-md bg-[#f6f6f7] px-2.5 py-1 text-[13px] font-medium text-[#303030]">
                Todas
              </span>
              <label className="relative flex w-full max-w-md flex-1 items-center">
                <Search size={16} className="pointer-events-none absolute left-2.5 text-zinc-400" />
                <input
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                  placeholder="Buscar y filtrar"
                  className="w-full rounded-md border border-transparent bg-transparent py-1 pl-8 pr-3 text-[13px] text-[#202223] outline-none placeholder:text-zinc-500 hover:border-zinc-200 focus:border-zinc-300"
                />
              </label>
            </div>

            {visibles.length === 0 ? (
              <p className="m-0 px-3.5 py-8 text-center text-[13px] text-[#6d7175]">
                {(sucursales ?? []).length === 0
                  ? 'Aún no tienes sucursales. Crea la primera para registrar inventario.'
                  : 'Ninguna sucursal coincide con la búsqueda.'}
              </p>
            ) : (
              <ul className="m-0 list-none divide-y divide-[#e1e3e5] p-0">
                {visibles.map((s) => (
                  <li key={s.id} className="flex items-center gap-3 px-4 py-3">
                    <span
                      aria-hidden
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#e1e3e5] bg-[#fafafa]"
                    >
                      <StoreIcon size={16} className="text-[#6d7175]" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13.5px] font-medium text-[#202223]">
                        {s.nombre}
                      </span>
                      {(s.direccion || s.ciudad || s.pais) && (
                        <span className="mt-0.5 flex items-center gap-1 truncate text-[11px] text-[#6d7175]">
                          <MapPin size={11} className="shrink-0" aria-hidden />
                          {[s.direccion, s.ciudad, s.pais].filter(Boolean).join(', ')}
                        </span>
                      )}
                    </span>
                    {s.activo ? (
                      <span className="shrink-0 rounded-full border border-[#c3e3cc] bg-[#f0f7f2] px-2 py-0.5 text-[11px] font-medium text-[#0d5926]">
                        Activa
                      </span>
                    ) : (
                      <span className="shrink-0 rounded-full border border-[#e1e3e5] bg-[#f6f6f7] px-2 py-0.5 text-[11px] font-medium text-[#6d7175]">
                        Inactiva
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
      </div>
    </AdminShell>
  );
}
