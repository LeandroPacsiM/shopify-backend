import { useCallback, useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { Archive, ArchiveRestore, ChevronLeft, ChevronRight, Link2, Loader2, XCircle } from 'lucide-react';
import { useAuth } from '../../features/auth/AuthContext';
import { slugActivo } from '../../features/equipo/api';
import {
  archivarPedido,
  cancelarPedido,
  claseEstadoAdmin,
  etiquetaEstadoPedido,
  listarPedidos,
  type PaginaPedidos,
} from '../../features/pedidos/api';
import AdminShell from '../../shared/components/AdminShell';

/* Solo estados con flujo real (2026-12-01): el pedido nace pagado
 * (pago simulado), y desde ahí solo puede cancelarse. Pendiente,
 * en preparación, enviado, entregado y reembolsado no tienen flujo
 * que los produzca todavía (sin UI de despachos ni de reembolsos);
 * vuelven cuando exista su flujo. */
const ESTADOS: Array<{ id: string; label: string }> = [
  { id: '', label: 'Todos' },
  { id: 'pagado', label: 'Pagados' },
  { id: 'cancelado', label: 'Cancelados' },
];

/** Pedidos de la tienda (RF-ADMIN-03): el dueño ve qué se compró en su
 * vitrina, con estado, cliente y total. Cancelar/archivar usan el API
 * real (reglas de negocio en el back). */
export default function PedidosAdminPage() {
  const { accessToken, restaurando } = useAuth();
  const slug = slugActivo();
  const [pagina, setPagina] = useState<PaginaPedidos | null>(null);
  const [estado, setEstado] = useState('');
  const [conteos, setConteos] = useState<Record<string, number>>({});
  const [page, setPage] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState<number | null>(null);

  const cargar = useCallback(() => {
    if (!accessToken || !slug) return;
    listarPedidos(accessToken, slug, { estado: estado || null, page, size: 20 })
      .then(setPagina)
      .catch((err: unknown) =>
        setError(err instanceof Error ? err.message : 'No se pudo cargar los pedidos'),
      );
    // Contadores reales por estado (peticiones livianas de 1 elemento).
    const otros = ['', 'pagado', 'cancelado'].filter((e) => e !== estado);
    Promise.all(otros.map((e) => listarPedidos(accessToken, slug, { estado: e || null, page: 0, size: 1 }).catch(() => null)))
      .then((res) => {
        setConteos((prev) => {
          const sig = { ...prev };
          otros.forEach((e, i) => {
            if (res[i]) sig[e] = res[i].totalElements;
          });
          return sig;
        });
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessToken, slug, estado, page]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  // El total de la página vigente completa los conteos del filtro actual.
  useEffect(() => {
    if (pagina) setConteos((prev) => ({ ...prev, [estado]: pagina.totalElements }));
  }, [pagina, estado]);

  if (restaurando) return <p className="muted">Restaurando sesión…</p>;
  if (!accessToken) return <Navigate to="/login" replace />;
  if (!slug) {
    return (
      <AdminShell>
        <div className="card">
          <p className="m-0">
            Elige primero tu tienda en <Link to="/tiendas">Mis tiendas</Link> para ver sus pedidos.
          </p>
        </div>
      </AdminShell>
    );
  }

  async function alCancelar(id: number, numero: string) {
    if (!accessToken || !slug) return;
    if (!window.confirm(`¿Cancelar el pedido #${numero}? El comprador verá el cambio en su cuenta.`)) {
      return;
    }
    setOcupado(id);
    setError(null);
    try {
      await cancelarPedido(accessToken, slug, id);
      setAviso(`Pedido #${numero} cancelado.`);
      cargar();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'No se pudo cancelar');
    } finally {
      setOcupado(null);
    }
  }

  async function alArchivar(id: number, numero: string, archivar: boolean) {
    if (!accessToken || !slug) return;
    setOcupado(id);
    setError(null);
    try {
      await archivarPedido(accessToken, slug, id, archivar);
      setAviso(`Pedido #${numero} ${archivar ? 'archivado' : 'desarchivado'}.`);
      cargar();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'No se pudo archivar');
    } finally {
      setOcupado(null);
    }
  }

  async function alCopiarEnlace() {
    if (!slug) return;
    const url = `${window.location.origin}/t/${slug}`;
    try {
      await navigator.clipboard.writeText(url);
      setError(null);
      setAviso('Enlace de tu vitrina copiado.');
    } catch {
      setError('No se pudo copiar el enlace.');
    }
  }

  const contenido = pagina?.content ?? [];

  return (
    <AdminShell>
      <div className="page-head" style={{ flexWrap: 'wrap' }}>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="m-0">Pedidos</h2>
            {pagina && (
              <span className="badge whitespace-nowrap" style={{ width: 'auto' }}>
                {pagina.totalElements} {pagina.totalElements === 1 ? 'pedido' : 'pedidos'}
              </span>
            )}
          </div>
          <p className="muted small" style={{ margin: '4px 0 0' }}>
            Compras de tu vitrina · Tienda activa: <b>{slug}</b>
          </p>
        </div>
        <button
          type="button"
          onClick={() => void alCopiarEnlace()}
          title="Copiar enlace de tu vitrina"
          className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-full border border-[#e1e3e5] bg-white px-3 py-2.5 text-[12px] font-bold text-[#565d6d] transition-colors hover:text-[#303030] sm:w-auto"
        >
          <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
          Vitrina
        </button>
      </div>

      {/* Filtro por estado, con conteos reales (como el diseño Stitch) */}
      <div className="mb-3 flex gap-2 overflow-x-auto pb-0.5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:flex-wrap">
        {ESTADOS.map((e) => (
          <button
            key={e.id || 'todos'}
            type="button"
            onClick={() => {
              setEstado(e.id);
              setPage(0);
            }}
            className={`min-h-[38px] shrink-0 cursor-pointer items-center justify-center rounded-full px-4 text-[12px] transition-colors ${
              estado === e.id
                ? 'border border-[#303030] bg-[#303030] font-semibold text-white shadow-sm'
                : 'border border-[#e1e3e5] bg-white font-medium text-[#202223] hover:bg-[#f6f6f7]'
            }`}
          >
            {e.label}{conteos[e.id] != null ? ` (${conteos[e.id]})` : ''}
          </button>
        ))}
      </div>

      {error && <p className="banner banner-error">{error}</p>}
      {aviso && <p className="banner">{aviso}</p>}
      {!pagina && !error && <p className="muted">Cargando…</p>}

      {pagina && contenido.length === 0 && (
        <div className="card">
          {estado ? (
            <p className="m-0">Ningún pedido con ese estado todavía.</p>
          ) : (
            <p className="m-0">
              Aún no hay pedidos. Comparte tu tienda (<span className="mono small">/t/{slug}</span>)
              y aparecerán aquí.
            </p>
          )}
        </div>
      )}

      {contenido.length > 0 && (
        <>
          {/* Desktop: tabla */}
          <div className="card hidden overflow-x-auto md:block">
            <table className="w-full border-collapse text-[13px]">
              <thead>
                <tr className="border-b border-[#e8e8ed] text-left text-[11px] uppercase tracking-wider text-[#565d6d]">
                  <th className="px-3 py-2 font-bold">Pedido</th>
                  <th className="px-3 py-2 font-bold">Fecha</th>
                  <th className="px-3 py-2 font-bold">Cliente</th>
                  <th className="px-3 py-2 font-bold">Estado</th>
                  <th className="px-3 py-2 text-right font-bold">Total</th>
                  <th className="px-3 py-2 text-right font-bold">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {contenido.map((p) => (
                  <tr key={p.id} className="border-b border-[#f1f2f4] last:border-none">
                    <td className="px-3 py-2.5 font-bold text-[#303030]">#{p.numeroPedido}</td>
                    <td className="px-3 py-2.5 text-[#565d6d]">{fechaCorta(p.realizadoEn)}</td>
                    <td className="px-3 py-2.5 text-[#565d6d]">{p.emailContacto ?? '—'}</td>
                    <td className="px-3 py-2.5">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${claseEstadoAdmin(p.estado)}`}
                      >
                        <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
                        {etiquetaEstadoPedido(p.estado)}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-right font-bold text-[#303030]">
                      {formatoSoles(p.total)}
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <span className="inline-flex items-center gap-1.5">
                        {ocupado === p.id && <Loader2 className="h-4 w-4 animate-spin text-[#565d6d]" aria-hidden="true" />}
                        {['pendiente', 'pagado'].includes(p.estado.trim().toLowerCase()) && (
                          <button
                            type="button"
                            onClick={() => void alCancelar(p.id, p.numeroPedido)}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#fbe9e7] px-3 py-1.5 text-[11px] font-bold text-[#a33a2a] transition-colors hover:brightness-95"
                            title="Solo pendientes o pagados sin despacho"
                          >
                            <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                            Cancelar
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => void alArchivar(p.id, p.numeroPedido, true)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#f1f2f4] px-3 py-1.5 text-[11px] font-bold text-[#565d6d] transition-colors hover:brightness-95"
                          title="Archiva el pedido para limpiar el panel"
                        >
                          <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                          Archivar
                        </button>
                        <button
                          type="button"
                          onClick={() => void alArchivar(p.id, p.numeroPedido, false)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#f1f2f4] px-3 py-1.5 text-[11px] font-bold text-[#565d6d] transition-colors hover:brightness-95"
                          title="Vuelve a mostrar el pedido en el panel"
                        >
                          <ArchiveRestore className="h-3.5 w-3.5" aria-hidden="true" />
                          Desarchivar
                        </button>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Móvil: tarjetas apiladas, sin scroll horizontal */}
          <div className="flex flex-col gap-3 md:hidden">
            {contenido.map((p) => (
              <div key={p.id} className="card" style={{ margin: 0 }}>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[15px] font-bold text-[#303030]">#{p.numeroPedido}</span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${claseEstadoAdmin(p.estado)}`}
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
                    {etiquetaEstadoPedido(p.estado)}
                  </span>
                </div>
                <p className="muted small m-0 mt-1">
                  {fechaCorta(p.realizadoEn)} · {p.emailContacto ?? 'Sin correo'}
                </p>
                <p className="m-0 mt-2 text-[20px] font-extrabold text-[#303030]">
                  {formatoSoles(p.total)}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {ocupado === p.id && <Loader2 className="h-4 w-4 animate-spin text-[#565d6d]" aria-hidden="true" />}
                  {['pendiente', 'pagado'].includes(p.estado.trim().toLowerCase()) && (
                    <button
                      type="button"
                      onClick={() => void alCancelar(p.id, p.numeroPedido)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#fbe9e7] px-3 py-2 text-[12px] font-bold text-[#a33a2a]"
                    >
                      <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      Cancelar
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => void alArchivar(p.id, p.numeroPedido, true)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#f1f2f4] px-3 py-2 text-[12px] font-bold text-[#565d6d]"
                  >
                    <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                    Archivar
                  </button>
                  <button
                    type="button"
                    onClick={() => void alArchivar(p.id, p.numeroPedido, false)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#f1f2f4] px-3 py-2 text-[12px] font-bold text-[#565d6d]"
                  >
                    <ArchiveRestore className="h-3.5 w-3.5" aria-hidden="true" />
                    Desarchivar
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Paginación */}
      {pagina && pagina.totalPages > 1 && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <span className="muted small">
            Página {pagina.number + 1} de {pagina.totalPages} · {pagina.totalElements} pedidos
          </span>
          <span className="muted small">
            Página {pagina.number + 1} de {pagina.totalPages} · {pagina.totalElements} pedidos
          </span>
          <span className="flex gap-2">
            <button
              type="button"
              disabled={pagina.number === 0}
              onClick={() => setPage((n) => Math.max(0, n - 1))}
              className="btn"
              style={{ padding: '6px 12px' }}
            >
              <ChevronLeft className="inline h-4 w-4" aria-hidden="true" /> Anterior
            </button>
            <button
              type="button"
              disabled={pagina.number + 1 >= pagina.totalPages}
              onClick={() => setPage((n) => n + 1)}
              className="btn"
              style={{ padding: '6px 12px' }}
            >
              Siguiente <ChevronRight className="inline h-4 w-4" aria-hidden="true" />
            </button>
          </span>
        </div>
      )}
    </AdminShell>
  );
}

function fechaCorta(iso: string | null): string {
  if (!iso) return '—';
  const f = new Date(iso);
  if (Number.isNaN(f.getTime())) return '—';
  return f.toLocaleDateString('es-PE', { day: '2-digit', month: 'short', year: 'numeric' });
}

function formatoSoles(valor: number): string {
  return new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN' }).format(valor);
}
