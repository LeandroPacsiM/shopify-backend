import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Check, Gift, Heart, Lock, Minus, Plus, Recycle, ShieldCheck, ShoppingBag, TicketPercent, Trash2, Truck, X } from 'lucide-react';
import { IndiceCart } from '../../vitrina/indice/Cart';
import { agregarAlCarrito, cambiarCantidad, detalleProducto, listarProductos, obtenerCarrito, quitarLinea } from '../../vitrina/gummi/api';
import type { CardProducto, CarritoVitrina } from '../../vitrina/gummi/tipos';
import { acentoDe, formatoPrecio } from '../../vitrina/gummi/tipos';
import { useVitrinaCtx } from '../../vitrina/VitrinaContext';

/** Umbral mock de envío gratis (TODO(mock): el back aún no expone regla de envío gratis). */
const UMBRAL_ENVIO_GRATIS = 150;

/** Bolsa `/t/:slug/carrito`: líneas del back + subtotal. El header mínimo
 * ("Tu bolsa (N)" + X) lo pinta VitrinaLayout en modo carrito. */
export default function CarritoPage() {
  const { slug = '' } = useParams();
  const { tienda, esIndice, fijarCarrito } = useVitrinaCtx();
  const [carrito, setCarrito] = useState<CarritoVitrina | null>(null);
  const [productos, setProductos] = useState<CardProducto[]>([]);
  const [promo, setPromo] = useState<string | null>(() => {
    try {
      return localStorage.getItem(`cupon-${slug}`) || null;
    } catch {
      return null;
    }
  });
  const [codigo, setCodigo] = useState('');
  const [nota, setNota] = useState<string | null>(() => {
    try {
      return localStorage.getItem(`nota-${slug}`) || null;
    } catch {
      return null;
    }
  });
  const [borradorNota, setBorradorNota] = useState('');
  const [agregadoExtra, setAgregadoExtra] = useState(false);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    let viva = true;
    Promise.all([obtenerCarrito(slug), listarProductos(slug).catch(() => [])])
      .then(([c, ps]) => viva && (setCarrito(c), setProductos(ps as CardProducto[])))
      .catch(() => {})
      .finally(() => viva && setCargando(false));
    return () => {
      viva = false;
    };
  }, [slug]);

  // Contador del header persistente (la bolsa vive aquí).
  useEffect(() => {
    if (!carrito) return;
    fijarCarrito(carrito.lineas.reduce((n, l) => n + l.cantidad, 0));
  }, [carrito, fijarCarrito]);

  const lineas = carrito?.lineas ?? [];
  const [editando, setEditando] = useState<number | null>(null);

  async function alCambiar(varianteId: number, cantidad: number) {
    if (cantidad < 1 || editando !== null) return;
    const linea = lineas.find((l) => l.varianteId === varianteId);
    if (linea?.vendible != null && cantidad > linea.vendible) {
      return; // el tope real lo valida el back; aquí solo no disparamos el PATCH
    }
    setEditando(varianteId);
    try {
      setCarrito(await cambiarCantidad(slug, varianteId, cantidad));
    } catch {
      /* la bolsa se recarga al reabrir; el error no rompe la página */
    } finally {
      setEditando(null);
    }
  }

  async function alQuitar(varianteId: number) {
    if (editando !== null) return;
    setEditando(varianteId);
    try {
      setCarrito(await quitarLinea(slug, varianteId));
    } catch {
      /* idem */
    } finally {
      setEditando(null);
    }
  }

  function aplicarPromo() {
    const valor = codigo.trim().toUpperCase();
    if (!valor) return;
    try {
      localStorage.setItem(`cupon-${slug}`, valor);
    } catch {
      /* noop */
    }
    setPromo(valor);
    setCodigo('');
  }

  function quitarPromo() {
    try {
      localStorage.removeItem(`cupon-${slug}`);
    } catch {
      /* noop */
    }
    setPromo(null);
  }

  function guardarNota() {
    const valor = borradorNota.trim().slice(0, 250);
    try {
      if (valor) localStorage.setItem(`nota-${slug}`, valor);
      else localStorage.removeItem(`nota-${slug}`);
    } catch {
      /* noop */
    }
    setNota(valor || null);
  }

  async function agregarExtra(p: CardProducto) {
    if (agregadoExtra) return;
    try {
      const det = await detalleProducto(slug, p.slug);
      const v = det.variantes.find((x) => x.activo) ?? det.variantes[0];
      if (!v) return;
      setCarrito(await agregarAlCarrito(slug, v.id, 1));
      setAgregadoExtra(true);
    } catch {
      /* noop */
    }
  }

  const subtotal = carrito?.subtotal ?? lineas.reduce((n, l) => n + l.total, 0);
  const unidades = lineas.reduce((n, l) => n + l.cantidad, 0);
  const extra = productos[0] ?? null;
  /* TODO(mock): umbral de envío gratis; el back aún no expone la regla. */
  const progresoEnvio = Math.min(100, Math.round((subtotal / UMBRAL_ENVIO_GRATIS) * 100));
  const envioGratis = subtotal >= UMBRAL_ENVIO_GRATIS;

  if (esIndice) {
    return (
      <div className="min-h-screen bg-white pt-24">
        <main>
          {cargando ? (
            <p className="px-4 py-10 text-center text-[#6e6c62]">Cargando…</p>
          ) : (
            <IndiceCart
              tienda={tienda}
              carrito={carrito}
              onCambiarCantidad={(v, c) => alCambiar(v, c)}
              onQuitar={(v) => alQuitar(v)}
            />
          )}
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white pb-4 pt-16 text-[#454545]">
      <main>
        {cargando ? (
          <p className="px-4 py-10 text-center text-[#9d9d9d]">Cargando…</p>
        ) : lineas.length === 0 ? (
          <div className="mx-auto max-w-[560px] bg-white px-4 py-16 text-center">
            <h1 className="m-0 text-[28px] font-extrabold tracking-tight">Tu bolsa está vacía</h1>
            <p className="mt-2 text-[14px] text-[#9d9d9d]">
              Parece que aún no agregaste nada.
            </p>
            <Link
              to={`/t/${slug}`}
              className="mt-6 inline-block rounded-full px-8 py-3.5 text-[12px] font-bold tracking-[0.12em] text-white no-underline transition-colors"
              style={{ background: acentoDe(tienda) }}
            >
              SEGUIR COMPRANDO
            </Link>
          </div>
        ) : (
          <>
            {/* Banda incentivo envío gratis (TODO(mock): umbral no validado por el back) */}
            <section className="w-full bg-[#fff8f6] px-4 py-3 lg:px-6" aria-label="Progreso de envío gratis">
              <div className="mx-auto flex max-w-[1280px] flex-col items-center justify-between gap-3 rounded-xl bg-white p-4 shadow-sm md:flex-row">
                <div className="flex w-full items-center gap-3 md:w-auto">
                  <span
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#fff8f6]"
                    style={{ color: acentoDe(tienda) }}
                  >
                    <Truck className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div className="flex-1">
                    <p className="m-0 text-[14px] font-semibold">
                      {envioGratis ? (
                        <>¡Desbloqueaste el <span className="font-bold" style={{ color: acentoDe(tienda) }}>envío gratis</span>!</>
                      ) : (
                        <>¡Solo te faltan <span className="font-bold" style={{ color: acentoDe(tienda) }}>{formatoPrecio(UMBRAL_ENVIO_GRATIS - subtotal)}</span> para el envío gratis!</>
                      )}
                    </p>
                    <p className="m-0 text-[13px] text-[#9d9d9d]">
                      Los pedidos sobre {formatoPrecio(UMBRAL_ENVIO_GRATIS)} tienen envío gratis.
                    </p>
                  </div>
                </div>
                <div className="flex w-full flex-col gap-1 md:w-80">
                  <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-[0.08em] text-[#9d9d9d]">
                    <span>Progreso: {formatoPrecio(subtotal)} / {formatoPrecio(UMBRAL_ENVIO_GRATIS)}</span>
                    <span style={{ color: acentoDe(tienda) }}>{progresoEnvio}% alcanzado</span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-[#f0e6e2]" role="progressbar" aria-valuenow={progresoEnvio} aria-valuemin={0} aria-valuemax={100} aria-label="Progreso a envío gratis">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{ width: `${progresoEnvio}%`, background: acentoDe(tienda) }}
                    />
                  </div>
                </div>
              </div>
            </section>

            <section className="w-full px-4 py-8 lg:px-6">
              <div className="mx-auto max-w-[1280px]">
                <div className="mb-8 flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <span className="mb-1 block text-[12px] font-bold uppercase tracking-[0.16em]" style={{ color: acentoDe(tienda) }}>
                      Tu ritual de compra
                    </span>
                    <h1 className="m-0 text-[28px] font-extrabold tracking-tight lg:text-[34px]">
                      Bolsa y pago exprés
                    </h1>
                  </div>
                  <Link
                    to={`/t/${slug}`}
                    className="inline-flex items-center gap-1.5 text-[14px] font-bold no-underline hover:underline"
                    style={{ color: acentoDe(tienda) }}
                  >
                    <ShoppingBag className="h-[18px]" aria-hidden="true" /> Seguir comprando
                  </Link>
                </div>

                <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
                  <div className="flex flex-col gap-8 lg:col-span-8">
                    <div className="rounded-xl bg-white p-4 shadow-sm sm:p-6">
                      <div className="hidden grid-cols-12 border-b border-[#f0e6e2] pb-3 text-[11px] font-bold uppercase tracking-[0.1em] text-[#9d9d9d] sm:grid">
                        <span className="col-span-6">Productos y cantidad</span>
                        <span className="col-span-3 text-center">Precio unitario</span>
                        <span className="col-span-3 text-right">Subtotal</span>
                      </div>
                      <div className="space-y-5 pt-3">
                        {lineas.map((l) => {
                          const tope = l.vendible ?? Number.POSITIVE_INFINITY;
                          const alLimite = l.cantidad >= tope;
                          const stockBajo = l.vendible != null && l.vendible > 0 && l.vendible <= 5;
                          return (
                          <div key={l.varianteId} className="grid grid-cols-1 items-center gap-4 rounded-lg bg-white p-3 sm:grid-cols-12">
                            <div className="flex items-center gap-4 sm:col-span-6">
                              <div className="min-w-0">
                                <h3 className="m-0 truncate text-[14px] font-bold uppercase">{l.productoTitulo ?? l.sku}</h3>
                                <p className="m-0 text-[13px] text-[#9d9d9d]">
                                  {l.sku} · {formatoPrecio(l.precioUnitario)} c/u
                                </p>
                                {stockBajo && (
                                  <p className="m-0 mt-0.5 text-[12px] font-semibold text-[#8a6116]">
                                    {alLimite ? 'Máximo disponible en stock' : `Solo quedan ${l.vendible}`}
                                  </p>
                                )}
                              </div>
                            </div>
                            <div className="flex items-center justify-between gap-3 sm:col-span-3 sm:justify-center">
                              <div className="flex items-center rounded-full bg-[#fff8f6] px-1 py-0.5">
                                <button
                                  type="button"
                                  disabled={editando !== null}
                                  onClick={() => alCambiar(l.varianteId, l.cantidad - 1)}
                                  aria-label="Quitar uno"
                                  className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border-none bg-transparent p-0 text-[#9d9d9d] transition-colors hover:bg-[#f0e6e2] hover:text-[#454545] disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                  <Minus className="h-4 w-4" aria-hidden="true" />
                                </button>
                                <span className="min-w-7 px-1 text-center text-[14px] font-bold">{l.cantidad}</span>
                                <button
                                  type="button"
                                  disabled={editando !== null || alLimite}
                                  onClick={() => alCambiar(l.varianteId, l.cantidad + 1)}
                                  aria-label={alLimite ? 'Stock máximo alcanzado' : 'Agregar uno'}
                                  title={alLimite ? 'Stock máximo alcanzado' : undefined}
                                  className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border-none bg-transparent p-0 text-[#9d9d9d] transition-colors hover:bg-[#f0e6e2] hover:text-[#454545] disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                  <Plus className="h-4 w-4" aria-hidden="true" />
                                </button>
                              </div>
                              <span className="text-[15px] font-bold sm:hidden">{formatoPrecio(l.total)}</span>
                            </div>
                            <div className="items-center justify-end gap-4 sm:col-span-3 sm:flex">
                              <span className="hidden text-[15px] font-bold sm:block">{formatoPrecio(l.total)}</span>
                              <button
                                type="button"
                                disabled={editando !== null}
                                onClick={() => alQuitar(l.varianteId)}
                                aria-label={`Quitar ${l.sku}`}
                                className="flex cursor-pointer items-center gap-1 border-none bg-transparent p-0 text-[13px] font-semibold text-[#9d9d9d] hover:text-[#ba1a1d] disabled:cursor-not-allowed disabled:opacity-40 sm:p-1"
                              >
                                <Trash2 className="h-[18px] w-[18px] sm:h-4 sm:w-4" aria-hidden="true" />
                                <span className="sm:hidden">Quitar</span>
                              </button>
                            </div>
                          </div>
                          );
                        })}
                      </div>
                    </div>

                    {extra && (
                      <div className="rounded-xl bg-[#fff8f6] p-4 shadow-sm sm:p-6">
                        <div className="mb-4 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                          <div>
                            <span className="text-[11px] font-bold uppercase tracking-[0.1em]" style={{ color: acentoDe(tienda) }}>
                              Combina bien
                            </span>
                            <h3 className="m-0 text-[18px] font-bold">Frecuentemente combinados</h3>
                          </div>
                        </div>
                        <div className="flex flex-col items-center justify-between gap-4 rounded-lg bg-white p-4 shadow-sm md:flex-row">
                          <div className="flex w-full items-center gap-4 md:w-auto">
                            <div className="min-w-0">
                              <h4 className="m-0 truncate text-[14px] font-bold">{extra.titulo}</h4>
                              <p className="m-0 text-[13px] text-[#9d9d9d]">{formatoPrecio(extra.precioDesde)}</p>
                            </div>
                          </div>
                          <button
                            type="button"
                            disabled={agregadoExtra}
                            onClick={() => agregarExtra(extra)}
                            className="flex w-full shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full px-5 py-2.5 text-[12px] font-bold tracking-[0.08em] text-white shadow-sm transition-all active:scale-95 disabled:cursor-default disabled:opacity-70 md:w-auto"
                            style={{ background: acentoDe(tienda) }}
                          >
                            {agregadoExtra ? <><Check className="h-4 w-4" aria-hidden="true" /> Agregado</> : <><Plus className="h-4 w-4" aria-hidden="true" /> Agregar al pedido</>}
                          </button>
                        </div>
                      </div>
                    )}

                    <div className="rounded-xl bg-white p-4 shadow-sm sm:p-6">
                      <details>
                        <summary className="flex cursor-pointer list-none select-none items-center justify-between">
                          <span className="flex items-center gap-3 text-[#454545]">
                            <Gift className="h-5 w-5" style={{ color: acentoDe(tienda) }} aria-hidden="true" />
                            <span className="text-[14px] font-bold">Agregar nota de regalo o instrucción de entrega</span>
                          </span>
                          <Plus className="h-[18px] w-[18px] text-[#9d9d9d]" aria-hidden="true" />
                        </summary>
                        <div className="pt-4">
                          <textarea
                            value={borradorNota}
                            onChange={(e) => setBorradorNota(e.target.value.slice(0, 250))}
                            onBlur={guardarNota}
                            rows={3}
                            maxLength={250}
                            placeholder="¿Un mensaje para alguien especial? Lo incluiremos con tu pedido."
                            aria-label="Nota de regalo"
                            className="w-full resize-none rounded-lg bg-[#fff8f6] p-3 font-sans text-[14px] text-[#454545] outline-none placeholder:text-[#9d9d9d]"
                          />
                          <div className="mt-1 flex items-center justify-between text-[13px] text-[#9d9d9d]">
                            <span>{nota ? 'Nota guardada: llegará al checkout.' : 'Se guarda al salir del campo.'}</span>
                            <span>{borradorNota.length}/250</span>
                          </div>
                        </div>
                      </details>
                    </div>

                    <div className="flex items-center gap-4 rounded-xl bg-white p-4 shadow-sm sm:p-6">
                      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#fff8f6]" style={{ color: acentoDe(tienda) }}>
                        <Heart className="h-6 w-6 fill-current" aria-hidden="true" />
                      </span>
                      <div>
                        <h4 className="m-0 text-[14px] font-bold">Una compra, un apoyo</h4>
                        <p className="m-0 text-[14px] leading-relaxed text-[#9d9d9d]">
                          Cada pedido apoya el comercio local de {tienda?.nombre ?? 'tu tienda favorita'}.
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 py-1 sm:grid-cols-3">
                      {[
                        { icon: ShieldCheck, title: 'Garantía de 30 días', text: 'Si no te encanta, lo cambiamos.' },
                        { icon: Recycle, title: 'Empaque responsable', text: 'Cuidamos cada envío.' },
                        { icon: Truck, title: 'Despacho con seguimiento', text: 'Rastrea tu pedido.' },
                      ].map(({ icon: Icon, title, text }) => (
                        <div key={title} className="flex items-center gap-3 rounded-lg bg-white p-4 shadow-sm">
                          <Icon className="h-[26px] w-[26px] shrink-0" style={{ color: acentoDe(tienda) }} aria-hidden="true" />
                          <div>
                            <span className="block text-[14px] font-bold">{title}</span>
                            <span className="text-[13px] text-[#9d9d9d]">{text}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="lg:col-span-4 lg:sticky lg:top-24">
                    <div className="flex flex-col gap-4 rounded-xl bg-white p-5 shadow-md sm:p-6">
                      <h2 className="m-0 pb-1 text-[20px] font-bold">Resumen del pedido</h2>
                      <div className="space-y-2 text-[14px] text-[#9d9d9d]">
                        <div className="flex items-center justify-between">
                          <span>Subtotal ({unidades} {unidades === 1 ? 'producto' : 'productos'})</span>
                          <span className="font-semibold text-[#454545]">{formatoPrecio(subtotal)}</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span>Envío</span>
                          <span className="font-medium text-[#454545]">Se calcula en el checkout</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 rounded-lg bg-[#fff8f6] p-1.5">
                        <div className="flex flex-1 items-center gap-2 px-2">
                          <TicketPercent className="h-[18px] w-[18px] shrink-0 text-[#9d9d9d]" aria-hidden="true" />
                          {promo ? (
                            <span className="flex flex-1 items-center justify-between text-[13px] font-bold text-[#454545]">
                              {promo} aplicado
                              <button
                                type="button"
                                onClick={quitarPromo}
                                aria-label="Quitar cupón"
                                className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-full border-none bg-white p-0 text-[#9d9d9d] hover:text-[#ba1a1d]"
                              >
                                <X className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            </span>
                          ) : (
                            <input
                              value={codigo}
                              onChange={(e) => setCodigo(e.target.value)}
                              onKeyDown={(e) => { if (e.key === 'Enter') aplicarPromo(); }}
                              placeholder="Cupón de descuento"
                              aria-label="Cupón de descuento"
                              className="w-full bg-transparent font-sans text-[13px] text-[#454545] outline-none placeholder:text-[#9d9d9d]"
                            />
                          )}
                        </div>
                        {!promo && (
                          <button
                            type="button"
                            onClick={aplicarPromo}
                            className="cursor-pointer rounded-lg px-4 py-2 text-[12px] font-bold tracking-[0.08em] text-white shadow-sm transition-all hover:brightness-95 active:scale-95"
                            style={{ background: acentoDe(tienda) }}
                          >
                            APLICAR
                          </button>
                        )}
                      </div>
                      {promo && (
                        <p className="m-0 text-[12px] text-[#9d9d9d]">Se validará al pagar en el checkout.</p>
                      )}
                      {nota && (
                        <div className="text-[13px]">
                          <span className="font-semibold text-[#454545]">Nota de regalo: </span>
                          <span className="text-[#9d9d9d]">{nota}</span>
                        </div>
                      )}

                      <div className="h-px bg-[#f0e6e2]" />

                      <div className="flex items-baseline justify-between">
                        <div>
                          <span className="block text-[16px] font-bold">Total parcial</span>
                          <span className="text-[13px] text-[#9d9d9d]">Más envío al pagar</span>
                        </div>
                        <span className="block text-[26px] font-extrabold leading-none" style={{ color: acentoDe(tienda) }}>
                          {formatoPrecio(subtotal)}
                        </span>
                      </div>

                      <div className="flex items-center justify-center gap-2 rounded-lg bg-[#fff8f6] px-2 py-2 text-center text-[13px] text-[#9d9d9d]">
                        <span>
                          O 4 pagos sin intereses de <strong className="text-[#454545]">{formatoPrecio(subtotal / 4)}</strong> con
                        </span>
                        <span className="rounded bg-[#454545] px-1.5 py-0.5 text-[11px] font-bold text-white">Cuotas</span>
                      </div>

                      <Link
                        to={`/checkout/${slug}`}
                        className="mt-1 flex w-full cursor-pointer items-center justify-center gap-2 rounded-full px-5 py-4 text-[13px] font-bold uppercase tracking-[0.12em] text-white no-underline shadow-md transition-all active:scale-[0.99]"
                        style={{ background: acentoDe(tienda) }}
                      >
                        <Lock className="h-[18px] w-[18px]" aria-hidden="true" /> Continuar al checkout · {formatoPrecio(subtotal)}
                      </Link>
                      <div className="flex items-center justify-center gap-2 text-center text-[13px] text-[#9d9d9d]">
                        <ShieldCheck className="h-4 w-4" aria-hidden="true" /> Pago 100% seguro con cifrado
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          </>
        )}
      </main>
    </div>
  );
}
