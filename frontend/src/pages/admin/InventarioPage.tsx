import { Fragment, useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { ChevronDown, ImagePlus, Plus, Search } from 'lucide-react';
import { useAuth } from '../../features/auth/AuthContext';
import { listarProductos, listarVariantes, type Variante } from '../../features/productos/api';
import {
  listarNiveles,
  listarUbicaciones,
  moverStock,
  type Nivel,
  type TipoMovimiento,
  type Ubicacion,
} from '../../features/inventario/api';
import AdminShell from '../../shared/components/AdminShell';

interface Fila {
  key: string;
  varianteId: number;
  sku: string;
  productoTitulo: string;
  productoId: number;
  ubicacionId: number;
  ubicacionNombre: string;
  disponible: number;
  reservado: number;
}

/** Formulario de ajuste para una fila (entrada, salida o ajuste). */
function AjusteStock({
  fila,
  onListo,
  onError,
}: {
  fila: Fila;
  onListo: () => void;
  onError: (m: string) => void;
}) {
  const { accessToken } = useAuth();
  const [tipo, setTipo] = useState<TipoMovimiento>('entrada');
  const [cantidad, setCantidad] = useState('0');
  const [motivo, setMotivo] = useState('');
  const [moviendo, setMoviendo] = useState(false);

  async function onMover(e: FormEvent) {
    e.preventDefault();
    const cant = Number(String(cantidad).replace(',', '.'));
    if (!Number.isInteger(cant) || cant === 0) {
      onError('Cantidad entera distinta de cero.');
      return;
    }
    setMoviendo(true);
    try {
      await moverStock(accessToken as string, {
        varianteId: fila.varianteId,
        ubicacionId: fila.ubicacionId,
        tipo,
        cantidad: Math.abs(cant),
        motivo: motivo.trim() || undefined,
      });
      onListo();
    } catch (err: unknown) {
      onError(err instanceof Error ? err.message : 'No se pudo mover stock');
    } finally {
      setMoviendo(false);
    }
  }

  return (
    <form onSubmit={onMover} className="flex flex-wrap items-end gap-2">
      <label className="block">
        <span className="mb-1 block text-[11px] font-medium text-[#6d7175]">Movimiento</span>
        <span className="relative block">
          <select
            value={tipo}
            onChange={(e) => setTipo(e.target.value as TipoMovimiento)}
            className="cursor-pointer appearance-none rounded-lg border border-[#c9cccf] bg-white py-1.5 pl-3 pr-8 text-xs text-[#202223] outline-none"
          >
            <option value="entrada">Entrada</option>
            <option value="salida">Salida</option>
            <option value="ajuste">Ajuste</option>
          </select>
          <ChevronDown size={14} className="pointer-events-none absolute inset-y-0 right-0 my-auto mr-2 text-gray-500" />
        </span>
      </label>
      <label className="block">
        <span className="mb-1 block text-[11px] font-medium text-[#6d7175]">Cantidad</span>
        <input
          value={cantidad}
          onChange={(e) => setCantidad(e.target.value.replace(/[^0-9]/g, ''))}
          inputMode="numeric"
          className="w-24 rounded-lg border border-[#c9cccf] bg-white px-2.5 py-1.5 text-xs text-[#202223] outline-none"
        />
      </label>
      <label className="block min-w-[200px] flex-1">
        <span className="mb-1 block text-[11px] font-medium text-[#6d7175]">Motivo (opcional)</span>
        <input
          value={motivo}
          onChange={(e) => setMotivo(e.target.value)}
          maxLength={255}
          className="w-full rounded-lg border border-[#c9cccf] bg-white px-2.5 py-1.5 text-xs text-[#202223] outline-none"
        />
      </label>
      <button
        type="submit"
        disabled={moviendo}
        className="rounded-lg bg-[#1a1a1a] px-3.5 py-1.5 text-xs font-medium text-white transition hover:bg-[#303030] disabled:opacity-50"
      >
        {moviendo ? 'Guardando...' : 'Registrar'}
      </button>
      <span className="pb-1 text-[11px] text-[#6d7175]">
        {fila.ubicacionNombre} · {fila.sku}
      </span>
    </form>
  );
}

/** Inventario estilo Shopify: tabla por variante y ubicacion con stock real
 * (disponible + reservado) y ajuste con entrada/salida. */
export default function InventarioPage() {
  const { accessToken, restaurando } = useAuth();
  const [ubicaciones, setUbicaciones] = useState<Ubicacion[] | null>(null);
  const [niveles, setNiveles] = useState<Nivel[] | null>(null);
  const [variantes, setVariantes] = useState<Map<number, { sku: string; titulo: string; productoId: number }>>(new Map());
  const [q, setQ] = useState('');
  const [seleccion, setSeleccion] = useState<Set<string>>(new Set());
  const [expandida, setExpandida] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(true);
  /** Sucursal activa del listado: SIEMPRE hay una elegida (primera la primera
   * vez; luego se recuerda la última elegida en localStorage). */
  const [sucursalFiltro, setSucursalFiltro] = useState<number>(() => {
    const guardada = Number(localStorage.getItem('inventarioSucursalId'));
    return Number.isFinite(guardada) && guardada > 0 ? guardada : 0;
  });

  /** Fija la sucursal y la recuerda para las próximas visitas. */
  function elegirSucursal(id: number) {
    setSucursalFiltro(id);
    localStorage.setItem('inventarioSucursalId', String(id));
  }

  async function recargar(token: string) {
    const [ubs, nivs] = await Promise.all([listarUbicaciones(token), listarNiveles(token)]);
    const prods = (
      await Promise.all([
        listarProductos(token, 'activo'),
        listarProductos(token, 'borrador'),
        listarProductos(token, 'archivado'),
      ])
    ).flat();
    const mapa = new Map<number, { sku: string; titulo: string; productoId: number }>();
    await Promise.all(
      prods.map(async (p) => {
        const vs: Variante[] = await listarVariantes(token, p.id).catch(() => []);
        vs.forEach((v) =>
          mapa.set(v.id, { sku: v.sku || 'Sin nombre', titulo: p.titulo, productoId: p.id }),
        );
      }),
    );
    setUbicaciones(ubs.filter((u) => u.activo));
    // La sucursal recordada existe; si no (cambiaste de tienda o la borraron),
    // la primera activa toma el relevo.
    const ids = ubs.filter((u) => u.activo).map((u) => u.id);
    setSucursalFiltro((actual) =>
      actual > 0 && ids.includes(actual) ? actual : (ids[0] ?? 0),
    );
    setNiveles(nivs);
    setVariantes(mapa);
  }

  useEffect(() => {
    if (!accessToken) return;
    setCargando(true);
    recargar(accessToken)
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : 'No se pudo cargar');
        setUbicaciones([]);
        setNiveles([]);
      })
      .finally(() => setCargando(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessToken]);

  const filas: Fila[] | null = useMemo(() => {
    if (!ubicaciones || !niveles) return null;
    const porNivel = new Map<string, Nivel>();
    niveles.forEach((n) => porNivel.set(n.varianteId + ':' + n.ubicacionId, n));
    const out: Fila[] = [];
    variantes.forEach((info, varianteId) => {
      ubicaciones
        .filter((u) => u.id === sucursalFiltro)
        .forEach((u) => {
          const n = porNivel.get(varianteId + ':' + u.id);
          out.push({
            key: varianteId + ':' + u.id,
            varianteId: varianteId,
            sku: info.sku,
            productoTitulo: info.titulo,
            productoId: info.productoId,
            ubicacionId: u.id,
            ubicacionNombre: u.nombre,
            disponible: n ? n.disponible : 0,
            reservado: n ? n.reservado : 0,
          });
        });
    });
    return out.sort((a, b) =>
      a.productoTitulo.localeCompare(b.productoTitulo, 'es', { sensitivity: 'base' }),
    );
  }, [ubicaciones, niveles, variantes, sucursalFiltro]);

  const visibles = useMemo(() => {
    const texto = q.trim().toLowerCase();
    if (!filas || !texto) return filas;
    return filas.filter(
      (f) => f.productoTitulo.toLowerCase().includes(texto) || f.sku.toLowerCase().includes(texto),
    );
  }, [filas, q]);

  if (restaurando) return <p className="muted">Restaurando sesion...</p>;
  if (!accessToken) return <Navigate to="/login" replace />;

  async function trasMovimiento() {
    const nivs = await listarNiveles(accessToken as string);
    setNiveles(nivs);
    setMsg('Movimiento registrado.');
    setExpandida(null);
  }

  function alternarTodos() {
    if (!visibles || visibles.length === 0) return;
    setSeleccion((s) => {
      const todos = visibles.every((f) => s.has(f.key));
      return todos ? new Set() : new Set(visibles.map((f) => f.key));
    });
  }

  function alternarUno(id: string) {
    setSeleccion((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  }

  return (
    <AdminShell>
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#f1f2f4] text-[13px] font-bold text-[#303030]">
            I
          </span>
          <h1 className="m-0 text-sm font-semibold text-[#1a1a1a]">Inventario</h1>
          {/* Selector de sucursal: SIEMPRE una activa (se recuerda la última). */}
          {ubicaciones && ubicaciones.length > 0 && sucursalFiltro > 0 && (
            <span className="relative">
              <select
                value={sucursalFiltro}
                onChange={(e) => elegirSucursal(Number(e.target.value))}
                aria-label="Sucursal del inventario"
                className="cursor-pointer appearance-none rounded-full border border-zinc-200 bg-white py-1 pl-3 pr-8 text-[13px] font-medium text-zinc-800 shadow-sm outline-none hover:bg-zinc-50"
              >
                {ubicaciones.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.nombre}
                  </option>
                ))}
              </select>
              <ChevronDown size={14} className="pointer-events-none absolute inset-y-0 right-2 my-auto text-zinc-500" />
            </span>
          )}
        </div>
      </div>

      {msg && <p className="banner banner-ok">{msg}</p>}
      {error && <p className="banner banner-error">{error}</p>}

      {cargando && <p className="px-1 py-6 text-sm text-[#565d6d]">Cargando inventario...</p>}

      {!cargando && ubicaciones && ubicaciones.length === 0 && (
        <section className="rounded-xl border border-[#e1e3e5] bg-white p-8 text-center shadow-sm">
          <h2 className="m-0 mb-2 text-xl font-bold tracking-tight text-[#303030]">
            Aún no tienes sucursales
          </h2>
          <p className="mb-4 text-sm text-[#565d6d]">
            El stock vive por sucursal. Crea la primera en Configuración → Sucursales.
          </p>
          <Link
            to="/tienda/configuracion/sucursales"
            className="inline-block rounded-lg bg-[#1a1a1a] px-4 py-2 text-xs font-medium text-white transition hover:bg-[#303030] no-underline"
          >
            Ir a Sucursales
          </Link>
        </section>
      )}

      {!cargando && ubicaciones && ubicaciones.length > 0 && (
        <section className="overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-sm">
          <div className="flex items-center justify-between gap-3 border-b border-zinc-200 px-3.5 py-2.5">
            <div className="flex flex-1 items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-md bg-zinc-100 px-2.5 py-1 text-[13px] font-medium text-zinc-800">
                Todos
              </span>
              <label className="relative flex w-full max-w-xl flex-1 items-center">
                <Search size={16} className="pointer-events-none absolute left-2.5 text-zinc-400" />
                <input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Buscar y filtrar"
                  className="w-full rounded-md border border-transparent bg-transparent py-1 pl-8 pr-3 text-[13px] text-zinc-800 outline-none placeholder:text-zinc-500 hover:border-zinc-200 focus:border-zinc-300"
                />
              </label>
            </div>
          </div>

          {!visibles && <p className="px-8 py-10 text-sm text-[#565d6d]">Cargando...</p>}
          {visibles && visibles.length === 0 && (
            <div className="flex flex-col items-center gap-3 px-8 py-14 text-center">
              <p className="m-0 text-sm font-semibold text-[#303030]">
                Sin resultados para esa búsqueda.
              </p>
              <Link
                to="/tienda/productos/nuevo"
                className="inline-flex items-center gap-1.5 rounded-md bg-[#202123] px-3.5 py-1.5 text-xs font-semibold text-white no-underline hover:bg-black"
              >
                <Plus size={14} /> Agregar producto
              </Link>
            </div>
          )}
          {visibles && visibles.length > 0 && (
          <>
            {/* Desktop: tabla */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full border-collapse text-left text-[13px]">
                <thead>
                  <tr className="border-b border-zinc-200 bg-white font-medium text-zinc-600">
                    <th className="w-10 px-3.5 py-3 text-center" scope="col">
                      <input
                        type="checkbox"
                        checked={visibles.every((f) => seleccion.has(f.key))}
                        onChange={alternarTodos}
                        aria-label="Seleccionar todas"
                        className="h-4 w-4 cursor-pointer rounded border-zinc-300 text-zinc-900 focus:ring-0"
                      />
                    </th>
                    <th className="px-3 py-3 font-medium text-zinc-700" scope="col">Producto</th>
                    <th className="px-3 py-3 font-medium text-zinc-700" scope="col">Nombre</th>
                    <th className="px-3 py-3 text-right font-medium text-zinc-700" scope="col">
                      <span className="cursor-help underline decoration-zinc-400 decoration-dotted underline-offset-4" title="Reservado por pedidos sin despachar">
                        Comprometido
                      </span>
                    </th>
                    <th className="px-3 py-3 text-right font-medium text-zinc-700" scope="col">
                      <span
                        className="cursor-help underline decoration-zinc-400 decoration-dotted underline-offset-4"
                        title="Lo que puedes vender: existencias − comprometido"
                      >
                        Disponible
                      </span>
                    </th>
                    <th className="px-3 py-3 text-right font-medium text-zinc-700" scope="col">
                      <span
                        className="cursor-help underline decoration-zinc-400 decoration-dotted underline-offset-4"
                        title="Unidades físicas en la sede (disponible + comprometido)"
                      >
                        En existencias
                      </span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200 bg-white">
                  {visibles.map((f) => (
                    <Fragment key={f.key}>
                      <tr
                        onClick={() => setExpandida((e) => (e === f.key ? null : f.key))}
                        className="cursor-pointer transition hover:bg-zinc-50"
                      >
                        <td className="px-3.5 py-2.5 text-center" onClick={(e) => e.stopPropagation()}>
                          <input
                            type="checkbox"
                            checked={seleccion.has(f.key)}
                            onChange={() => alternarUno(f.key)}
                            aria-label={'Seleccionar ' + f.productoTitulo}
                            className="h-4 w-4 cursor-pointer rounded border-zinc-300 text-zinc-900 focus:ring-0"
                          />
                        </td>
                        <td className="px-3 py-2.5">
                          <div className="flex items-center gap-3">
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-md border border-[#d2d5d8] bg-zinc-900">
                              <ImagePlus size={16} className="text-neutral-400" />
                            </span>
                            <span className="min-w-0">
                              <Link
                                to={'/tienda/productos/' + f.productoId}
                                onClick={(e) => e.stopPropagation()}
                                className="block truncate text-[13.5px] font-medium text-zinc-900 hover:underline"
                              >
                                {f.productoTitulo}
                              </Link>
                              <span className="block truncate text-[11px] text-[#8c8c8c]">
                                {f.ubicacionNombre}
                              </span>
                            </span>
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5 font-mono text-xs text-zinc-600">{f.sku}</td>
                        <td className="whitespace-nowrap px-3 py-2.5 text-right text-zinc-800">{f.reservado}</td>
                        <td className="whitespace-nowrap px-3 py-2.5 text-right font-normal text-zinc-900">{f.disponible - f.reservado}</td>
                        <td className="whitespace-nowrap px-3 py-2.5 text-right text-zinc-900">{f.disponible}</td>
                      </tr>
                      {expandida === f.key && (
                        <tr className="bg-[#fafafa]">
                          <td colSpan={6} className="px-3.5 py-3">
                            <AjusteStock
                              fila={f}
                              onListo={trasMovimiento}
                              onError={(m) => setError(m)}
                            />
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Móvil: tarjetas apiladas; tocar expande el ajuste */}
            <div className="flex flex-col gap-3 p-3 md:hidden">
              {visibles.map((f) => {
                const vendible = f.disponible - f.reservado;
                const abierta = expandida === f.key;
                return (
                  <div
                    key={f.key}
                    className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm"
                  >
                    <button
                      type="button"
                      onClick={() => setExpandida((e) => (e === f.key ? null : f.key))}
                      aria-expanded={abierta}
                      className="block w-full cursor-pointer bg-transparent p-0 text-left"
                    >
                      <span className="block truncate text-[14px] font-bold text-zinc-900">
                        {f.productoTitulo}
                      </span>
                      <span className="mt-0.5 block truncate font-mono text-[11px] text-zinc-500">
                        {f.sku} · {f.ubicacionNombre}
                      </span>
                      <span className="mt-2 grid grid-cols-3 gap-2 text-center">
                        <span className="rounded-lg bg-zinc-50 px-1 py-2">
                          <span className="block text-[10px] font-bold uppercase tracking-wide text-zinc-500">Compr.</span>
                          <span className="block text-[15px] font-bold text-zinc-800">{f.reservado}</span>
                        </span>
                        <span className="rounded-lg bg-zinc-50 px-1 py-2">
                          <span className="block text-[10px] font-bold uppercase tracking-wide text-zinc-500">Dispon.</span>
                          <span className={`block text-[15px] font-bold ${vendible === 0 ? 'text-[#d72c0d]' : 'text-zinc-900'}`}>{vendible}</span>
                        </span>
                        <span className="rounded-lg bg-zinc-50 px-1 py-2">
                          <span className="block text-[10px] font-bold uppercase tracking-wide text-zinc-500">Existen.</span>
                          <span className="block text-[15px] font-bold text-zinc-900">{f.disponible}</span>
                        </span>
                      </span>
                      <span className="mt-2 block text-[11px] font-semibold text-[#0d5926]">
                        {abierta ? 'Ocultar ajuste' : 'Tocar para ajustar stock'}
                      </span>
                    </button>
                    {abierta && (
                      <div className="mt-3 border-t border-zinc-100 pt-3">
                        <AjusteStock
                          fila={f}
                          onListo={trasMovimiento}
                          onError={(m) => setError(m)}
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </>
          )}
        </section>
      )}
    </AdminShell>
  );
}
