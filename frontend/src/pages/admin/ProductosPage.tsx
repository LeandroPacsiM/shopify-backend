import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { Eye, ImagePlus, Link2, Plus, Search, Tag } from 'lucide-react';
import { useAuth } from '../../features/auth/AuthContext';
import { slugActivo } from '../../features/equipo/api';
import { listarProductos, type Producto } from '../../features/productos/api';
import AdminShell from '../../shared/components/AdminShell';

/** Productos: cabecera con acciones reales, filtros por estado con
 * conteos reales, buscador, tabla en desktop y tarjetas en móvil. */
export default function ProductosPage() {
  const { accessToken, restaurando } = useAuth();
  const [productos, setProductos] = useState<Producto[] | null>(null);
  const [q, setQ] = useState('');
  const [estado, setEstado] = useState('');
  const [seleccion, setSeleccion] = useState<Set<number>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const slug = slugActivo();

  useEffect(() => {
    if (!accessToken) return;
    Promise.all([
      listarProductos(accessToken, 'activo'),
      listarProductos(accessToken, 'borrador'),
      listarProductos(accessToken, 'archivado'),
    ])
      .then(([a, b, c]) => {
        setProductos([...a, ...b, ...c]);
        setError(null);
      })
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : 'No se pudo cargar');
        setProductos([]);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessToken]);

  const visibles = useMemo(() => {
    if (!productos) return productos;
    const texto = q.trim().toLowerCase();
    return productos.filter(
      (p) =>
        (!estado || p.estado === estado) &&
        (!texto || p.titulo.toLowerCase().includes(texto) || p.slug.toLowerCase().includes(texto)),
    );
  }, [productos, q, estado]);

  const conteos = useMemo(() => {
    const c: Record<string, number> = { '': 0, activo: 0, borrador: 0, archivado: 0 };
    for (const p of productos ?? []) {
      c[''] += 1;
      if (p.estado in c) c[p.estado] += 1;
    }
    return c;
  }, [productos]);

  const FILTROS = [
    { id: '', label: 'Todos' },
    { id: 'activo', label: 'Activos' },
    { id: 'borrador', label: 'Borradores' },
    { id: 'archivado', label: 'Archivados' },
  ] as const;

  if (restaurando) return <p className="muted">Restaurando sesión…</p>;
  if (!accessToken) return <Navigate to="/login" replace />;

  function alternarTodos() {
    if (!visibles || visibles.length === 0) return;
    setSeleccion((s) => {
      const todos = visibles.every((p) => s.has(p.id));
      return todos ? new Set() : new Set(visibles.map((p) => p.id));
    });
  }

  function alternarUno(id: number) {
    setSeleccion((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  }

  async function alCopiarEnlace() {
    if (!slug) return;
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/t/${slug}`);
      setError(null);
      setAviso('Enlace de tu vitrina copiado.');
    } catch {
      setError('No se pudo copiar el enlace.');
    }
  }

  return (
    <AdminShell>
      {/* Cabecera */}
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <Tag size={20} className="text-[#303030]" />
          <h1 className="m-0 text-sm font-semibold text-[#1a1a1a]">Productos</h1>
          {productos && (
            <span className="badge whitespace-nowrap" style={{ width: 'auto' }}>
              {productos.length} {productos.length === 1 ? 'producto' : 'productos'}
            </span>
          )}
        </div>
        <div className="flex w-full flex-wrap items-center gap-2 text-xs sm:w-auto">
          {slug && (
            <>
              <a
                href={`/t/${slug}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#d4d4d4] bg-white px-3 py-1.5 font-medium text-[#303030] no-underline shadow-[0_1px_0_rgba(0,0,0,0.05)] transition hover:bg-neutral-50"
              >
                <Eye size={14} className="text-[#5c5f62]" />
                <span>Ver como</span>
              </a>
              <button
                type="button"
                onClick={() => void alCopiarEnlace()}
                title="Copiar enlace de tu vitrina"
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#d4d4d4] bg-white px-3 py-1.5 font-medium text-[#303030] shadow-[0_1px_0_rgba(0,0,0,0.05)] transition hover:bg-neutral-50"
              >
                <Link2 size={14} className="text-[#5c5f62]" />
                <span>Vitrina</span>
              </button>
            </>
          )}
          <Link
            to="/tienda/productos/nuevo"
            className="rounded-lg bg-[#1a1a1a] px-3.5 py-1.5 font-medium text-white no-underline shadow-sm transition hover:bg-[#303030]"
          >
            Agregar producto
          </Link>
        </div>
      </div>

      {error && <p className="banner banner-error">{error}</p>}
      {aviso && <p className="banner">{aviso}</p>}

      {/* Filtros por estado con conteos reales */}
      <div className="mb-3 flex gap-2 overflow-x-auto pb-0.5 md:flex-wrap">
        {FILTROS.map((f) => (
          <button
            key={f.id || 'todos'}
            type="button"
            onClick={() => setEstado(f.id)}
            className={`min-h-[38px] shrink-0 cursor-pointer items-center justify-center rounded-full px-4 text-[12px] transition-colors ${
              estado === f.id
                ? 'border border-[#303030] bg-[#303030] font-semibold text-white shadow-sm'
                : 'border border-[#e1e3e5] bg-white font-medium text-[#202223] hover:bg-[#f6f6f7]'
            }`}
          >
            {f.label}{conteos[f.id] != null ? ` (${conteos[f.id]})` : ''}
          </button>
        ))}
      </div>

      <section className="overflow-hidden rounded-xl border border-[#e1e3e5] bg-white shadow-sm">
        {/* Toolbar: solo buscador real (filtra lo ya cargado) */}
        <div className="flex items-center justify-between gap-3 border-b border-[#e1e3e5] px-3 py-2">
          <label className="relative block w-full max-w-xl flex-1">
            <Search size={14} className="pointer-events-none absolute inset-y-0 left-0 ml-2.5 self-center text-[#8c8c8c]" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Buscar por título o slug"
              className="block w-full rounded-md border-0 bg-transparent py-1 pl-8 text-xs text-[#1a1a1a] outline-none placeholder:text-[#8c8c8c] focus:ring-1 focus:ring-black"
            />
          </label>
        </div>

        {/* Tabla */}
        {!visibles && <p className="px-6 py-10 text-sm text-[#565d6d]">Cargando…</p>}

        {visibles && visibles.length === 0 && (
          <div className="flex flex-col items-start gap-4 px-6 py-12">
            <div className="max-w-md">
              <h2 className="m-0 mb-2 text-xl font-bold tracking-tight text-[#303030]">
                {productos && productos.length > 0 ? 'Sin resultados' : 'Agrega tus productos'}
              </h2>
              <p className="mb-6 text-sm font-normal leading-relaxed text-[#565d6d]">
                {productos && productos.length > 0
                  ? 'Ningún producto coincide con esa búsqueda o filtro.'
                  : 'Comienza por abastecer tu tienda con productos que a tus clientes les encantarán'}
              </p>
              {(!productos || productos.length === 0) && (
                <Link
                  to="/tienda/productos/nuevo"
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#202123] px-3.5 py-1.5 text-xs font-semibold text-white no-underline shadow transition hover:bg-black"
                >
                  <Plus size={14} />
                  <span>Agregar producto</span>
                </Link>
              )}
            </div>
          </div>
        )}

        {visibles && visibles.length > 0 && (
          <>
            {/* Desktop: tabla */}
            <div className="hidden overflow-x-auto md:block">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#e1e3e5] bg-[#f7f7f7] text-[11px] font-normal text-[#5c5f62]">
                  <th className="w-10 py-2.5 pl-4 pr-2" scope="col">
                    <input
                      type="checkbox"
                      checked={visibles.every((p) => seleccion.has(p.id))}
                      onChange={alternarTodos}
                      aria-label="Seleccionar todos"
                      className="h-4 w-4 rounded border-[#c9cccf] text-black focus:ring-black"
                    />
                  </th>
                  <th className="px-3 py-2.5 font-medium text-[#4a4a4a]" scope="col">Producto</th>
                  <th className="px-3 py-2.5 font-medium text-[#4a4a4a]" scope="col">Estado</th>
                  <th className="px-3 py-2.5 font-medium text-[#4a4a4a]" scope="col">Inventario</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e1e3e5]">
                {visibles.map((p) => (
                  <tr key={p.id} className="transition-colors hover:bg-[#f7f8f9]">
                    <td className="w-10 py-3 pl-4 pr-2 align-middle">
                      <input
                        type="checkbox"
                        checked={seleccion.has(p.id)}
                        onChange={() => alternarUno(p.id)}
                        aria-label={`Seleccionar ${p.titulo}`}
                        className="h-4 w-4 rounded border-[#c9cccf] text-black focus:ring-black"
                      />
                    </td>
                    <td className="px-3 py-3 align-middle">
                      <div className="flex items-center gap-3">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#d2d5d8] bg-[#f7f7f8]">
                          <ImagePlus size={18} className="text-[#9aa0a6]" />
                        </span>
                        <span className="min-w-0">
                          <Link
                            to={`/tienda/productos/${p.id}`}
                            className="block truncate text-xs font-medium text-[#1a1a1a] hover:underline"
                          >
                            {p.titulo}
                          </Link>
                          <span className="block truncate font-mono text-[11px] text-[#8c8c8c]">
                            {p.slug}
                          </span>
                        </span>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 align-middle">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${
                          p.estado === 'activo'
                            ? 'bg-[#cbf4c9] text-[#0d5926]'
                            : 'bg-[#f1f2f4] text-[#5c5f62]'
                        }`}
                      >
                        <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
                        {p.estado === 'activo' ? 'Activo' : p.estado === 'borrador' ? 'Borrador' : 'Archivado'}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 align-middle">
                      {p.inventario == null ? (
                        <span className="text-[#8c8c8c]">—</span>
                      ) : (
                        <span
                          className={p.inventario === 0 ? 'font-semibold text-[#d72c0d]' : 'font-medium text-[#303030]'}
                          title={p.inventario === 0 ? 'Agotado: registra inventario' : 'Unidades disponibles'}
                        >
                          {p.inventario} {p.inventario === 1 ? 'en existencias' : 'en existencias'}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>

            {/* Móvil: tarjetas apiladas, sin scroll horizontal */}
            <div className="flex flex-col gap-3 p-3 md:hidden">
              {visibles.map((p) => (
                <Link
                  key={p.id}
                  to={`/tienda/productos/${p.id}`}
                  className="block rounded-xl border border-[#e1e3e5] bg-white p-4 no-underline shadow-sm"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="min-w-0 truncate text-[14px] font-bold text-[#1a1a1a]">
                      {p.titulo}
                    </span>
                    <span
                      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${
                        p.estado === 'activo'
                          ? 'bg-[#cbf4c9] text-[#0d5926]'
                          : 'bg-[#f1f2f4] text-[#5c5f62]'
                      }`}
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
                      {p.estado === 'activo' ? 'Activo' : p.estado === 'borrador' ? 'Borrador' : 'Archivado'}
                    </span>
                  </div>
                  <p className="m-0 mt-1 truncate font-mono text-[11px] text-[#8c8c8c]">{p.slug}</p>
                  <p className="m-0 mt-2 text-[13px]">
                    {p.inventario == null ? (
                      <span className="text-[#8c8c8c]">Sin inventario registrado</span>
                    ) : (
                      <span className={p.inventario === 0 ? 'font-semibold text-[#d72c0d]' : 'font-medium text-[#303030]'}>
                        {p.inventario} {p.inventario === 1 ? 'en existencias' : 'en existencias'}
                      </span>
                    )}
                  </p>
                </Link>
              ))}
            </div>
          </>
        )}
      </section>
    </AdminShell>
  );
}
