import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { Link2 } from 'lucide-react';
import { useAuth } from '../../features/auth/AuthContext';
import { slugActivo } from '../../features/equipo/api';
import { detalleCliente, listarClientes, type Cliente } from '../../features/clientes/api';
import AdminShell from '../../shared/components/AdminShell';

type Filtro = 'todos' | 'conPedidos' | 'sinPedidos';

/** Iniciales para el avatar (2 letras). */
function iniciales(c: Cliente): string {
  const base = (c.nombre?.trim() || c.apellido?.trim() || c.email).trim();
  const partes = base.split(/\s+/).filter(Boolean);
  if (partes.length >= 2) return (partes[0][0] + partes[1][0]).toUpperCase();
  if (partes.length === 1 && partes[0].length >= 2) return partes[0].slice(0, 2).toUpperCase();
  return c.email.slice(0, 2).toUpperCase();
}

/** "hace X días/meses" a partir de una fecha ISO. */
function relativo(fecha: string): string {
  const d = new Date(fecha);
  if (Number.isNaN(d.getTime())) return '';
  const diffMs = Date.now() - d.getTime();
  const dias = Math.floor(diffMs / 86_400_000);
  if (dias < 1) return 'hoy';
  if (dias < 30) return `hace ${dias} ${dias === 1 ? 'día' : 'días'}`;
  const meses = Math.floor(dias / 30);
  if (meses < 12) return `hace ${meses} ${meses === 1 ? 'mes' : 'meses'}`;
  const anios = Math.floor(meses / 12);
  return `hace ${anios} ${anios === 1 ? 'año' : 'años'}`;
}

function nombreCompleto(c: Cliente): string {
  return [c.nombre, c.apellido].filter(Boolean).join(' ').trim() || c.email;
}

/** Clientes: quién se registró en tu vitrina (solo lectura). */
export default function ClientesPage() {
  const { accessToken, restaurando } = useAuth();
  const [clientes, setClientes] = useState<Cliente[] | null>(null);
  const [elegido, setElegido] = useState<Cliente | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [busqueda, setBusqueda] = useState('');
  const [filtro, setFiltro] = useState<Filtro>('todos');
  const slug = slugActivo();

  useEffect(() => {
    if (!accessToken) return;
    listarClientes(accessToken)
      .then((cs) => {
        setClientes(cs);
        if (cs.length === 1) setElegido(cs[0]);
      })
      .catch((err: unknown) => setError(err instanceof Error ? err.message : 'No se pudo cargar'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessToken]);

  if (restaurando) return <p className="muted">Restaurando sesión…</p>;
  if (!accessToken) return <Navigate to="/login" replace />;

  async function verFicha(id: number) {
    setError(null);
    try {
      setElegido(await detalleCliente(accessToken as string, id));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'No se pudo cargar');
    }
  }

  const filtrados = useMemo(() => {
    if (!clientes) return [];
    const q = busqueda.trim().toLowerCase();
    return clientes.filter((c) => {
      if (filtro === 'conPedidos' && c.pedidos === 0) return false;
      if (filtro === 'sinPedidos' && c.pedidos > 0) return false;
      if (q) {
        const hay = `${c.nombre ?? ''} ${c.apellido ?? ''} ${c.email}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [clientes, busqueda, filtro]);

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

  const chips: Array<{ id: Filtro; etiqueta: string }> = [
    { id: 'todos', etiqueta: 'Todos' },
    { id: 'conPedidos', etiqueta: 'Con pedidos' },
    { id: 'sinPedidos', etiqueta: 'Sin pedidos' },
  ];

  const conteos = useMemo(() => {
    const lista = clientes ?? [];
    return {
      todos: lista.length,
      conPedidos: lista.filter((c) => c.pedidos > 0).length,
      sinPedidos: lista.filter((c) => c.pedidos === 0).length,
    } as Record<Filtro, number>;
  }, [clientes]);

  return (
    <AdminShell>
      <div className="page-head" style={{ flexWrap: 'wrap' }}>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="m-0">Clientes</h2>
            {clientes && (
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-[#0d5926]/20 bg-[#f0f7f2] px-2.5 py-0.5 text-xs font-semibold text-[#0d5926]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#0d5926]" />
                {clientes.length} {clientes.length === 1 ? 'cuenta' : 'cuentas'}
              </span>
            )}
          </div>
          <p className="muted small" style={{ margin: '4px 0 0' }}>
            Cuentas creadas en tu vitrina · Tienda activa: <b>{slug ?? 'ninguna'}</b>
          </p>
        </div>
        <button
          type="button"
          onClick={() => void alCopiarEnlace()}
          title="Copiar enlace de tu vitrina"
          className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[#e1e3e5] bg-white px-3.5 py-2 text-xs font-semibold text-[#6d7175] shadow-sm transition hover:text-[#202223] sm:w-auto"
        >
          <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
          Vitrina
        </button>
      </div>

      {error && <p className="banner banner-error">{error}</p>}
      {aviso && <p className="banner">{aviso}</p>}

      {!clientes && !error && <p className="muted">Cargando…</p>}

      {clientes && clientes.length === 0 && (
        <div className="card" style={{ maxWidth: 480, margin: '0 auto', textAlign: 'center' }}>
          <div
            className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-full bg-[#f6f6f7] text-[#6d7175]"
            aria-hidden="true"
          >
            <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z"
              />
            </svg>
          </div>
          <h3 className="m-0 text-[13px] font-bold text-[#202223]">Aún nadie se registró</h3>
          <p className="muted small mt-1 leading-relaxed">
            Comparte tu tienda (<span className="font-medium text-[#202223] select-all">/t/{slug}</span>)
            y aparecerán aquí.
          </p>
        </div>
      )}

      {clientes && clientes.length > 0 && (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12 xl:items-start">
          {/* Columna izquierda: filtros + tabla */}
          <div className="space-y-4 xl:col-span-8">
            {/* Barra de herramientas */}
            <div className="flex flex-col gap-3 rounded-xl border border-[#e1e3e5] bg-white p-3 shadow-sm md:flex-row md:items-center md:justify-between">
              <div className="relative w-full md:w-80">
                <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-[#6d7175]">
                  <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                </span>
                <input
                  type="text"
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                  placeholder="Buscar por nombre o correo"
                  className="w-full rounded-lg border border-[#e1e3e5] bg-[#f6f6f7] py-1.5 pl-9 pr-3 text-xs text-[#202223] outline-none placeholder-[#6d7175] focus:border-[#0d5926] focus:ring-1 focus:ring-[#0d5926]"
                />
              </div>
              <div className="flex w-full items-center gap-1.5 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:w-auto md:pb-0">
                {chips.map((ch) => {
                  const activo = filtro === ch.id;
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => setFiltro(ch.id)}
                      className={`min-h-[38px] shrink-0 whitespace-nowrap rounded-lg border px-3 py-1 text-xs font-semibold transition-colors ${
                        activo
                          ? 'border-[#0d5926]/30 bg-[#f0f7f2] text-[#0d5926] shadow-xs'
                          : 'border-[#e1e3e5] bg-white text-[#6d7175] hover:bg-[#f6f6f7] hover:text-[#202223]'
                      }`}
                    >
                      {ch.etiqueta} ({conteos[ch.id] ?? 0})
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Tabla (desktop) */}
            <div className="hidden overflow-hidden rounded-xl border border-[#e1e3e5] bg-white shadow-sm md:block">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="border-b border-[#e1e3e5] bg-[#f6f6f7] text-[11px] font-semibold uppercase tracking-wider text-[#6d7175]">
                      <th className="px-4 py-3">Cliente</th>
                      <th className="px-4 py-3">Teléfono</th>
                      <th className="px-3 py-3 text-center">Pedidos</th>
                      <th className="px-4 py-3">Desde</th>
                      <th className="px-3 py-3 text-center">Marketing</th>
                      <th className="px-4 py-3 text-right">Acción</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e1e3e5] text-xs">
                    {filtrados.length === 0 && (
                      <tr>
                        <td colSpan={6} className="px-4 py-6 text-center text-[#6d7175]">
                          Sin resultados para esta búsqueda o filtro.
                        </td>
                      </tr>
                    )}
                    {filtrados.map((c) => {
                      const seleccionado = elegido?.id === c.id;
                      return (
                        <tr
                          key={c.id}
                          onClick={() => verFicha(c.id)}
                          className={`cursor-pointer transition-colors ${
                            seleccionado
                              ? 'border-l-4 border-l-[#0d5926] bg-[#f0f7f2]'
                              : 'hover:bg-[#fafafa]'
                          }`}
                        >
                          <td className="px-4 py-3.5">
                            <div className="flex items-center gap-3">
                              <div
                                className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full text-xs font-bold text-white shadow-xs ${
                                  seleccionado ? 'bg-[#0d5926]' : 'bg-[#202223]'
                                }`}
                              >
                                {iniciales(c)}
                              </div>
                              <div className="min-w-0 truncate">
                                <p className="flex items-center gap-1.5 font-semibold text-[#202223]">
                                  {nombreCompleto(c)}
                                  {seleccionado && (
                                    <span className="h-2 w-2 rounded-full bg-[#0d5926]" title="Seleccionado" />
                                  )}
                                </p>
                                <p className="text-[11px] text-[#6d7175]">{c.email}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3.5 font-medium text-[#202223]">
                            {c.telefono || '—'}
                          </td>
                          <td className="px-3 py-3.5 text-center">
                            <span
                              className={`inline-flex items-center justify-center rounded-full px-2 py-0.5 text-xs font-semibold ${
                                c.pedidos > 0
                                  ? 'bg-[#f6f6f7] text-[#202223] border border-[#e1e3e5]'
                                  : 'bg-[#f6f6f7] text-[#6d7175] border border-[#e1e3e5]'
                              }`}
                            >
                              {c.pedidos}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 text-[#6d7175]">
                            {new Date(c.creadoEn).toLocaleDateString('es-PE', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                            })}
                          </td>
                          <td className="px-3 py-3.5 text-center">
                            {c.aceptaMarketing ? (
                              <span className="inline-flex items-center rounded-full border border-[#0d5926]/30 bg-[#f0f7f2] px-2 py-0.5 text-[11px] font-semibold text-[#0d5926]">
                                Sí
                              </span>
                            ) : (
                              <span className="inline-flex items-center rounded-full border border-[#e1e3e5] bg-[#f6f6f7] px-2 py-0.5 text-[11px] font-medium text-[#6d7175]">
                                No
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3.5 text-right">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                void verFicha(c.id);
                              }}
                              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                                seleccionado
                                  ? 'border border-[#0d5926] bg-white text-[#0d5926] shadow-2xs hover:bg-[#f0f7f2]'
                                  : 'border border-transparent text-[#6d7175] hover:border-[#e1e3e5] hover:bg-[#f6f6f7] hover:text-[#202223]'
                              }`}
                            >
                              Ver ficha
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#e1e3e5] bg-[#f6f6f7] p-3 text-xs text-[#6d7175]">
                <span>
                  Mostrando {filtrados.length} de {clientes.length}{' '}
                  {clientes.length === 1 ? 'cliente registrado' : 'clientes registrados'}
                </span>
              </div>
            </div>

            {/* Móvil: tarjetas apiladas; tocan para ver la ficha abajo */}
            <div className="flex flex-col gap-3 md:hidden">
              {filtrados.length === 0 && (
                <div className="card">
                  <p className="m-0 text-center text-xs text-[#6d7175]">
                    Sin resultados para esta búsqueda o filtro.
                  </p>
                </div>
              )}
              {filtrados.map((c) => {
                const seleccionado = elegido?.id === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => void verFicha(c.id)}
                    className={`block w-full rounded-xl border bg-white p-4 text-left shadow-sm transition-colors ${
                      seleccionado ? 'border-[#0d5926]' : 'border-[#e1e3e5]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-[#202223] text-xs font-bold text-white">
                        {iniciales(c)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="m-0 truncate text-[14px] font-bold text-[#202223]">
                          {nombreCompleto(c)}
                        </p>
                        <p className="m-0 truncate text-[11px] text-[#6d7175]">{c.email}</p>
                      </div>
                      <span
                        className={`inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          c.pedidos > 0
                            ? 'border border-[#e1e3e5] bg-[#f6f6f7] text-[#202223]'
                            : 'border border-[#e1e3e5] bg-[#f6f6f7] text-[#6d7175]'
                        }`}
                      >
                        {c.pedidos} {c.pedidos === 1 ? 'pedido' : 'pedidos'}
                      </span>
                    </div>
                    <p className="m-0 mt-2 text-[11px] text-[#6d7175]">
                      {c.telefono || 'Sin teléfono'} · {c.aceptaMarketing ? 'Acepta marketing' : 'Sin marketing'}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Columna derecha: ficha del cliente */}
          <div className="xl:col-span-4">
            {elegido ? (
              <div className="space-y-4">
                <div className="rounded-xl border border-[#e1e3e5] bg-white p-5 shadow-sm">
                  <div className="flex items-start justify-between border-b border-[#e1e3e5] pb-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-full bg-[#0d5926] text-lg font-bold text-white shadow-sm">
                        {iniciales(elegido)}
                      </div>
                      <div>
                        <h2 className="text-base font-bold leading-snug text-[#202223]">
                          {nombreCompleto(elegido)}
                        </h2>
                        <p className="text-xs text-[#6d7175]">
                          {elegido.pedidos > 0 ? 'Cliente con compras' : 'Aún sin compras'}
                        </p>
                        <span className="mt-1 inline-flex items-center rounded border border-[#0d5926]/30 bg-[#f0f7f2] px-2 py-0.5 text-[10px] font-semibold text-[#0d5926]">
                          ● Registrado
                        </span>
                      </div>
                    </div>
                    <span className="rounded-md border border-[#e1e3e5] bg-[#f6f6f7] px-2 py-1 text-[11px] font-medium text-[#6d7175]">
                      ID: #{elegido.id}
                    </span>
                  </div>

                  <div className="space-y-3 text-xs">
                    <div className="flex items-center justify-between border-b border-[#f6f6f7] py-1">
                      <span className="text-[#6d7175]">Correo electrónico</span>
                      <span className="select-all font-medium text-[#202223]">{elegido.email}</span>
                    </div>
                    <div className="flex items-center justify-between border-b border-[#f6f6f7] py-1">
                      <span className="text-[#6d7175]">Teléfono celular</span>
                      <span className="font-medium text-[#202223]">{elegido.telefono || '—'}</span>
                    </div>
                    <div className="flex items-center justify-between border-b border-[#f6f6f7] py-1">
                      <span className="text-[#6d7175]">Fecha de registro</span>
                      <span className="font-medium text-[#202223]">
                        {new Date(elegido.creadoEn).toLocaleDateString('es-PE', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })}{' '}
                        <span className="text-[#6d7175]">({relativo(elegido.creadoEn)})</span>
                      </span>
                    </div>
                    <div className="flex items-center justify-between border-b border-[#f6f6f7] py-1">
                      <span className="text-[#6d7175]">Pedidos totales</span>
                      <span className="inline-flex items-center gap-1 rounded bg-[#f0f7f2] px-2 py-0.5 font-bold text-[#0d5926]">
                        {elegido.pedidos} {elegido.pedidos === 1 ? 'pedido' : 'pedidos'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between border-b border-[#f6f6f7] py-1">
                      <span className="text-[#6d7175]">Marketing por email</span>
                      {elegido.aceptaMarketing ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0d5926]">
                          <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                          </svg>
                          Suscrito
                        </span>
                      ) : (
                        <span className="text-[11px] font-medium text-[#6d7175]">No suscrito</span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-start gap-2 rounded-lg border border-[#e1e3e5] bg-[#f6f6f7] p-3 text-[11px] text-[#6d7175]">
                    <svg className="mt-0.5 h-4 w-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <span>La cuenta la gestiona el propio cliente en la vitrina. No es posible editar sus credenciales directamente.</span>
                  </div>

                  <div>
                    <Link
                      to="/tienda/pedidos"
                      className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#0d5926]/30 bg-[#f0f7f2] px-4 py-2.5 text-xs font-semibold text-[#0d5926] no-underline"
                    >
                      <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                      </svg>
                      Ver pedidos de la tienda
                    </Link>
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-[#e1e3e5] bg-white p-5 text-center shadow-xs">
                <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-full bg-[#f6f6f7] text-[#6d7175]">
                  <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
                  </svg>
                </div>
                <h3 className="text-xs font-bold text-[#202223]">Selecciona un cliente</h3>
                <p className="mt-1 text-[11px] leading-relaxed text-[#6d7175]">
                  Toca un cliente para ver su ficha completa.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </AdminShell>
  );
}