import { Link } from 'react-router-dom';
import { Image as ImageIcon, Leaf, Lock, ShieldCheck, Truck } from 'lucide-react';
import { GummiCard } from './Card';
import type { CardProducto, VitrinaTienda } from './tipos';
import { acentoDe } from './tipos';
import type { ItemBeneficio } from './tema';

/** Secciones del home Gummi con datos reales: sin reseñas ni noticias
 * inventadas (aún no hay modelo en el back) y sin fotos de relleno —
 * los espacios sin subir muestran un hueco honesto. */

export interface SeccionesProps {
  tienda: VitrinaTienda;
  productos: CardProducto[];
  esFavorito: (id: number) => boolean;
  alAlternarFav: (id: number) => void;
  onAdd: (p: CardProducto) => void;
}

/** Hueco honesto: caja neutra donde aún no hay imagen subida. */
function HuecoFoto({ className = '' }: { className?: string }) {
  return (
    <span className={`flex items-center justify-center bg-[#f6f6f7] ${className}`} aria-hidden="true">
      <ImageIcon className="h-8 w-8 text-[#c9cccf]" strokeWidth={1.5} />
    </span>
  );
}

/** DESTACADOS/Ofertas: 4 productos reales de la tienda. */
export function GummiDeal({ tienda, productos, esFavorito, alAlternarFav, onAdd }: SeccionesProps) {
  const deal = tienda.tema.deal ?? { visible: true, titulo: 'SELECCIÓN' };
  const items = productos.slice(0, 4);
  if (!deal.visible || items.length === 0) return null;
  return (
    <section className="mx-auto max-w-[1260px] py-10" aria-label="Ofertas">
      <div className="mb-5 flex items-baseline justify-between gap-4 px-5">
        <span className="flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full" style={{ background: acentoDe(tienda) }} aria-hidden="true" />
          <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#59413c]">
            {deal.titulo}
          </span>
        </span>
        <Link
          to={`/t/${tienda.slug}/tienda`}
          className="text-[11px] font-bold uppercase tracking-[0.08em] underline underline-offset-4"
          style={{ color: acentoDe(tienda) }}
        >
          Ver todos
        </Link>
      </div>
      <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-2 lg:grid lg:grid-cols-4 lg:overflow-visible lg:px-5">
        {items.map((p) => (
          <div key={p.id} className="w-[220px] shrink-0 snap-start lg:w-auto">
            <GummiCard
              tienda={tienda}
              producto={p}
              wished={esFavorito(p.id)}
              onToggleFav={() => alAlternarFav(p.id)}
              onAdd={() => onAdd(p)}
            />
          </div>
        ))}
      </div>
    </section>
  );
}

/** Tira de servicios: REMOVIDA — eran promesas hardcodeadas (garantía,
 * devoluciones) que no existen en el back. La honestidad manda; los
 * beneficios reales los escribe el dueño en la sección Beneficios. */

/** Bloque editorial: título + texto del dueño (defaults neutros). */
export function GummiEditorial({
  tienda,
  imagenes = {},
}: {
  tienda?: VitrinaTienda;
  imagenes?: Record<string, string>;
}) {
  const editorial = tienda?.tema?.editorial ?? { visible: true, titulo: 'NUESTRA SELECCIÓN', texto: 'Lo elegido por la tienda, directo para ti.' };
  if (!editorial.visible) return null;
  return (
    <section className="mx-auto grid max-w-[1260px] grid-cols-1 items-center gap-8 px-5 py-10 lg:grid-cols-2">
      <div>
        <h2 className="font-display m-0 text-[26px] font-semibold leading-tight tracking-tight text-[#454545]">
          {editorial.titulo}
        </h2>
        <p className="mt-3 max-w-md text-[14px] leading-relaxed text-[#9d9d9d]">
          {editorial.texto}
        </p>
      </div>
      <div className="grid grid-cols-2 gap-4">
        {imagenes.salud_tall ? (
          <img
            src={imagenes.salud_tall}
            alt="Productos destacados"
            loading="lazy"
            className="row-span-2 h-full w-full rounded-2xl object-cover"
          />
        ) : (
          <HuecoFoto className="row-span-2 h-full w-full rounded-2xl" />
        )}
        {imagenes.salud_top ? (
          <img
            src={imagenes.salud_top}
            alt="Detalle de producto"
            loading="lazy"
            className="h-full w-full rounded-2xl object-cover"
          />
        ) : (
          <HuecoFoto className="h-full w-full rounded-2xl" />
        )}
        {imagenes.salud_bottom ? (
          <img
            src={imagenes.salud_bottom}
            alt="Ingredientes"
            loading="lazy"
            className="h-full w-full rounded-2xl object-cover"
          />
        ) : (
          <HuecoFoto className="h-full w-full rounded-2xl" />
        )}
      </div>
    </section>
  );
}

/** NUESTROS PRODUCTOS SON: siguientes 4 productos reales. */
export function GummiNovedades({ tienda, productos, esFavorito, alAlternarFav, onAdd }: SeccionesProps) {
  const novedades = tienda.tema.novedades ?? { visible: true, titulo: 'NUESTROS PRODUCTOS SON' };
  const items = productos.slice(4, 8);
  if (!novedades.visible || items.length === 0) return null;
  return (
    <section className="mx-auto max-w-[1260px] px-5 py-10" aria-label="Novedades">
      <div className="mb-5 flex items-baseline justify-between gap-4">
        <span className="flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full" style={{ background: acentoDe(tienda) }} aria-hidden="true" />
          <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#59413c]">
            {novedades.titulo}
          </span>
        </span>
        <span className="text-[11px] uppercase text-[#9d9d9d]">
          {items.length} {items.length === 1 ? 'producto' : 'productos'}
        </span>
      </div>
      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {items.map((p) => (
          <GummiCard
            key={p.id}
            tienda={tienda}
            producto={p}
            wished={esFavorito(p.id)}
            onToggleFav={() => alAlternarFav(p.id)}
            onAdd={() => onAdd(p)}
          />
        ))}
      </div>
    </section>
  );
}

/** Galería: SOLO las fotos que la tienda subió (sin relleno). */
export function GummiGaleria({
  tienda,
  imagenes = {},
}: {
  tienda?: VitrinaTienda;
  imagenes?: Record<string, string>;
}) {
  const galeria = tienda?.tema?.galeria ?? { visible: true, titulo: 'GALERÍA' };
  const fotos = [1, 2, 3, 4, 5]
    .map((k) => imagenes[`galeria_${k}`])
    .filter((u): u is string => !!u);
  if (!galeria.visible || fotos.length === 0) return null;
  return (
    <section className="mx-auto max-w-[1260px] px-5 pb-10" aria-label="Galería">
      <h2 className="m-0 text-[22px] font-extrabold tracking-[0.06em] text-[#454545]">
        {galeria.titulo}
      </h2>
      <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-5">
        {fotos.map((src, k) => (
          <img
            key={src}
            src={src}
            alt=""
            aria-hidden="true"
            loading="lazy"
            className={`w-full rounded-2xl object-cover ${k === 0 ? 'col-span-2 aspect-[2/1] md:col-span-1 md:aspect-square' : 'aspect-square'}`}
          />
        ))}
      </div>
    </section>
  );
}

/** Colección destacada del editor: carrusel horizontal (home y página Tienda). */
export function GummiDestacados({
  tienda,
  destacados,
  esFavorito,
  alAlternarFav,
  onAdd,
}: {
  tienda: VitrinaTienda;
  destacados: { visible: boolean; titulo: string; subtitulo: string; items: CardProducto[] };
  esFavorito: (id: number) => boolean;
  alAlternarFav: (id: number) => void;
  onAdd: (p: CardProducto) => void;
}) {
  if (!destacados.visible || destacados.items.length === 0) return null;
  return (
    <section className="mx-auto max-w-[1280px] px-4 pt-6 lg:px-6" aria-label={destacados.titulo}>
      <div className="mb-3">
        <span
          className="text-[11px] font-bold uppercase tracking-[0.14em]"
          style={{ color: acentoDe(tienda) }}
        >
          {destacados.subtitulo}
        </span>
        <h2 className="font-display m-0 mt-1 text-[20px] font-semibold tracking-tight">{destacados.titulo}</h2>
      </div>
      <div className="flex gap-3 overflow-x-auto pb-2">
        {destacados.items.map((p) => (
          <div key={p.id} className="w-44 shrink-0 sm:w-52">
            <GummiCard
              tienda={tienda}
              producto={p}
              wished={esFavorito(p.id)}
              onToggleFav={() => alAlternarFav(p.id)}
              onAdd={() => onAdd(p)}
            />
          </div>
        ))}
      </div>
    </section>
  );
}

/** SHOP ALL: teaser con los ÚLTIMOS productos del catálogo + botón a la
 * página Tienda (único CTA del home hacia el catálogo; sin repetir el DEAL). */
export function GummiShopAll({ tienda, productos, esFavorito, alAlternarFav, onAdd }: SeccionesProps) {
  const shopAll = tienda.tema.shopAll ?? { visible: true, titulo: 'TODOS LOS PRODUCTOS', subtitulo: 'Un vistazo al catálogo — el resto te espera en la tienda.' };
  const items = productos.slice(Math.max(0, productos.length - 4));
  if (!shopAll.visible || items.length === 0) return null;
  return (
    <section id="shop-all" className="mx-auto max-w-[1260px] scroll-mt-24 px-5 py-10" aria-label="Catálogo completo">
      <h2 className="font-display m-0 text-center text-[22px] font-semibold tracking-tight text-[#454545]">
        {shopAll.titulo}
      </h2>
      <p className="m-0 mt-2 text-center text-[13px] text-[#9d9d9d]">
        {shopAll.subtitulo}
      </p>
      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {items.map((p) => (
          <GummiCard
            key={p.id}
            tienda={tienda}
            producto={p}
            wished={esFavorito(p.id)}
            onToggleFav={() => alAlternarFav(p.id)}
            onAdd={() => onAdd(p)}
          />
        ))}
      </div>
      <div className="mt-6 text-center">
        <Link
          to={`/t/${tienda.slug}/tienda`}
          className="inline-block rounded-full px-8 py-3 text-[12px] font-bold tracking-[0.1em] text-white no-underline transition-colors hover:brightness-95"
          style={{ background: '#454545' }}
        >
          VER TODO EL CATÁLOGO
        </Link>
      </div>
    </section>
  );
}

/** Sellos de beneficios de marca del editor (home y página Tienda). */
export function GummiSellos({
  tienda,
  visible,
  items,
}: {
  tienda: VitrinaTienda;
  visible: boolean;
  items: ItemBeneficio[];
}) {
  if (!visible) return null;
  const acento = acentoDe(tienda);
  return (
    <section className="mx-auto hidden max-w-[1280px] grid-cols-4 gap-4 px-6 pb-14 text-center lg:grid" aria-label="Beneficios de marca">
      {items.map(({ titulo, texto }, i) => {
        const Icon = [Leaf, Truck, ShieldCheck, Lock][i % 4];
        return (
          <div key={titulo} className="flex flex-col items-center p-3">
            <Icon className="mb-1 h-8 w-8" style={{ color: acento }} strokeWidth={1.5} aria-hidden="true" />
            <h4 className="m-0 text-[15px] font-bold">{titulo}</h4>
            <p className="m-0 mt-1 text-[13px] text-[#9d9d9d]">{texto}</p>
          </div>
        );
      })}
    </section>
  );
}
