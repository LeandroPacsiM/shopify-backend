import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, Image as ImageIcon, Minus, Plus, ShoppingBag } from 'lucide-react';
import type { CardProducto, DetalleProducto, VitrinaTienda } from '../gummi/tipos';
import { formatoPrecio } from '../gummi/tipos';
import { acentoIndice } from './chrome';

export interface IndiceDetailProps {
  tienda: VitrinaTienda;
  producto: DetalleProducto | null;
  relacionados: CardProducto[];
  onAdd: (varianteId: number, qty: number) => void;
  esFavorito: (id: number) => boolean;
  alAlternarFav: (id: number) => void;
}

/** Ficha de producto con estilo Índice (foto real, variantes, relacionados). */
export function IndiceDetail({
  tienda,
  producto,
  relacionados,
  onAdd,
  esFavorito,
  alAlternarFav,
}: IndiceDetailProps) {
  const [qty, setQty] = useState(1);
  const [varianteId, setVarianteId] = useState<number | null>(null);
  const acento = acentoIndice(tienda);

  if (!producto) {
    return (
      <div className="mx-auto max-w-[560px] bg-white px-4 py-16 text-center text-[#111110]">
        <h1 className="m-0 text-[24px] font-black uppercase tracking-tight">Producto no encontrado</h1>
        <p className="mt-2 text-[14px] text-[#6e6c62]">Este producto ya no está disponible.</p>
        <Link
          to={`/t/${tienda.slug}`}
          className="mt-6 inline-block px-8 py-3.5 text-[12px] font-bold tracking-[0.12em] text-white no-underline"
          style={{ background: acento }}
        >
          VOLVER AL ÍNDICE
        </Link>
      </div>
    );
  }

  const variantes = producto.variantes.filter((v) => v.activo);
  const elegida = variantes.find((v) => v.id === varianteId) ?? variantes[0] ?? null;
  /** Stock vendible de la elegida (null: sin control). 0 = agotada. */
  const vendible = elegida?.vendible ?? null;
  const agotado = !elegida || vendible === 0;
  /** Foto de la variante elegida, o la primera del producto, o null (hueco honesto). */
  const foto = (elegida ? producto.imagenes.find((i) => i.varianteId === elegida.id)?.url : undefined)
    ?? producto.imagenes[0]?.url ?? null;
  const rel = relacionados.filter((r) => r.slug !== producto.slug).slice(0, 4);
  const fav = esFavorito(producto.id);

  return (
    <div className="bg-white pb-16 pt-24 text-[#111110]">
      <div className="mx-auto grid max-w-[1180px] gap-8 px-4 py-10 sm:px-8 md:grid-cols-[1.1fr_.9fr]">
        <div className="relative overflow-hidden bg-[#f7f6f1]">
          {foto ? (
            <img src={foto} alt={producto.titulo} className="aspect-[4/3] h-full w-full object-cover grayscale" />
          ) : (
            <span className="flex aspect-[4/3] h-full w-full items-center justify-center" aria-hidden="true">
              <ImageIcon className="h-10 w-10 text-[#c9c5b4]" strokeWidth={1.5} />
            </span>
          )}
          <button
            type="button"
            aria-label="Guardar en favoritos"
            onClick={() => alAlternarFav(producto.id)}
            className={`absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-white/90 ${
              fav ? 'text-[#ff4d6d]' : 'text-[#6e6c62]'
            }`}
          >
            <Heart className="h-4 w-4" fill={fav ? 'currentColor' : 'none'} />
          </button>
        </div>
        <div>
          <Link
            to={`/t/${tienda.slug}`}
            className="text-xs font-bold uppercase tracking-[0.16em] no-underline hover:underline"
            style={{ color: acento }}
          >
            ← {tienda.nombre}
          </Link>
          <h1 className="mt-2 text-3xl font-black uppercase leading-[0.95] tracking-[-0.03em] sm:text-4xl">
            {producto.titulo}
          </h1>
          <p className="mt-3 text-2xl font-black" style={{ color: acento }}>
            {elegida ? formatoPrecio(elegida.precio) : '—'}
          </p>
          {producto.descripcion && (
            <p className="mt-4 max-w-md leading-relaxed text-[#6e6c62]">{producto.descripcion}</p>
          )}
          {variantes.length > 1 && (
            <label className="mt-6 flex max-w-sm flex-col gap-2 text-sm">
              <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#6e6c62]">Variante</span>
              <select
                value={elegida?.id ?? ''}
                onChange={(e) => setVarianteId(Number(e.target.value))}
                className="border border-[#d9d4c2] bg-white px-3 py-2 text-sm text-[#111110] outline-none"
              >
                {variantes.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.sku} · {formatoPrecio(v.precio)}
                    {v.vendible === 0 ? ' · Agotado' : ''}
                  </option>
                ))}
              </select>
            </label>
          )}
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="grid h-10 w-10 place-items-center rounded-full border border-[#d9d4c2] text-[#111110]"
                aria-label="Restar"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="min-w-8 text-center text-base font-bold">{qty}</span>
              <button
                type="button"
                onClick={() => setQty((q) => Math.min(vendible ?? 99, q + 1))}
                disabled={agotado || (vendible != null && qty >= vendible)}
                className="grid h-10 w-10 place-items-center rounded-full border border-[#d9d4c2] text-[#111110] disabled:opacity-40"
                aria-label="Sumar"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
            <button
              type="button"
              disabled={agotado}
              onClick={() => elegida && onAdd(elegida.id, qty)}
              className="inline-flex items-center gap-2 px-6 py-3 text-sm font-bold text-white disabled:opacity-50"
              style={{ background: acento }}
            >
              <ShoppingBag className="h-4 w-4" /> {agotado ? 'Agotado' : 'Agregar al pedido'}
            </button>
          </div>
          {producto.etiquetas.length > 0 && (
            <div className="mt-6 flex flex-wrap gap-2">
              {producto.etiquetas.map((t) => (
                <span key={t} className="border border-[#d9d4c2] bg-[#f7f6f1] px-3 py-1 text-xs font-semibold text-[#6e6c62]">
                  {t}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
      {rel.length > 0 && (
        <section className="mx-auto max-w-[1180px] px-4 sm:px-8">
          <h2 className="text-2xl font-black uppercase tracking-[-0.03em]">También en el índice</h2>
          <div className="mt-4 flex snap-x gap-4 overflow-x-auto pb-3">
            {rel.map((r) => (
              <Link
                key={r.id}
                to={`/t/${tienda.slug}/producto/${r.slug}`}
                className="min-w-[min(70vw,240px)] snap-start no-underline"
              >
                <div className="aspect-[4/3] overflow-hidden bg-[#f7f6f1]">
                  {r.imagenUrl ? (
                    <img
                      src={r.imagenUrl}
                      alt={r.titulo}
                      loading="lazy"
                      className="h-full w-full object-cover grayscale"
                    />
                  ) : (
                    <span className="flex h-full w-full items-center justify-center" aria-hidden="true">
                      <ImageIcon className="h-6 w-6 text-[#c9c5b4]" strokeWidth={1.5} />
                    </span>
                  )}
                </div>
                <p className="mt-2 truncate text-sm font-bold text-[#111110]">{r.titulo}</p>
                <p className="text-sm font-bold" style={{ color: acento }}>
                  {formatoPrecio(r.precioDesde)}
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
