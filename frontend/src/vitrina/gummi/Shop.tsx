import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  Leaf,
  SlidersHorizontal,
  Truck,
  X,
} from 'lucide-react';
import type { CardProducto, ColeccionVitrina, VitrinaTienda } from './tipos';
import { acentoDe, formatoPrecio } from './tipos';
import type { ItemBeneficio } from './tema';
import { GummiCard } from './Card';
import { GummiDestacados, GummiSellos } from './Secciones';

interface ShopProps {
  tienda: VitrinaTienda;
  productos: CardProducto[];
  colecciones: ColeccionVitrina[];
  coleccionActiva: string | null;
  alElegirColeccion: (slug: string | null) => void;
  busqueda: string;
  alLimpiarBusqueda: () => void;
  onAdd: (p: CardProducto) => void;
  esFavorito: (id: number) => boolean;
  alAlternarFav: (id: number) => void;
  destacados: { visible: boolean; titulo: string; subtitulo: string; items: CardProducto[] };
  beneficios: { visible: boolean; items: ItemBeneficio[] };
}

type SortKey = 'featured' | 'price-asc' | 'price-desc' | 'name';

const SORTS: Array<{ id: SortKey; label: string }> = [
  { id: 'featured', label: 'Destacados' },
  { id: 'price-asc', label: 'Precio: menor a mayor' },
  { id: 'price-desc', label: 'Precio: mayor a menor' },
  { id: 'name', label: 'Nombre A–Z' },
];

const PAGE_SIZE = 6;

export function GummiShop({
  tienda,
  productos,
  colecciones,
  coleccionActiva,
  alElegirColeccion,
  busqueda,
  alLimpiarBusqueda,
  onAdd,
  esFavorito,
  alAlternarFav,
  destacados,
  beneficios,
}: ShopProps) {
  const [sort, setSort] = useState<SortKey>('featured');
  const [maxPrice, setMaxPrice] = useState<number | null>(null);
  const [visible, setVisible] = useState(PAGE_SIZE);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [toast, setToast] = useState<{ key: number; name: string } | null>(null);
  const [draftSort, setDraftSort] = useState<SortKey>('featured');
  const acento = acentoDe(tienda);
  /** Blindaje HMR: prop legada llegó null en módulos a medio recargar. */
  const busquedaSegura = busqueda ?? '';

  useEffect(() => {
    setVisible(PAGE_SIZE);
  }, [productos, sort, maxPrice]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  const priceBounds = useMemo(() => {
    if (productos.length === 0) return { min: 0, max: 100 };
    const prices = productos.map((p) => p.precioDesde);
    return { min: Math.floor(Math.min(...prices)), max: Math.ceil(Math.max(...prices)) };
  }, [productos]);

  const filtered = useMemo(() => {
    const cap = maxPrice ?? Infinity;
    const list = productos.filter((p) => p.precioDesde <= cap);
    if (sort === 'price-asc') return [...list].sort((a, b) => a.precioDesde - b.precioDesde);
    if (sort === 'price-desc') return [...list].sort((a, b) => b.precioDesde - a.precioDesde);
    if (sort === 'name') return [...list].sort((a, b) => a.titulo.localeCompare(b.titulo));
    return list;
  }, [productos, sort, maxPrice]);

  const shown = filtered.slice(0, visible);
  const sortLabel = SORTS.find((s) => s.id === sort)?.label ?? 'Destacados';

  function quickAdd(p: CardProducto) {
    onAdd(p);
    setToast({ key: Date.now(), name: p.titulo });
  }

  function openDrawer() {
    setDraftSort(sort);
    setDrawerOpen(true);
  }

  function resetAll() {
    alElegirColeccion(null);
    alLimpiarBusqueda();
    setSort('featured');
    setMaxPrice(null);
    setDraftSort('featured');
  }

  function card(p: CardProducto) {
    return (
      <GummiCard
        tienda={tienda}
        producto={p}
        wished={esFavorito(p.id)}
        onToggleFav={() => alAlternarFav(p.id)}
        onAdd={() => quickAdd(p)}
      />
    );
  }

  return (
    <div className="bg-[#fff8f6] pb-24 text-[#1f1b1a] lg:pb-16 lg:text-[#454545]" style={{ ['--gummi' as string]: acento }}>
      {/* Callout */}
      <section className="relative flex flex-col items-center overflow-hidden px-4 pb-4 pt-6 text-center lg:py-10">
        <div
          className="pointer-events-none absolute -top-16 left-1/2 hidden h-96 w-96 -translate-x-1/2 rounded-full opacity-60 blur-3xl lg:block"
          style={{ background: '#ffe9e2' }}
          aria-hidden="true"
        />
        <span className="relative mb-2 inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-[11px] font-bold tracking-[0.12em] text-[#3b0800] shadow-sm">
          <Leaf className="h-3.5 w-3.5" style={{ color: acento }} aria-hidden="true" />{' '}
          {tienda.nombre.toUpperCase().slice(0, 24)}
        </span>
        <h1 className="relative m-0 font-['Playfair_Display',serif] text-[34px] font-semibold leading-tight tracking-tight lg:text-[40px]">
          {tienda.nombre}
        </h1>
        <p className="relative m-0 mt-1 max-w-[300px] text-[13px] leading-relaxed text-[#59413c] lg:max-w-xl lg:text-[15px] lg:text-[#9d9d9d]">
          {tienda.descripcion ?? `Catálogo directo de ${tienda.nombre}.`}
        </p>
        {/* Pills centradas desktop */}
        <div className="relative mt-5 hidden flex-wrap items-center justify-center gap-2 lg:flex">
          <button
            type="button"
            onClick={() => alElegirColeccion(null)}
            className={`cursor-pointer rounded-full px-4 py-2 text-[11px] font-bold tracking-[0.1em] shadow-sm transition-all ${
              coleccionActiva === null ? 'text-white' : 'bg-white text-[#9d9d9d]'
            }`}
            style={coleccionActiva === null ? { background: acento } : undefined}
          >
            TODO ({productos.length})
          </button>
          {colecciones.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => alElegirColeccion(c.slug)}
              className={`cursor-pointer rounded-full px-4 py-2 text-[11px] font-bold tracking-[0.1em] shadow-sm transition-all ${
                coleccionActiva === c.slug ? 'text-white' : 'bg-white text-[#9d9d9d]'
              }`}
              style={coleccionActiva === c.slug ? { background: acento } : undefined}
            >
              {c.titulo.toUpperCase()}
            </button>
          ))}
        </div>
      </section>

      {/* Pills sticky móvil */}
      <section className="sticky top-[89px] z-10 bg-[#fff8f6]/95 py-2.5 backdrop-blur-md lg:hidden">
        <div className="flex items-center gap-2 overflow-x-auto px-4 pr-6">
          <button
            type="button"
            onClick={() => alElegirColeccion(null)}
            className={`flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full px-4 py-2 text-[11px] font-bold tracking-[0.1em] ${
              coleccionActiva === null ? 'text-white shadow-sm' : 'bg-[#f6ecea] text-[#59413c]'
            }`}
            style={coleccionActiva === null ? { background: acento } : undefined}
          >
            TODO
          </button>
          {colecciones.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => alElegirColeccion(c.slug)}
              className={`shrink-0 cursor-pointer whitespace-nowrap rounded-full px-4 py-2 text-[11px] font-bold tracking-[0.1em] ${
                coleccionActiva === c.slug ? 'text-white shadow-sm' : 'bg-[#f6ecea] text-[#59413c]'
              }`}
              style={coleccionActiva === c.slug ? { background: acento } : undefined}
            >
              {c.titulo.toUpperCase()}
            </button>
          ))}
        </div>
      </section>

      {/* Control bar móvil */}
      <section className="flex items-center justify-between px-4 py-3 lg:hidden">
        <span className="text-[13px] text-[#59413c]">
          Viendo{' '}
          <strong className="text-[#1f1b1a]">
            {shown.length} de {filtered.length}
          </strong>
        </span>
        <button
          type="button"
          onClick={openDrawer}
          className="flex cursor-pointer items-center gap-1.5 rounded-full border border-[#e1bfb8] bg-white px-3 py-1.5 text-[12px] font-semibold text-[#1f1b1a]"
        >
          <SlidersHorizontal className="h-4 w-4" aria-hidden="true" /> {sortLabel}
        </button>
      </section>

      {/* Colección destacada (editor: visibles, título, colección, límite) */}
      <GummiDestacados
        tienda={tienda}
        destacados={destacados}
        esFavorito={esFavorito}
        alAlternarFav={alAlternarFav}
        onAdd={quickAdd}
      />

      {/* Contenido: sidebar + catálogo */}
      <section
        id="gummi-shop-grid"
        className="mx-auto max-w-[1280px] scroll-mt-32 px-4 lg:grid lg:grid-cols-12 lg:items-start lg:gap-8 lg:px-6"
      >
        {/* Sidebar desktop */}
        <aside className="hidden rounded-xl bg-white p-5 shadow-sm lg:col-span-3 lg:block lg:sticky lg:top-[112px]">
          <div className="flex items-center justify-between pb-3">
            <h2 className="m-0 flex items-center gap-1.5 text-[16px] font-bold">
              <SlidersHorizontal className="h-5 w-5" style={{ color: acento }} aria-hidden="true" />{' '}
              Filtros
            </h2>
            <button
              type="button"
              onClick={resetAll}
              className="cursor-pointer border-none bg-transparent p-0 text-[11px] font-bold uppercase tracking-[0.08em] hover:underline"
              style={{ color: acento }}
            >
              Limpiar
            </button>
          </div>

          <div className="space-y-1 border-t border-[#f0e6e2] pt-4">
            <span className="block text-[11px] font-bold uppercase tracking-[0.1em] text-[#9d9d9d]">
              Colecciones
            </span>
            <div className="space-y-1 pt-1">
              <button
                type="button"
                onClick={() => alElegirColeccion(null)}
                className={`flex w-full cursor-pointer items-center justify-between rounded-lg px-2 py-1.5 text-left text-[14px] ${
                  coleccionActiva === null ? 'font-bold' : 'text-[#9d9d9d]'
                }`}
                style={coleccionActiva === null ? { color: acento } : undefined}
              >
                Todo
              </button>
              {colecciones.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => alElegirColeccion(c.slug)}
                  className={`flex w-full cursor-pointer items-center justify-between rounded-lg px-2 py-1.5 text-left text-[14px] ${
                    coleccionActiva === c.slug ? 'font-bold' : 'text-[#9d9d9d]'
                  }`}
                  style={coleccionActiva === c.slug ? { color: acento } : undefined}
                >
                  {c.titulo}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2 border-t border-[#f0e6e2] pt-4">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#9d9d9d]">
                Precio máximo
              </span>
              <span className="text-[13px] font-bold" style={{ color: acento }}>
                {formatoPrecio(priceBounds.min)} – {formatoPrecio(maxPrice ?? priceBounds.max)}
              </span>
            </div>
            <input
              type="range"
              min={priceBounds.min}
              max={priceBounds.max}
              step={1}
              value={maxPrice ?? priceBounds.max}
              onChange={(e) =>
                setMaxPrice(Number(e.target.value) >= priceBounds.max ? null : Number(e.target.value))
              }
              aria-label="Precio máximo"
              className="w-full cursor-pointer"
              style={{ accentColor: acento }}
            />
            <div className="flex justify-between text-[12px] text-[#9d9d9d]">
              <span>{formatoPrecio(priceBounds.min)}</span>
              <span>{formatoPrecio(priceBounds.max)}</span>
            </div>
          </div>

          <div className="mt-5 rounded-lg bg-[#ffe9e2] p-4 text-center">
            <Truck className="mx-auto mb-1 h-6 w-6" style={{ color: acento }} aria-hidden="true" />
            <p className="m-0 text-[14px] font-bold leading-tight">Compra directa</p>
            <p className="m-0 mt-1 text-[12px] leading-relaxed text-[#9d9d9d]">
              Sin intermediarios, desde {tienda.nombre}.
            </p>
          </div>
        </aside>

        {/* Columna catálogo */}
        <div className="lg:col-span-9">
          {/* Toolbar desktop */}
          <div className="mb-5 hidden items-center justify-between gap-3 rounded-xl bg-white p-4 shadow-sm lg:flex">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[14px] font-medium text-[#9d9d9d]">
                Mostrando {shown.length} de {filtered.length} productos
              </span>
              {busquedaSegura.trim() && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#fff8f6] px-2 py-1 text-[11px] font-bold text-[#454545]">
                  “{busquedaSegura.trim()}”
                  <button
                    type="button"
                    onClick={alLimpiarBusqueda}
                    aria-label="Limpiar búsqueda"
                    className="flex cursor-pointer items-center border-none bg-transparent p-0 hover:opacity-70"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </span>
              )}
              {maxPrice != null && maxPrice < priceBounds.max && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#fff8f6] px-2 py-1 text-[11px] font-bold text-[#454545]">
                  Máx {formatoPrecio(maxPrice)}
                  <button
                    type="button"
                    onClick={() => setMaxPrice(null)}
                    aria-label="Quitar tope de precio"
                    className="flex cursor-pointer items-center border-none bg-transparent p-0 hover:opacity-70"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </span>
              )}
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#9d9d9d]">
                Ordenar:
              </span>
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as SortKey)}
                aria-label="Ordenar productos"
                className="cursor-pointer rounded-lg bg-[#fff8f6] py-2 pl-3 pr-8 font-sans text-[14px] font-semibold text-[#454545] outline-none"
              >
                {SORTS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Grid */}
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-3">
            {shown.slice(0, 3).map(card)}
            {shown.slice(3).map(card)}
          </div>
          {filtered.length === 0 && (
            <div className="py-10 text-center">
              <p className="text-[14px] text-[#59413c] lg:text-[#9d9d9d]">
                Sin productos por aquí todavía.
              </p>
              {(busquedaSegura.trim() || coleccionActiva) && (
                <button
                  type="button"
                  onClick={resetAll}
                  className="mt-3 cursor-pointer rounded-full px-6 py-2.5 text-[12px] font-bold tracking-[0.08em] text-white"
                  style={{ background: acento }}
                >
                  VER TODO
                </button>
              )}
            </div>
          )}

          {/* Paginación */}
          {filtered.length > 0 && (
            <section className="flex flex-col items-center px-0 py-8 text-center">
              <p className="m-0 mb-2 text-[13px] text-[#59413c] lg:text-[#9d9d9d]">
                Viendo {shown.length} de {filtered.length} productos
              </p>
              <div
                className="mb-3 h-1.5 w-64 overflow-hidden rounded-full bg-[#f0e6e2]"
                role="progressbar"
                aria-valuenow={Math.round((shown.length / Math.max(1, filtered.length)) * 100)}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Progreso del catálogo"
              >
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    background: acento,
                    width: `${filtered.length === 0 ? 0 : Math.round((shown.length / filtered.length) * 100)}%`,
                  }}
                />
              </div>
              {visible < filtered.length && (
                <button
                  type="button"
                  onClick={() => setVisible((v) => v + PAGE_SIZE)}
                  className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-white px-6 py-3.5 text-[12px] font-bold tracking-[0.1em] text-[#1f1b1a] shadow-sm transition-all active:scale-[0.98] lg:w-auto lg:px-10"
                  style={{ color: acento }}
                >
                  CARGAR MÁS <ArrowRight className="h-[18px] w-[18px] rotate-90" aria-hidden="true" />
                </button>
              )}
            </section>
          )}
        </div>
      </section>

      {/* Trust badges desktop (editor: visibles + textos) */}
      <GummiSellos tienda={tienda} visible={beneficios.visible} items={beneficios.items} />

      {/* Barra flotante (móvil) */}
      <div className="fixed bottom-20 left-1/2 z-30 -translate-x-1/2 min-[861px]:hidden">
        <button
          type="button"
          onClick={openDrawer}
          className="flex cursor-pointer items-center gap-2 rounded-full bg-[#352f2e] px-5 py-2.5 text-[#f9eeec] shadow-[0_14px_32px_-6px_rgba(43,38,37,0.25)] transition-all active:scale-95"
        >
          <SlidersHorizontal className="h-[18px] w-[18px]" style={{ color: acento }} aria-hidden="true" />
          <span className="text-[12px] font-bold tracking-[0.1em]">ORDENAR</span>
        </button>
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

      {/* Drawer orden móvil */}
      <div
        className={`fixed inset-0 z-50 flex flex-col justify-end bg-[#352f2e]/40 backdrop-blur-sm transition-opacity duration-300 min-[861px]:hidden ${
          drawerOpen ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
        onClick={() => setDrawerOpen(false)}
      >
        <div
          className={`flex max-h-[85vh] flex-col overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl transition-transform duration-300 ${
            drawerOpen ? 'translate-y-0' : 'translate-y-full'
          }`}
          onClick={(e) => e.stopPropagation()}
          role="dialog"
          aria-label="Ordenar"
        >
          <div className="flex items-center justify-between pb-3">
            <h3 className="m-0 font-['Playfair_Display',serif] text-[20px] font-semibold">Ordenar</h3>
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Cerrar"
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-[#f6ecea] text-[#59413c]"
            >
              <X className="h-[18px] w-[18px]" aria-hidden="true" />
            </button>
          </div>
          <div className="grid grid-cols-1 gap-2 py-2">
            {SORTS.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setDraftSort(s.id)}
                className={`flex cursor-pointer items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-[14px] ${
                  draftSort === s.id ? 'bg-[#f6ecea] font-bold' : 'bg-white text-[#1f1b1a]'
                }`}
                style={draftSort === s.id ? { color: acento } : undefined}
              >
                {s.label}
                {draftSort === s.id && <Check className="h-[18px] w-[18px]" aria-hidden="true" />}
              </button>
            ))}
          </div>
          <div className="mt-auto flex gap-3 pt-4">
            <button
              type="button"
              onClick={() => {
                setSort('featured');
                setDraftSort('featured');
                setDrawerOpen(false);
              }}
              className="flex-1 cursor-pointer rounded-full bg-[#f6ecea] py-3 text-[12px] font-bold tracking-[0.1em] text-[#59413c]"
            >
              LIMPIAR
            </button>
            <button
              type="button"
              onClick={() => {
                setSort(draftSort);
                setDrawerOpen(false);
              }}
              className="flex-[2] cursor-pointer rounded-full px-6 py-3 text-[12px] font-bold tracking-[0.1em] text-white shadow-md transition-transform active:scale-95"
              style={{ background: acento }}
            >
              APLICAR
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
