import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { Eye, ImagePlus, Plus, Search, Tag } from 'lucide-react';
import { useAuth } from '../../features/auth/AuthContext';
import { slugActivo } from '../../features/equipo/api';
import { listarProductos, type Producto } from '../../features/productos/api';
import AdminShell from '../../shared/components/AdminShell';

/** Productos tal cual Shopify: cabecera con acciones, toolbar y tabla.
 * Real: filas (todas: activo+borrador+archivado), estado, inventario
 * (vendible del back, rojo en 0), buscador, Ver como, Agregar.
 * Visual por ahora: Importar/Exportar. */
export default function ProductosPage() {
  const { accessToken, restaurando } = useAuth();
  const [productos, setProductos] = useState<Producto[] | null>(null);
  const [q, setQ] = useState('');
  const [seleccion, setSeleccion] = useState<Set<number>>(new Set());
  const [error, setError] = useState<string | null>(null);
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
    const texto = q.trim().toLowerCase();
    if (!productos || !texto) return productos;
    return productos.filter(
      (p) => p.titulo.toLowerCase().includes(texto) || p.slug.toLowerCase().includes(texto),
    );
  }, [productos, q]);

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

  return (
    <AdminShell>
      {/* Cabecera */}
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Tag size={20} className="text-[#303030]" />
          <h1 className="m-0 text-sm font-semibold text-[#1a1a1a]">Productos</h1>
        </div>
        <div className="flex items-center gap-2 text-xs">
          {slug && (
            <a
              href={`/t/${slug}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#d4d4d4] bg-white px-3 py-1.5 font-medium text-[#303030] no-underline shadow-[0_1px_0_rgba(0,0,0,0.05)] transition hover:bg-neutral-50"
            >
              <Eye size={14} className="text-[#5c5f62]" />
              <span>Ver como</span>
            </a>
          )}
          <button
            type="button"
            title="Importar (disponible próximamente)"
            className="rounded-lg border border-[#d4d4d4] bg-white px-3 py-1.5 font-medium text-[#303030] shadow-[0_1px_0_rgba(0,0,0,0.05)] transition hover:bg-neutral-50"
          >
            Importar
          </button>
          <button
            type="button"
            title="Exportar (disponible próximamente)"
            className="rounded-lg border border-[#d4d4d4] bg-white px-3 py-1.5 font-medium text-[#303030] shadow-[0_1px_0_rgba(0,0,0,0.05)] transition hover:bg-neutral-50"
          >
            Exportar
          </button>
          <Link
            to="/tienda/productos/nuevo"
            className="rounded-lg bg-[#1a1a1a] px-3.5 py-1.5 font-medium text-white no-underline shadow-sm transition hover:bg-[#303030]"
          >
            Agregar producto
          </Link>
        </div>
      </div>

      {error && <p className="banner banner-error">{error}</p>}

      <section className="overflow-hidden rounded-xl border border-[#e1e3e5] bg-white shadow-sm">
        {/* Toolbar */}
        <div className="flex items-center justify-between gap-3 border-b border-[#e1e3e5] px-3 py-2">
          <div className="flex flex-1 items-center gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-md border border-transparent bg-[#f1f2f4] px-3 py-1 text-xs font-semibold text-[#1a1a1a]">
              Todos
            </span>
            <label className="relative block w-full max-w-xl flex-1">
              <Search size={14} className="pointer-events-none absolute inset-y-0 left-0 ml-2.5 self-center text-[#8c8c8c]" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Buscar y filtrar"
                className="block w-full rounded-md border-0 bg-transparent py-1 pl-8 text-xs text-[#1a1a1a] outline-none placeholder:text-[#8c8c8c] focus:ring-1 focus:ring-black"
              />
            </label>
          </div>
        </div>

        {/* Tabla */}
        {!visibles && <p className="px-6 py-10 text-sm text-[#565d6d]">Cargando…</p>}

        {visibles && visibles.length === 0 && (
          <div className="flex flex-col items-center justify-between gap-10 px-8 py-14 md:flex-row">
            <div className="max-w-md">
              <h2 className="m-0 mb-2 text-xl font-bold tracking-tight text-[#303030]">
                Agrega tus productos
              </h2>
              <p className="mb-6 text-sm font-normal leading-relaxed text-[#565d6d]">
                Comienza por abastecer tu tienda con productos que a tus clientes les encantarán
              </p>
              <div className="flex items-center gap-2.5">
                <Link
                  to="/tienda/productos/nuevo"
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#202123] px-3.5 py-1.5 text-xs font-semibold text-white no-underline shadow transition hover:bg-black"
                >
                  <Plus size={14} />
                  <span>Agregar producto</span>
                </Link>
              </div>
            </div>
            <div className="grid w-[250px] shrink-0 grid-cols-2 gap-2.5">
              {[
                { etiqueta: 'Ropa', inicial: 'R' },
                { etiqueta: 'Calzado', inicial: 'Z' },
                { etiqueta: 'Accesorios', inicial: 'A' },
                { etiqueta: 'Hogar', inicial: 'H' },
              ].map((c) => (
                <div
                  key={c.etiqueta}
                  className="flex h-24 flex-col items-center justify-center gap-1 rounded-lg border border-gray-100 bg-[#f7f7f8] p-3 shadow-sm"
                >
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#e1e3e5] text-sm font-bold text-[#565d6d]">
                    {c.inicial}
                  </span>
                  <span className="text-[11px] font-medium text-[#565d6d]">{c.etiqueta}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {visibles && visibles.length > 0 && (
          <div className="overflow-x-auto">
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
                        className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium ${
                          p.estado === 'activo'
                            ? 'bg-[#cbf4c9] text-[#0d5926]'
                            : 'bg-[#f1f2f4] text-[#5c5f62]'
                        }`}
                      >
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
        )}
      </section>
    </AdminShell>
  );
}
