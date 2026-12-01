import { Link } from 'react-router-dom';
import { Heart, Image as ImageIcon, Plus } from 'lucide-react';
import { acentoDe, formatoPrecio, type CardProducto, type VitrinaTienda } from './tipos';

/** Tarjeta producto Gummi: foto real o hueco honesto (sin relleno de plantilla),
 * favorito, + rápido, título y precio. */
export function GummiCard({
  tienda,
  producto: p,
  wished,
  onToggleFav,
  onAdd,
}: {
  tienda: VitrinaTienda | null;
  producto: CardProducto;
  wished: boolean;
  onToggleFav: () => void;
  onAdd: () => void;
}) {
  const acento = acentoDe(tienda);
  const foto = p.imagenUrl;
  return (
    <article
      key={p.id}
      className="group relative flex flex-col rounded-xl bg-white p-2 shadow-[0_8px_24px_-4px_rgba(231,96,59,0.08)] transition-all hover:shadow-md"
    >
      <div className="relative mb-2.5 aspect-square overflow-hidden rounded-lg bg-[#f6ecea] lg:bg-[#fff8f6]">
        <Link to={tienda ? `/t/${tienda.slug}/producto/${p.slug}` : '#'} aria-label={p.titulo}>
          {foto ? (
            <img
              src={foto}
              alt={p.titulo}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
          ) : (
            <span
              className="flex h-full w-full items-center justify-center"
              aria-hidden="true"
            >
              <ImageIcon className="h-8 w-8 text-[#d8c3bd]" strokeWidth={1.5} />
            </span>
          )}
        </Link>
        <button
          type="button"
          onClick={onToggleFav}
          aria-label={wished ? `Quitar ${p.titulo} de favoritos` : `Agregar ${p.titulo} a favoritos`}
          aria-pressed={wished}
          className="absolute right-2 top-2 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-white/80 backdrop-blur transition-colors"
          style={{ color: wished ? acento : undefined }}
        >
          <Heart
            className={`h-4 w-4 ${wished ? 'fill-current' : 'text-[#59413c] lg:text-[#9d9d9d]'}`}
            aria-hidden="true"
          />
        </button>
        <button
          type="button"
          onClick={onAdd}
          aria-label={`Agregar ${p.titulo} a la bolsa`}
          className="absolute bottom-2 right-2 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-white shadow-md transition-all hover:brightness-95 active:scale-90"
          style={{ background: acento }}
        >
          <Plus className="h-[18px] w-[18px]" aria-hidden="true" />
        </button>
      </div>
      <h2 className="m-0 min-h-10 text-[13px] font-bold uppercase leading-tight text-[#1f1b1a] lg:text-[#454545]">
        <Link
          to={tienda ? `/t/${tienda.slug}/producto/${p.slug}` : '#'}
          className="text-inherit no-underline group-hover:opacity-80"
        >
          {p.titulo}
        </Link>
      </h2>
      <div className="mt-auto flex items-baseline gap-1.5 pt-2">
        <span className="text-[15px] font-extrabold" style={{ color: acento }}>
          {formatoPrecio(p.precioDesde)}
        </span>
      </div>
    </article>
  );
}
