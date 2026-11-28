import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { ChevronDown, Eye, LayoutGrid, Plus, Search, X } from 'lucide-react';
import { useAuth } from '../../features/auth/AuthContext';
import { slugActivo } from '../../features/equipo/api';
import { listarProductos, type Producto } from '../../features/productos/api';
import { productosDeColeccion } from '../../vitrina/gummi/api';
import type { CardProducto } from '../../vitrina/gummi/tipos';
import {
  asignarProducto,
  crearColeccion,
  editarColeccion,
  listarColecciones,
  quitarProducto,
  type Coleccion,
} from '../../features/colecciones/api';
import { slugDesdeTitulo } from '../../features/productos/api';
import AdminShell from '../../shared/components/AdminShell';

/** Colecciones manuales: crear, renombrar, activar y asignar productos
 * (categorías simples para filtrar en la tienda; sin reglas automáticas). */
export default function ColeccionesPage() {
  const { accessToken, restaurando } = useAuth();
  const [colecciones, setColecciones] = useState<Coleccion[] | null>(null);
  const [productos, setProductos] = useState<Producto[]>([]);
  const [asignados, setAsignados] = useState<Map<number, CardProducto[]>>(new Map());
  const [q, setQ] = useState('');
  const [expandida, setExpandida] = useState<number | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [nuevoTitulo, setNuevoTitulo] = useState('');
  const [creando, setCreando] = useState(false);
  const [editando, setEditando] = useState<{ titulo: string; descripcion: string } | null>(null);
  const [agregarId, setAgregarId] = useState('');
  const slug = slugActivo();

  async function recargar(token: string) {
    const cols = await listarColecciones(token);
    const prods = (
      await Promise.all([
        listarProductos(token, 'activo'),
        listarProductos(token, 'borrador'),
        listarProductos(token, 'archivado'),
      ])
    ).flat();
    const mapa = new Map<number, CardProducto[]>();
    await Promise.all(
      cols.map(async (c) => {
        try {
          mapa.set(c.id, await productosDeColeccion(slug ?? '', c.slug));
        } catch {
          mapa.set(c.id, []);
        }
      }),
    );
    setColecciones(cols);
    setProductos(prods);
    setAsignados(mapa);
  }

  useEffect(() => {
    if (!accessToken) return;
    recargar(accessToken).catch((err: unknown) => {
      setError(err instanceof Error ? err.message : 'No se pudo cargar');
      setColecciones([]);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessToken]);

  const visibles = useMemo(() => {
    const texto = q.trim().toLowerCase();
    if (!colecciones || !texto) return colecciones;
    return colecciones.filter(
      (c) => c.titulo.toLowerCase().includes(texto) || c.slug.toLowerCase().includes(texto),
    );
  }, [colecciones, q]);

  if (restaurando) return <p className="muted">Restaurando sesión…</p>;
  if (!accessToken) return <Navigate to="/login" replace />;

  async function onCrear(e: FormEvent) {
    e.preventDefault();
    const titulo = nuevoTitulo.trim();
    if (!titulo) return;
    setCreando(true);
    setError(null);
    try {
      await crearColeccion(accessToken as string, { titulo, slug: slugDesdeTitulo(titulo) });
      setNuevoTitulo('');
      await recargar(accessToken as string);
      setMsg('Colección creada.');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'No se pudo crear');
    } finally {
      setCreando(false);
    }
  }

  async function onGuardarEdicion(c: Coleccion) {
    if (!editando) return;
    setError(null);
    try {
      await editarColeccion(accessToken as string, c.id, {
        titulo: editando.titulo.trim() || c.titulo,
        descripcion: editando.descripcion.trim() || null,
      });
      setEditando(null);
      await recargar(accessToken as string);
      setMsg('Colección actualizada.');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar');
    }
  }

  async function onAlternarActiva(c: Coleccion) {
    setError(null);
    try {
      await editarColeccion(accessToken as string, c.id, { activo: !c.activo });
      await recargar(accessToken as string);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'No se pudo cambiar el estado');
    }
  }

  async function onAsignar(c: Coleccion) {
    const productoId = Number(agregarId);
    if (!productoId) return;
    setError(null);
    try {
      const actual = asignados.get(c.id) ?? [];
      await asignarProducto(accessToken as string, c.id, { productoId, posicion: actual.length });
      setAgregarId('');
      await recargar(accessToken as string);
      setMsg('Producto agregado a la colección.');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'No se pudo agregar');
    }
  }

  async function onQuitar(c: Coleccion, productoId: number) {
    setError(null);
    try {
      await quitarProducto(accessToken as string, c.id, productoId);
      await recargar(accessToken as string);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'No se pudo quitar');
    }
  }

  function candidatos(c: Coleccion): Producto[] {
    const dentro = new Set((asignados.get(c.id) ?? []).map((p) => p.id));
    return productos.filter((p) => !dentro.has(p.id));
  }

  return (
    <AdminShell>
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <LayoutGrid size={20} className="text-zinc-900" />
          <h1 className="m-0 text-sm font-semibold text-[#1a1a1a]">Colecciones</h1>
        </div>
        {slug && (
          <a
            href={`/t/${slug}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#d4d4d4] bg-white px-3 py-1.5 text-xs font-medium text-[#303030] no-underline shadow-[0_1px_0_rgba(0,0,0,0.05)] transition hover:bg-neutral-50"
          >
            <Eye size={14} className="text-[#565d6d]" />
            Ver como
          </a>
        )}
      </div>

      {msg && <p className="banner banner-ok">{msg}</p>}
      {error && <p className="banner banner-error">{error}</p>}

      <section className="overflow-hidden rounded-xl border border-[#e1e3e5] bg-white shadow-sm">
        <div className="flex items-center justify-between gap-3 border-b border-[#e1e3e5] px-3.5 py-2.5">
          <form onSubmit={onCrear} className="flex w-full max-w-md items-center gap-2">
            <input
              value={nuevoTitulo}
              onChange={(e) => setNuevoTitulo(e.target.value)}
              placeholder="Nueva colección (ej. Verano)"
              maxLength={255}
              className="w-full rounded-md border border-transparent bg-[#f6f6f7] px-3 py-1.5 text-xs text-[#303030] outline-none placeholder:text-[#565d6d] focus:border-[#d1d1d1] focus:bg-white"
            />
            <button
              type="submit"
              disabled={creando || !nuevoTitulo.trim()}
              className="flex shrink-0 items-center gap-1.5 rounded-lg bg-[#1a1a1a] px-3.5 py-1.5 text-xs font-medium text-white transition hover:bg-[#303030] disabled:opacity-50"
            >
              <Plus size={14} />
              {creando ? 'Creando…' : 'Crear'}
            </button>
          </form>
          <label className="relative hidden w-full max-w-[220px] items-center gap-2 sm:flex">
            <Search size={14} className="pointer-events-none absolute left-2.5 text-[#565d6d]" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Buscar…"
              className="w-full rounded-md border border-transparent bg-transparent py-1 pl-8 pr-2 text-xs text-[#303030] outline-none placeholder:text-[#8c8c8c] hover:border-[#e1e3e5] focus:border-[#d1d1d1]"
            />
          </label>
        </div>

        {!visibles && <p className="px-6 py-10 text-sm text-[#565d6d]">Cargando…</p>}

        {visibles && visibles.length === 0 && (
          <p className="px-6 py-10 text-center text-sm text-[#565d6d]">
            Sin colecciones todavía. Créala arriba: sirve para filtrar por categoría en tu tienda.
          </p>
        )}

        {visibles && visibles.length > 0 && (
          <ul className="m-0 list-none divide-y divide-[#f0f0f0] p-0">
            {visibles.map((c) => {
              const items = asignados.get(c.id) ?? [];
              const abierta = expandida === c.id;
              return (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setExpandida(abierta ? null : c.id);
                      setEditando(
                        abierta
                          ? null
                          : { titulo: c.titulo, descripcion: c.descripcion ?? '' },
                      );
                      setAgregarId('');
                    }}
                    className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-[#f7f8f9]"
                  >
                    <span className="flex min-w-0 items-center gap-3">
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-semibold text-[#1a1a1a]">
                          {c.titulo}
                        </span>
                        <span className="block truncate font-mono text-[11px] text-[#8c8c8c]">
                          {c.slug} · {items.length} producto(s)
                        </span>
                      </span>
                    </span>
                    <span className="flex shrink-0 items-center gap-2">
                      <span
                        className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium ${
                          c.activo ? 'bg-[#cbf4c9] text-[#0d5926]' : 'bg-[#f1f2f4] text-[#5c5f62]'
                        }`}
                      >
                        {c.activo ? 'Activa' : 'Pausada'}
                      </span>
                      <ChevronDown
                        size={14}
                        className={`text-[#565d6d] transition ${abierta ? 'rotate-180' : ''}`}
                      />
                    </span>
                  </button>
                  {abierta && (
                    <div className="border-t border-[#f0f0f0] bg-[#fafafa] px-4 py-3">
                      {editando && (
                        <div className="mb-3 flex flex-col gap-2 sm:flex-row">
                          <input
                            value={editando.titulo}
                            onChange={(e) => setEditando({ ...editando, titulo: e.target.value })}
                            maxLength={255}
                            placeholder="Título"
                            className="w-full rounded-lg border border-[#e1e3e5] bg-white px-3 py-1.5 text-xs text-[#202223] outline-none focus:border-[#303030]"
                          />
                          <input
                            value={editando.descripcion}
                            onChange={(e) => setEditando({ ...editando, descripcion: e.target.value })}
                            placeholder="Descripción (opcional)"
                            maxLength={500}
                            className="w-full rounded-lg border border-[#e1e3e5] bg-white px-3 py-1.5 text-xs text-[#202223] outline-none focus:border-[#303030]"
                          />
                          <span className="flex shrink-0 gap-1.5">
                            <button
                              type="button"
                              onClick={() => onGuardarEdicion(c)}
                              className="rounded-md bg-[#202123] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-black"
                            >
                              Guardar
                            </button>
                            <button
                              type="button"
                              onClick={() => onAlternarActiva(c)}
                              className="rounded-md border border-[#d1d1d1] bg-white px-3 py-1.5 text-xs font-semibold text-[#303030] transition hover:bg-[#f6f6f7]"
                            >
                              {c.activo ? 'Pausar' : 'Activar'}
                            </button>
                          </span>
                        </div>
                      )}
                      {items.length > 0 ? (
                        <ul className="m-0 mb-3 list-none space-y-1 p-0">
                          {items.map((p) => (
                            <li
                              key={p.id}
                              className="flex items-center justify-between gap-2 rounded-lg border border-[#e1e3e5] bg-white px-3 py-2"
                            >
                              <Link
                                to={`/t/${slug}/producto/${p.slug}`}
                                className="min-w-0 flex-1 truncate text-xs font-medium text-[#1a1a1a] no-underline hover:underline"
                                title="Ver en tienda"
                              >
                                {p.titulo}
                              </Link>
                              <span className="shrink-0 font-mono text-[11px] text-[#8c8c8c]">
                                {p.slug}
                              </span>
                              <button
                                type="button"
                                onClick={() => onQuitar(c, p.id)}
                                className="grid h-6 w-6 shrink-0 place-items-center rounded-full text-[#565d6d] transition hover:bg-[#f1f2f4] hover:text-[#d72c0d]"
                                aria-label={`Quitar ${p.titulo}`}
                              >
                                <X size={14} />
                              </button>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="mb-3 text-xs text-[#6d7175]">
                          Vacía: agrega productos para que filtre en tu tienda.
                        </p>
                      )}
                      {candidatos(c).length > 0 && (
                        <div className="flex gap-2">
                          <select
                            value={agregarId}
                            onChange={(e) => setAgregarId(e.target.value)}
                            className="w-full cursor-pointer rounded-lg border border-[#e1e3e5] bg-white px-3 py-1.5 text-xs text-[#202223] outline-none"
                          >
                            <option value="">Agregar producto…</option>
                            {candidatos(c).map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.titulo}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            disabled={!agregarId}
                            onClick={() => onAsignar(c)}
                            className="shrink-0 rounded-lg bg-[#1a1a1a] px-4 py-1.5 text-xs font-medium text-white transition hover:bg-[#303030] disabled:opacity-50"
                          >
                            Agregar
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </AdminShell>
  );
}
