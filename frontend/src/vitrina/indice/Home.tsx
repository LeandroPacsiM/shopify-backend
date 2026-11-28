import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Heart, Search, ShoppingBag } from 'lucide-react';
import type { CardProducto, ColeccionVitrina, VitrinaTienda } from '../gummi/tipos';
import { formatoPrecio } from '../gummi/tipos';
import { Image as ImageIcon } from 'lucide-react';
import { acentoIndice } from './chrome';
import type { TemaIndice } from './tema';

export interface IndiceHomeProps {
  tienda: VitrinaTienda;
  tema: TemaIndice;
  productos: CardProducto[];
  colecciones: ColeccionVitrina[];
  coleccionActiva: string | null;
  alElegirColeccion: (slug: string | null) => void;
  busqueda: string;
  alBuscar: (texto: string) => void;
  onAdd: (p: CardProducto) => void;
  esFavorito: (id: number) => boolean;
  alAlternarFav: (id: number) => void;
}

function foto(p: CardProducto): string | null {
  return p.imagenUrl ?? null;
}

function HuecoIndice({ className = '' }: { className?: string }) {
  return (
    <span className={`flex items-center justify-center bg-[#f7f6f1] ${className}`} aria-hidden="true">
      <ImageIcon className="h-6 w-6 text-[#c9c5b4]" strokeWidth={1.5} />
    </span>
  );
}

export function IndiceHome({
  tienda,
  tema,
  productos,
  colecciones,
  coleccionActiva,
  alElegirColeccion,
  busqueda,
  alBuscar,
  onAdd,
  esFavorito,
  alAlternarFav,
}: IndiceHomeProps) {
  const acento = acentoIndice(tienda);
  const destacados = productos.slice(0, tema.lookbook.limite);

  useEffect(() => {
    const alBuscarGlobal = (e: Event) => alBuscar((e as CustomEvent<string>).detail);
    window.addEventListener('indice-search', alBuscarGlobal);
    return () => window.removeEventListener('indice-search', alBuscarGlobal);
  }, [alBuscar]);

  return (
    <div className="overflow-hidden bg-white pt-24 text-[#111110]">
      {/* Anuncio */}
      {tema.anuncio.visible && (
        <div className="border-b border-[#e7e4da] bg-[#f7f6f1] px-4 py-2 text-center text-xs font-semibold text-[#111110]">
          {tema.anuncio.texto}
        </div>
      )}
      {/* Portada */}
      {tema.portada.visible && (
        <section className="relative overflow-hidden border-b border-[#e7e4da] px-4 py-12 sm:px-8 sm:py-16">
          <div className="pointer-events-none absolute -right-32 -top-40 h-[28rem] w-[28rem] rounded-full border border-[#e7e4da] sm:-right-24" />
          <div className="relative mx-auto max-w-[1180px]">
            <span className="mb-5 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em]" style={{ color: acento }}>
              <span className="h-2 w-2 rounded-full bg-[#ff4d6d]" /> {tema.portada.etiqueta || 'Catálogo'}
            </span>
            <h1 className="max-w-3xl font-sans text-[clamp(2.6rem,9vw,6rem)] font-black uppercase leading-[0.9] tracking-[-0.04em]">
              {(tema.portada.titulo.trim() || tienda.nombre).split('\n').map((l, i, arr) => (
                <span key={i}>
                  {l}
                  {i < arr.length - 1 && <br />}
                </span>
              ))}
            </h1>
            <div className="mt-8 flex max-w-xl flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
              <p className="max-w-sm text-base leading-relaxed text-[#6e6c62]">
                {tema.portada.subtitulo.trim() || tienda.descripcion || 'Un catálogo corto contado como revista.'}
              </p>
              {tema.portada.textoBoton.trim() && (
                <a
                  href="#indice-catalogo"
                  className="inline-flex w-fit items-center rounded-sm px-5 py-3 text-sm font-bold text-white no-underline"
                  style={{ background: acento }}
                >
                  {tema.portada.textoBoton}
                </a>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Destacados */}
      {tema.lookbook.visible && destacados.length > 0 && (
        <section id="indice-lookbook" className="mx-auto max-w-[1180px] scroll-mt-24 px-4 py-10 sm:px-8">
          <div className="mb-5 flex items-end justify-between gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#6e6c62]">Selección</span>
              <h2 className="mt-1 text-3xl font-black uppercase tracking-[-0.04em]">{tema.lookbook.titulo}</h2>
            </div>
            <span className="text-sm text-[#6e6c62]">{destacados.length} piezas</span>
          </div>
          <div className="flex snap-x gap-4 overflow-x-auto pb-3">
            {destacados.map((p, i) => (
              <article key={p.id} className="min-w-[min(78vw,310px)] snap-start sm:min-w-[300px]">
                <Link to={`/t/${tienda.slug}/producto/${p.slug}`} className="group block no-underline">
                  <div className="relative aspect-[4/3] overflow-hidden bg-[#f7f6f1]">
                    {foto(p) ? (
                      <img
                        src={foto(p) as string}
                        alt={p.titulo}
                        loading="lazy"
                        className="h-full w-full object-cover grayscale transition duration-300 group-hover:scale-105 group-hover:grayscale-0"
                      />
                    ) : (
                      <HuecoIndice className="h-full w-full" />
                    )}
                    <span className="absolute left-3 top-3 bg-white px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-[#111110]">
                      N.º {String(i + 1).padStart(2, '0')}
                    </span>
                    <button
                      type="button"
                      aria-label="Guardar en favoritos"
                      onClick={(e) => {
                        e.preventDefault();
                        alAlternarFav(p.id);
                      }}
                      className={`absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-full bg-white/90 ${
                        esFavorito(p.id) ? 'text-[#ff4d6d]' : 'text-[#6e6c62]'
                      }`}
                    >
                      <Heart className="h-4 w-4" fill={esFavorito(p.id) ? 'currentColor' : 'none'} />
                    </button>
                  </div>
                  <div className="mt-3 flex items-start justify-between gap-3">
                    <h3 className="mt-1 text-lg font-bold leading-tight text-[#111110]">{p.titulo}</h3>
                    <span className="whitespace-nowrap text-sm font-bold text-[#111110]">
                      {formatoPrecio(p.precioDesde)}
                    </span>
                  </div>
                </Link>
                <button
                  type="button"
                  onClick={() => onAdd(p)}
                  className="mt-3 inline-flex items-center gap-2 border-b pb-1 text-sm font-bold"
                  style={{ color: acento, borderColor: acento }}
                >
                  Agregar al pedido <ShoppingBag className="h-4 w-4" />
                </button>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Deal (ofertas) */}
      {tema.deal.visible && productos.length > 0 && (
        <section className="mx-auto max-w-[1180px] px-4 py-10 sm:px-8" aria-label="Ofertas">
          <div className="mb-5 flex items-end justify-between gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#6e6c62]">Selección</span>
              <h2 className="mt-1 text-3xl font-black uppercase tracking-[-0.04em] text-[#111110]">{tema.deal.titulo}</h2>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {productos.slice(0, 4).map((p) => (
              <Link key={p.id} to={`/t/${tienda.slug}/producto/${p.slug}`} className="group block no-underline">
                <div className="aspect-[4/3] overflow-hidden bg-[#f7f6f1]">
                  {foto(p) ? (
                    <img src={foto(p) as string} alt={p.titulo} loading="lazy" className="h-full w-full object-cover grayscale transition duration-300 group-hover:scale-105 group-hover:grayscale-0" />
                  ) : (
                    <HuecoIndice className="h-full w-full" />
                  )}
                </div>
                <p className="mt-2 truncate text-sm font-bold text-[#111110]">{p.titulo}</p>
                <p className="text-sm font-bold" style={{ color: acento }}>{formatoPrecio(p.precioDesde)}</p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Novedades */}
      {tema.novedades.visible && productos.length > 4 && (
        <section className="mx-auto max-w-[1180px] px-4 py-10 sm:px-8" aria-label="Novedades">
          <div className="mb-5 flex items-end justify-between gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#6e6c62]">Selección</span>
              <h2 className="mt-1 text-3xl font-black uppercase tracking-[-0.04em] text-[#111110]">{tema.novedades.titulo}</h2>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {productos.slice(4, 8).map((p) => (
              <Link key={p.id} to={`/t/${tienda.slug}/producto/${p.slug}`} className="group block no-underline">
                <div className="aspect-[4/3] overflow-hidden bg-[#f7f6f1]">
                  {foto(p) ? (
                    <img src={foto(p) as string} alt={p.titulo} loading="lazy" className="h-full w-full object-cover grayscale transition duration-300 group-hover:scale-105 group-hover:grayscale-0" />
                  ) : (
                    <HuecoIndice className="h-full w-full" />
                  )}
                </div>
                <p className="mt-2 truncate text-sm font-bold text-[#111110]">{p.titulo}</p>
                <p className="text-sm font-bold" style={{ color: acento }}>{formatoPrecio(p.precioDesde)}</p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Índice completo */}
      {tema.catalogo.visible && (
        <IndiceCatalogo
          tienda={tienda}
          productos={productos}
          colecciones={colecciones}
          coleccionActiva={coleccionActiva}
          busqueda={busqueda}
          alElegirColeccion={alElegirColeccion}
          alBuscar={alBuscar}
          onAdd={onAdd}
          esFavorito={esFavorito}
          alAlternarFav={alAlternarFav}
        />
      )}

      {/* Beneficios de marca (sellos) */}
      {tema.beneficios.visible && (
        <section className="border-y border-[#e7e4da] bg-white px-4 py-10 sm:px-8" aria-label="Beneficios">
          <div className="mx-auto grid max-w-[1180px] grid-cols-2 gap-6 sm:grid-cols-4">
            {tema.beneficios.items.map((it) => (
              <div key={it.titulo} className="text-center">
                <h3 className="text-sm font-bold uppercase tracking-[0.12em] text-[#111110]">{it.titulo}</h3>
                <p className="mt-1 text-xs leading-relaxed text-[#6e6c62]">{it.texto}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Boletín */}
      {tema.boletin.visible && (
        <section className="mx-auto max-w-[1180px] px-4 py-12 sm:px-8" aria-label="Boletín">
          <div className="border border-[#e7e4da] bg-[#f7f6f1] px-6 py-8 text-center sm:px-12">
            <h2 className="text-2xl font-black uppercase tracking-[-0.04em] text-[#111110]">{tema.boletin.titulo}</h2>
            <p className="mt-2 text-sm text-[#6e6c62]">{tema.boletin.texto}</p>
            <form className="mx-auto mt-5 flex max-w-md items-center gap-2 border-b border-[#111110] py-2" onSubmit={(e) => e.preventDefault()}>
              <input
                type="email"
                placeholder="tu@correo.com"
                className="min-w-0 flex-1 bg-transparent text-sm text-[#111110] outline-none placeholder:text-[#6e6c62]"
              />
              <button type="submit" className="text-sm font-bold" style={{ color: acento }}>
                Suscribirme
              </button>
            </form>
          </div>
        </section>
      )}

      {/* Editorial */}
      {tema.editorial.visible && (
        <section className="mx-auto grid max-w-[1180px] scroll-mt-24 gap-8 px-4 py-12 sm:px-8 md:grid-cols-[1fr_1fr] md:items-center" aria-label="Editorial">
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#6e6c62]">Editorial</span>
            <h2 className="mt-3 text-4xl font-black uppercase leading-[0.9] tracking-[-0.05em] text-[#111110]">
              {tema.editorial.titulo}
            </h2>
            <p className="mt-5 max-w-md leading-relaxed text-[#6e6c62] whitespace-pre-line">
              {tema.editorial.texto}
            </p>
          </div>
          <div className="overflow-hidden bg-[#f7f6f1]">
            {tema.imagenes?.salud_tall ? (
              <img src={tema.imagenes.salud_tall} alt="" loading="lazy" className="aspect-[4/3] h-full w-full object-cover grayscale" />
            ) : (
              <HuecoIndice className="aspect-[4/3] h-full w-full" />
            )}
          </div>
        </section>
      )}

      {/* Galería */}
      {tema.galeria.visible && (() => {
        const fotos = [1, 2, 3, 4, 5].map((k) => tema.imagenes?.[`galeria_${k}`]).filter((u): u is string => !!u);
        if (fotos.length === 0) return null;
        return (
          <section className="mx-auto max-w-[1180px] px-4 pb-10 sm:px-8" aria-label="Galería">
            <h2 className="text-2xl font-black uppercase tracking-[-0.04em] text-[#111110]">{tema.galeria.titulo}</h2>
            <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-5">
              {fotos.map((src) => (
                <img
                  key={src}
                  src={src}
                  alt=""
                  aria-hidden="true"
                  loading="lazy"
                  className="aspect-square w-full object-cover grayscale"
                />
              ))}
            </div>
          </section>
        );
      })()}

      {/* Historia */}
      {tema.historia.visible && (tema.historia.texto.trim() || tienda.descripcion) && (
        <section id="indice-historia" className="mx-auto grid max-w-[1180px] scroll-mt-24 gap-8 px-4 py-12 sm:px-8 md:grid-cols-[1fr_1fr] md:items-center">
          {tienda.bannerUrl && (
            <div className="overflow-hidden bg-[#f7f6f1]">
              <img
                src={tienda.bannerUrl}
                alt=""
                loading="lazy"
                className="aspect-[4/3] h-full w-full object-cover grayscale"
              />
            </div>
          )}
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.16em]" style={{ color: acento }}>
              Nuestra forma de elegir
            </span>
            <h2 className="mt-3 text-4xl font-black uppercase leading-[0.9] tracking-[-0.05em] text-[#111110]">
              {tema.historia.titulo}
            </h2>
            <p className="mt-5 max-w-md leading-relaxed text-[#6e6c62]">
              {tema.historia.texto.trim() || tienda.descripcion}
            </p>
          </div>
        </section>
      )}

      {/* Contacto */}
      <section id="indice-contacto" className="mx-auto max-w-[1180px] scroll-mt-24 px-4 py-12 sm:px-8" aria-label="Contacto">
        <div className="border-t border-[#e7e4da] pt-10">
          <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#6e6c62]">Contacto</span>
          <h2 className="mt-3 text-4xl font-black uppercase leading-[0.9] tracking-[-0.05em] text-[#111110]">
            {tema.paginas.contacto.titulo}
          </h2>
          {tema.paginas.contacto.subtitulo && (
            <p className="mt-2 text-base font-semibold text-[#6e6c62]">{tema.paginas.contacto.subtitulo}</p>
          )}
          {tema.paginas.contacto.texto.trim() && (
            <p className="mt-4 max-w-md leading-relaxed text-[#6e6c62] whitespace-pre-line">{tema.paginas.contacto.texto}</p>
          )}
          <div className="mt-6 flex flex-wrap gap-3">
            {tema.paginas.contacto.email && (
              <a href={`mailto:${tema.paginas.contacto.email}`} className="border border-[#d9d4c2] bg-white px-4 py-2 text-sm font-bold text-[#111110] no-underline hover:bg-[#f7f6f1]">
                {tema.paginas.contacto.email}
              </a>
            )}
            {tema.paginas.contacto.telefono && (
              <a href={`tel:${tema.paginas.contacto.telefono}`} className="border border-[#d9d4c2] bg-white px-4 py-2 text-sm font-bold text-[#111110] no-underline hover:bg-[#f7f6f1]">
                {tema.paginas.contacto.telefono}
              </a>
            )}
            {tema.paginas.contacto.whatsapp && (
              <a href={tema.paginas.contacto.whatsapp} target="_blank" rel="noreferrer" className="border border-[#d9d4c2] bg-white px-4 py-2 text-sm font-bold text-[#111110] no-underline hover:bg-[#f7f6f1]">
                WhatsApp
              </a>
            )}
            {tema.paginas.contacto.direccion && (
              <span className="border border-[#d9d4c2] bg-white px-4 py-2 text-sm font-bold text-[#111110]">
                {tema.paginas.contacto.direccion}
              </span>
            )}
            {tema.paginas.contacto.horario && (
              <span className="border border-[#d9d4c2] bg-white px-4 py-2 text-sm font-bold text-[#111110]">
                {tema.paginas.contacto.horario}
              </span>
            )}
            {tema.paginas.contacto.instagram && (
              <a href={tema.paginas.contacto.instagram} target="_blank" rel="noreferrer" className="border border-[#d9d4c2] bg-white px-4 py-2 text-sm font-bold text-[#111110] no-underline hover:bg-[#f7f6f1]">
                Instagram
              </a>
            )}
            {tema.paginas.contacto.facebook && (
              <a href={tema.paginas.contacto.facebook} target="_blank" rel="noreferrer" className="border border-[#d9d4c2] bg-white px-4 py-2 text-sm font-bold text-[#111110] no-underline hover:bg-[#f7f6f1]">
                Facebook
              </a>
            )}
            {tema.paginas.contacto.tiktok && (
              <a href={tema.paginas.contacto.tiktok} target="_blank" rel="noreferrer" className="border border-[#d9d4c2] bg-white px-4 py-2 text-sm font-bold text-[#111110] no-underline hover:bg-[#f7f6f1]">
                TikTok
              </a>
            )}
            {tema.paginas.contacto.web && (
              <a href={tema.paginas.contacto.web} target="_blank" rel="noreferrer" className="border border-[#d9d4c2] bg-white px-4 py-2 text-sm font-bold text-[#111110] no-underline hover:bg-[#f7f6f1]">
                Web
              </a>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

export interface IndiceCatalogoProps {
  tienda: VitrinaTienda;
  productos: CardProducto[];
  colecciones: ColeccionVitrina[];
  coleccionActiva: string | null;
  busqueda: string;
  alElegirColeccion: (slug: string | null) => void;
  alBuscar: (texto: string) => void;
  onAdd: (p: CardProducto) => void;
  esFavorito: (id: number) => boolean;
  alAlternarFav: (id: number) => void;
}

export function IndiceCatalogo({
  tienda,
  productos,
  colecciones,
  coleccionActiva,
  busqueda,
  alElegirColeccion,
  alBuscar,
  onAdd,
  esFavorito,
  alAlternarFav,
}: IndiceCatalogoProps) {
  const acento = acentoIndice(tienda);
  return (
    <div className="min-h-screen bg-white pt-24 text-[#111110]">
      <section id="indice-catalogo" className="scroll-mt-24 border-y border-[#e7e4da] bg-[#f7f6f1] px-4 py-10 sm:px-8">
        <div className="mx-auto max-w-[1180px]">
          <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#6e6c62]">Catálogo</span>
              <h2 className="mt-1 text-3xl font-black uppercase tracking-[-0.04em]">Índice completo</h2>
            </div>
            <label className="flex w-full max-w-sm items-center gap-2 border-b border-[#111110] py-2">
              <Search className="h-4 w-4 shrink-0 text-[#6e6c62]" />
              <input
                className="min-w-0 flex-1 bg-transparent text-sm text-[#111110] outline-none"
                placeholder="Buscar en el catálogo..."
                value={busqueda}
                onChange={(e) => alBuscar(e.target.value)}
              />
            </label>
          </div>
          <div className="mb-6 flex gap-2 overflow-x-auto pb-2">
            <button
              type="button"
              onClick={() => alElegirColeccion(null)}
              className={`whitespace-nowrap rounded-full px-4 py-2 text-xs font-bold ${
                coleccionActiva === null ? 'text-white' : 'border border-[#d9d4c2] bg-white text-[#111110]'
              }`}
              style={coleccionActiva === null ? { background: acento } : undefined}
            >
              Todo
            </button>
            {colecciones.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => alElegirColeccion(c.slug)}
                className={`whitespace-nowrap rounded-full px-4 py-2 text-xs font-bold ${
                  coleccionActiva === c.slug ? 'text-white' : 'border border-[#d9d4c2] bg-white text-[#111110]'
                }`}
                style={coleccionActiva === c.slug ? { background: acento } : undefined}
              >
                {c.titulo}
              </button>
            ))}
          </div>
          <div className="divide-y divide-[#d9d4c2] border-y border-[#d9d4c2]">
            {productos.map((p, i) => (
              <div key={p.id} className="grid grid-cols-[32px_56px_minmax(0,1fr)_auto] items-center gap-3 py-4 sm:grid-cols-[40px_72px_minmax(0,1fr)_auto_auto]">
                <span className="text-xs text-[#6e6c62]">{String(i + 1).padStart(2, '0')}</span>
                {foto(p) ? (
                  <img src={foto(p) as string} alt="" loading="lazy" className="h-14 w-14 object-cover grayscale sm:h-16 sm:w-16" />
                ) : (
                  <HuecoIndice className="h-14 w-14 sm:h-16 sm:w-16" />
                )}
                <Link to={`/t/${tienda.slug}/producto/${p.slug}`} className="min-w-0 text-left no-underline">
                  <strong className="block truncate text-sm text-[#111110] sm:text-base">{p.titulo}</strong>
                  <span className="mt-1 block text-xs" style={{ color: acento }}>
                    Ver ficha
                  </span>
                </Link>
                <span className="text-right text-sm font-bold text-[#111110]">{formatoPrecio(p.precioDesde)}</span>
                <div className="col-span-2 flex items-center gap-3 sm:col-span-1">
                  <button
                    type="button"
                    onClick={() => alAlternarFav(p.id)}
                    className={`text-xs ${esFavorito(p.id) ? 'text-[#ff4d6d]' : 'text-[#6e6c62]'}`}
                    aria-label="Favorito"
                  >
                    <Heart className="h-4 w-4" fill={esFavorito(p.id) ? 'currentColor' : 'none'} />
                  </button>
                  <button
                    type="button"
                    onClick={() => onAdd(p)}
                    className="text-xs font-bold"
                    style={{ color: acento }}
                  >
                    Agregar
                  </button>
                </div>
              </div>
            ))}
            {productos.length === 0 && (
              <p className="py-10 text-center text-sm text-[#6e6c62]">No encontramos productos con estos filtros.</p>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}