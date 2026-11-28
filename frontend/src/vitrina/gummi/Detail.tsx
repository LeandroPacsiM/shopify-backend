import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  ChevronDown,
  Heart,
  Image as ImageIcon,
  Minus,
  Plus,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  Star,
  Truck,
} from 'lucide-react';
import type { CardProducto, DetalleProducto, VitrinaTienda } from './tipos';
import { acentoDe, formatoPrecio } from './tipos';
import { detalleProducto } from './api';
import { GummiCard } from './Card';

interface DetailProps {
  tienda: VitrinaTienda;
  producto: DetalleProducto | null;
  relacionados: CardProducto[];
  onAdd: (varianteId: number, qty: number, nombre: string) => void;
  esFavorito: (id: number) => boolean;
  alAlternarFav: (id: number) => void;
}

export function GummiDetail({ tienda, producto, relacionados, onAdd, esFavorito, alAlternarFav }: DetailProps) {
  const [qty, setQty] = useState(1);
  const [varianteId, setVarianteId] = useState<number | null>(null);
  const [openAcc, setOpenAcc] = useState<string | null>('desc');
  const [fotoActiva, setFotoActiva] = useState(0);
  const [toast, setToast] = useState<{ key: number; name: string } | null>(null);
  const acento = acentoDe(tienda);

  useEffect(() => {
    setQty(1);
    setOpenAcc('desc');
    const primera = producto?.variantes.find((v) => v.activo) ?? null;
    setVarianteId(primera?.id ?? null);
    const lista = producto?.imagenes ?? [];
    const i = primera ? lista.findIndex((f) => f.varianteId === primera.id) : -1;
    setFotoActiva(i >= 0 ? i : 0);
  }, [producto?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  if (!producto) {
    return (
      <div className="mx-auto max-w-[560px] bg-white px-4 py-16 text-center text-[#454545]">
        <h1 className="m-0 text-[24px] font-extrabold tracking-tight">Producto no encontrado</h1>
        <p className="mt-2 text-[14px] text-[#9d9d9d]">Este producto ya no está disponible.</p>
        <Link
          to={`/t/${tienda.slug}`}
          className="mt-6 inline-block rounded-full px-8 py-3.5 text-[12px] font-bold tracking-[0.12em] text-white no-underline transition-all hover:brightness-95 hover:no-underline"
          style={{ background: acento }}
        >
          VOLVER A LA TIENDA
        </Link>
      </div>
    );
  }

  const variantes = producto.variantes.filter((v) => v.activo);
  const elegida = variantes.find((v) => v.id === varianteId) ?? variantes[0] ?? null;
  const etiqueta = producto.etiquetas[0] ?? 'General';
  const wished = esFavorito(producto.id);
  /** Stock vendible real de la variante (null: sin control de stock). */
  const vendible = elegida?.vendible ?? null;
  const alLimite = vendible != null && qty >= vendible;
  const agotado = !elegida || vendible === 0;
  const fotos = producto.imagenes;
  const fotoPrincipal = fotos[Math.min(fotoActiva, Math.max(0, fotos.length - 1))];
  const relacionadosFiltrados = relacionados.filter((p) => p.id !== producto.id).slice(0, 3);

  function handleAdd() {
    if (!elegida) return;
    onAdd(elegida.id, qty, producto!.titulo);
    setToast({ key: Date.now(), name: producto!.titulo });
  }

  async function onQuickAdd(p: CardProducto) {
    try {
      const det = await detalleProducto(tienda.slug, p.slug);
      const v = det.variantes.find((x) => x.activo) ?? det.variantes[0];
      if (!v) return;
      onAdd(v.id, 1, p.titulo);
      setToast({ key: Date.now(), name: p.titulo });
    } catch {
      /* noop */
    }
  }

  function Accordion({
    id,
    icon: Icon,
    title,
    children,
  }: {
    id: string;
    icon: typeof Star;
    title: string;
    children: React.ReactNode;
  }) {
    const open = openAcc === id;
    return (
      <div className="overflow-hidden rounded-xl bg-[#fff8f6]">
        <button
          type="button"
          onClick={() => setOpenAcc(open ? null : id)}
          aria-expanded={open}
          className="flex w-full cursor-pointer items-center justify-between border-none bg-transparent p-4 text-left"
        >
          <span className="flex items-center gap-2 text-[15px] font-bold text-[#454545]">
            <Icon className="h-[18px] w-[18px]" style={{ color: acento }} aria-hidden="true" /> {title}
          </span>
          <ChevronDown
            className={`h-[18px] w-[18px] text-[#9d9d9d] transition-transform duration-300 ${open ? 'rotate-180' : ''}`}
            aria-hidden="true"
          />
        </button>
        <div
          className={`grid transition-all duration-300 ${open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}
        >
          <div className="overflow-hidden">
            <div className="px-4 pb-4 text-[13px] leading-relaxed text-[#9d9d9d]">{children}</div>
          </div>
        </div>
      </div>
    );
  }

  const buyBox = (
    <div className="flex flex-col gap-2">
      <span className="flex w-fit items-center gap-2">
        <span className="text-[13px] font-bold text-[#454545]">
          {agotado
            ? 'Agotado'
            : vendible != null && vendible <= 5
              ? `Solo quedan ${vendible}`
              : 'Disponible'}
        </span>
      </span>
      <h1 className="m-0 text-[28px] font-extrabold leading-tight tracking-tight lg:text-[34px]">
        {producto.titulo}
      </h1>
      <p className="m-0 text-[12px] font-bold uppercase tracking-[0.12em] text-[#9d9d9d]">{etiqueta}</p>
      <div className="mt-1 flex items-baseline gap-2.5">
        <span className="text-[24px] font-extrabold" style={{ color: acento }}>
          {elegida ? formatoPrecio(elegida.precio) : '-'}
        </span>
      </div>

      {variantes.length > 1 && (
        <div className="mt-1 flex flex-wrap gap-2" role="group" aria-label="Elegir variante">
          {variantes.map((v) => (
            <button
              key={v.id}
              type="button"
              onClick={() => {
                setVarianteId(v.id);
                setQty(1);
                const i = producto.imagenes.findIndex((f) => f.varianteId === v.id);
                setFotoActiva(i >= 0 ? i : 0);
              }}
              aria-pressed={elegida?.id === v.id}
              className={`cursor-pointer rounded-full px-4 py-2 text-[12px] font-bold tracking-[0.06em] transition-all ${
                elegida?.id === v.id ? 'text-white shadow-sm' : 'bg-[#fff8f6] text-[#454545]'
              }`}
              style={elegida?.id === v.id ? { background: acento } : undefined}
            >
              {v.sku} · {formatoPrecio(v.precio)}
            </button>
          ))}
        </div>
      )}

      <div className="mt-2 hidden items-center gap-3 lg:flex">
        <div className="flex items-center rounded-full bg-[#fff8f6] px-1.5 py-1">
          <button
            type="button"
            onClick={() => setQty((q) => Math.max(1, q - 1))}
            disabled={agotado}
            aria-label="Quitar uno"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border-none bg-transparent text-[#454545] transition-all hover:opacity-70 active:scale-90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Minus className="h-4 w-4" aria-hidden="true" />
          </button>
          <span className="w-6 text-center text-[14px] font-bold" aria-live="polite">
            {qty}
          </span>
          <button
            type="button"
            onClick={() => setQty((q) => Math.min(vendible ?? 99, q + 1))}
            disabled={agotado || alLimite}
            aria-label={alLimite ? 'Stock máximo alcanzado' : 'Agregar uno'}
            title={alLimite ? 'Stock máximo alcanzado' : undefined}
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border-none bg-transparent text-[#454545] transition-all hover:opacity-70 active:scale-90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <button
          type="button"
          onClick={handleAdd}
          disabled={agotado}
          className="flex flex-1 cursor-pointer items-center justify-between rounded-full px-5 py-3.5 text-[13px] font-bold uppercase tracking-[0.1em] text-white shadow-md transition-all hover:brightness-95 active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-[#e5d5cf]"
          style={agotado ? undefined : { background: acento }}
        >
          <span className="flex items-center gap-2">
            <ShoppingBag className="h-[18px] w-[18px]" aria-hidden="true" />{' '}
            {agotado ? 'Agotado' : 'Agregar'}
          </span>
          <span>{elegida ? formatoPrecio(elegida.precio * qty) : ''}</span>
        </button>
      </div>

      <div className="mt-2 grid grid-cols-3 gap-2 rounded-2xl bg-[#fff8f6] px-2 py-3 text-center">
        {[
          { icon: ShieldCheck, title: 'Garantía', text: 'Compra protegida' },
          { icon: Truck, title: 'Despacho', text: 'Coordinado' },
          { icon: RotateCcw, title: 'Cambios', text: 'Según política' },
        ].map(({ icon: Icon, title, text }) => (
          <div key={title} className="flex flex-col items-center gap-1 p-2">
            <Icon className="h-[22px] w-[22px]" style={{ color: acento }} aria-hidden="true" />
            <span className="text-[11px] font-bold uppercase tracking-[0.06em]">{title}</span>
            <span className="text-[10px] leading-tight text-[#9d9d9d]">{text}</span>
          </div>
        ))}
      </div>

      <div className="mt-1 flex flex-col gap-2.5">
        <Accordion id="desc" icon={ShoppingBag} title="Descripción">
          {producto.descripcion || 'Sin descripción por ahora.'}
        </Accordion>
        <Accordion id="details" icon={Check} title="Detalles">
          <ul className="m-0 list-none space-y-1.5 p-0">
            <li>
              <strong className="text-[#454545]">Etiqueta:</strong> {etiqueta}
            </li>
            <li>
              <strong className="text-[#454545]">Estado:</strong>{' '}
              {agotado ? 'Agotado' : 'Disponible'}
            </li>
            {elegida && (
              <li>
                <strong className="text-[#454545]">Variante:</strong> {elegida.sku}
              </li>
            )}
          </ul>
        </Accordion>
        <Accordion id="shipping" icon={Truck} title="Despacho y cambios">
          El despacho se coordina con {tienda.nombre} al confirmar tu compra. Los cambios siguen la
          política de la tienda.
        </Accordion>
      </div>
    </div>
  );

  return (
    <div className="bg-white pb-28 text-[#454545] lg:pb-16">
      {/* Breadcrumb */}
      <div className="mx-auto flex max-w-[1280px] items-center justify-between px-4 pb-2 pt-4 lg:px-6">
        <nav
          aria-label="Ruta"
          className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#9d9d9d]"
        >
          <Link to={`/t/${tienda.slug}`} className="text-[#9d9d9d] no-underline hover:opacity-70">
            Inicio
          </Link>
          <span aria-hidden="true">/</span>
          <span className="max-w-[140px] truncate font-bold text-[#454545]">{producto.titulo}</span>
        </nav>
        {!agotado && (
          <span
            className="inline-flex items-center gap-1 rounded-full bg-[#fff8f6] px-2.5 py-0.5 text-[11px] font-bold"
            style={{ color: acento }}
          >
            <span className="h-1.5 w-1.5 animate-pulse rounded-full" style={{ background: acento }} />{' '}
            Disponible
          </span>
        )}
      </div>

      {/* Galería + compra */}
      <section className="mx-auto max-w-[1280px] px-4 lg:grid lg:grid-cols-12 lg:items-start lg:gap-10 lg:px-6">
        <div className="lg:col-span-7">
          <div className="relative aspect-square w-full overflow-hidden rounded-2xl bg-[#fff8f6] shadow-sm">
            {fotoPrincipal ? (
              <img
                src={fotoPrincipal.url}
                alt={fotoPrincipal.textoAlt ?? producto.titulo}
                className="h-full w-full object-cover"
              />
            ) : (
              <span className="flex h-full w-full items-center justify-center" aria-hidden="true">
                <ImageIcon className="h-10 w-10 text-[#e0ccc7]" strokeWidth={1.5} />
              </span>
            )}
            <button
              type="button"
              onClick={() => alAlternarFav(producto.id)}
              aria-label={wished ? 'Quitar de favoritos' : 'Guardar en favoritos'}
              aria-pressed={wished}
              className="absolute right-3 top-3 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-white/80 backdrop-blur-md transition-all hover:opacity-80 active:scale-90"
              style={{ color: wished ? acento : undefined }}
            >
              <Heart
                className={`h-[18px] w-[18px] ${wished ? 'fill-current' : 'text-[#454545]'}`}
                aria-hidden="true"
              />
            </button>
          </div>
          {fotos.length > 1 && (
            <div className="mt-3 flex gap-2 overflow-x-auto">
              {fotos.map((f, i) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFotoActiva(i)}
                  aria-label={`Ver foto ${i + 1}`}
                  className={`h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-[#fff8f6] ${i === fotoActiva ? 'ring-2' : 'opacity-70'}`}
                  style={i === fotoActiva ? ({ '--tw-ring-color': acento } as React.CSSProperties) : undefined}
                >
                  <img src={f.url} alt="" className="h-full w-full object-cover" loading="lazy" />
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="pt-4 lg:col-span-5 lg:pt-0">{buyBox}</div>
      </section>

      {/* Combinan bien */}
      {relacionadosFiltrados.length > 0 && (
        <section className="mx-auto max-w-[1280px] px-4 pt-10 lg:px-6">
          <div className="mb-4 flex items-end justify-between">
            <div>
              <span
                className="text-[11px] font-bold uppercase tracking-[0.14em]"
                style={{ color: acento }}
              >
                Combinan bien
              </span>
              <h2 className="m-0 mt-1 text-[20px] font-extrabold tracking-tight">
                También te puede gustar
              </h2>
            </div>
            <Link
              to={`/t/${tienda.slug}`}
              className="text-[13px] font-bold no-underline hover:underline"
              style={{ color: acento }}
            >
              Ver todo
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
            {relacionadosFiltrados.map((p) => (
              <GummiCard
                key={p.id}
                tienda={tienda}
                producto={p}
                wished={esFavorito(p.id)}
                onToggleFav={() => alAlternarFav(p.id)}
                onAdd={() => onQuickAdd(p)}
              />
            ))}
          </div>
        </section>
      )}

      {/* Franja confianza */}
      <section className="mx-auto max-w-[1280px] scroll-mt-32 px-4 pt-8 lg:px-6">
        <div className="flex items-center justify-center gap-4 rounded-xl bg-[#fff8f6] px-4 py-3 text-[12px] font-semibold text-[#9d9d9d]">
          <span className="flex items-center gap-1">
            <RotateCcw className="h-3.5 w-3.5" style={{ color: acento }} aria-hidden="true" /> Cambios
            según política
          </span>
          <span aria-hidden="true">•</span>
          <span className="flex items-center gap-1">
            <ShieldCheck className="h-3.5 w-3.5" style={{ color: acento }} aria-hidden="true" /> Pago
            seguro
          </span>
        </div>
      </section>

      {/* Barra compra móvil */}
      <div className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom,0px))] pt-3 shadow-[0_-6px_20px_rgba(69,69,69,0.08)] backdrop-blur-lg lg:hidden">
        <div className="mx-auto flex max-w-md items-center gap-3">
          <div className="flex items-center rounded-full bg-[#fff8f6] px-1.5 py-1">
            <button
              type="button"
              onClick={() => setQty((q) => Math.max(1, q - 1))}
              disabled={agotado}
              aria-label="Quitar uno"
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border-none bg-transparent text-base font-bold text-[#454545] transition-all hover:opacity-70 active:scale-90 disabled:opacity-40"
            >
              −
            </button>
            <span className="w-6 text-center text-[14px] font-bold" aria-live="polite">
              {qty}
            </span>
            <button
              type="button"
              onClick={() => setQty((q) => Math.min(vendible ?? 99, q + 1))}
              disabled={agotado || alLimite}
              aria-label={alLimite ? 'Stock máximo alcanzado' : 'Agregar uno'}
              title={alLimite ? 'Stock máximo alcanzado' : undefined}
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border-none bg-transparent text-base font-bold text-[#454545] transition-all hover:opacity-70 active:scale-90 disabled:opacity-40"
            >
              +
            </button>
          </div>
          <button
            type="button"
            onClick={handleAdd}
            disabled={agotado}
            className="flex h-12 flex-1 cursor-pointer items-center justify-between rounded-full px-5 text-white shadow-md transition-all hover:brightness-95 active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-[#e5d5cf]"
            style={agotado ? undefined : { background: acento }}
          >
            <span className="flex items-center gap-2 text-[13px] font-bold uppercase tracking-[0.08em]">
              <ShoppingBag className="h-[18px] w-[18px]" aria-hidden="true" />{' '}
              {agotado ? 'Agotado' : 'Agregar'}
            </span>
            <span className="text-[14px] font-bold">
              {elegida ? formatoPrecio(elegida.precio * qty) : ''}
            </span>
          </button>
        </div>
      </div>

      {/* Toast */}
      <div
        className={`pointer-events-none fixed left-4 right-4 top-24 z-50 transition-all duration-300 lg:bottom-6 lg:left-auto lg:right-6 lg:top-auto lg:w-[380px] ${
          toast ? 'translate-y-0 opacity-100' : '-translate-y-32 opacity-0 lg:translate-y-24'
        }`}
        aria-live="polite"
      >
        <div className="flex items-center justify-between rounded-xl bg-[#352f2e] px-4 py-3 text-[#f9eeec] shadow-xl">
          <div className="flex min-w-0 items-center gap-3">
            <span
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white"
              style={{ background: acento }}
            >
              <Check className="h-[18px] w-[18px]" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="m-0 truncate text-[13px] font-bold">Agregado a la bolsa</p>
              <p className="m-0 truncate text-[12px] text-[#f9eeec]/80">{toast?.name}</p>
            </div>
          </div>
          <Link
            to={`/t/${tienda.slug}/carrito`}
            className="shrink-0 text-[12px] font-bold tracking-[0.08em] text-[#ffb4a3] no-underline"
          >
            VER BOLSA
          </Link>
        </div>
      </div>
    </div>
  );
}
