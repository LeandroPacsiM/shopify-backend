import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import {
  GummiDeal,
  GummiDestacados,
  GummiEditorial,
  GummiGaleria,
  GummiNovedades,
  GummiSellos,
  GummiShopAll,
} from './Secciones';
import type { CardProducto, VitrinaTienda } from './tipos';

export interface VistaPreviaProps {
  tienda: VitrinaTienda;
  productos: CardProducto[];
  destacadosItems: CardProducto[];
  onAdd: (p: CardProducto) => void;
  esFavorito: (id: number) => boolean;
  alAlternarFav: (id: number) => void;
}

/** Portada Gummi: secciones editoriales + teaser del catálogo (la página
 * Tienda, con filtros y grid completo, vive en `/t/:slug/tienda`).
 * Header/footer/tabs los pinta VitrinaLayout (persistente). */
export function VistaPreviaTienda({
  tienda,
  productos,
  destacadosItems,
  onAdd,
  esFavorito,
  alAlternarFav,
}: VistaPreviaProps) {
  const hero = tienda.tema.hero;
  const banner = tienda.bannerUrl || tienda.tema.imagenes.hero;
  const imagenes = tienda.tema.imagenes ?? {};
  const destacados = tienda.tema.destacados;
  /** Degradado de marca cuando la tienda aún no sube banner (sin foto ajena). */
  const colorMarca = /^#[0-9a-fA-F]{6}$/.test(tienda.colorPrincipal ?? '')
    ? (tienda.colorPrincipal as string)
    : '#f6623e';

  return (
    <div className="min-h-full bg-[#fff8f6]">
      {hero.visible && (
        <section className="px-4 pt-4 min-[861px]:px-6">
          <div className="relative mx-auto max-w-[1260px] overflow-hidden rounded-[2rem] shadow-sm">
            {banner ? (
              <img
                src={banner}
                alt={productos[0]?.titulo ?? tienda.nombre}
                className="absolute inset-0 h-full w-full object-cover object-[20%_center]"
              />
            ) : (
              <div
                className="absolute inset-0"
                style={{
                  background: `linear-gradient(135deg, ${colorMarca}45 0%, #f5ede8 55%, #fff8f6 100%)`,
                }}
                aria-hidden="true"
              />
            )}
            <div
              className="absolute -bottom-6 -right-6 h-32 w-32 rounded-full bg-white/30 blur-xl"
              aria-hidden="true"
            />
            <div className={`relative flex items-center justify-end px-5 py-12 min-[861px]:min-h-[420px] min-[861px]:px-10 ${banner ? 'min-h-[440px]' : 'min-h-[340px]'} max-[860px]:items-end max-[860px]:justify-start`}>
              <div className="w-[45%] min-w-[320px] max-[860px]:w-full max-[860px]:min-w-0">
                {hero.etiqueta.trim() ? (
                  <span className="text-[10px] font-bold uppercase tracking-[0.1em]" style={{ color: colorMarca }}>
                    {hero.etiqueta.trim()}
                  </span>
                ) : null}
                <h1 className="font-display m-0 mt-1 text-[38px] font-semibold leading-[1.05] tracking-tight text-[#454545] max-[640px]:text-[26px]">
                  {hero.titulo.trim() || tienda.nombre}
                </h1>
                {(hero.subtitulo.trim() || tienda.descripcion) && (
                  <p className="m-0 mt-3 max-w-[260px] text-[14px] leading-relaxed text-[#59413c]">
                    {hero.subtitulo.trim() || tienda.descripcion}
                  </p>
                )}
                {hero.textoBoton.trim() && (
                  <Link
                    to={`/t/${tienda.slug}/tienda`}
                    className="mt-6 inline-flex h-12 items-center gap-2 rounded-full px-6 text-[11px] font-bold tracking-[0.08em] text-white no-underline shadow-sm transition-all hover:brightness-95 active:scale-95"
                    style={{ background: colorMarca }}
                  >
                    {hero.textoBoton.trim().toUpperCase()}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                )}
              </div>
            </div>
          </div>
          {imagenes.divisor && (
            <img
              src={imagenes.divisor}
              alt=""
              aria-hidden="true"
              className="mx-auto block h-[70px] w-full max-w-[1260px] rounded-[2rem] object-cover"
            />
          )}
        </section>
      )}
      <GummiDeal
        tienda={tienda}
        productos={productos}
        esFavorito={esFavorito}
        alAlternarFav={alAlternarFav}
        onAdd={onAdd}
      />
      <GummiDestacados
        tienda={tienda}
        destacados={{
          visible: destacados.visible,
          titulo: destacados.titulo,
          subtitulo: destacados.subtitulo,
          items: destacadosItems,
        }}
        esFavorito={esFavorito}
        alAlternarFav={alAlternarFav}
        onAdd={onAdd}
      />
      <GummiEditorial tienda={tienda} imagenes={imagenes} />
      <GummiNovedades
        tienda={tienda}
        productos={productos}
        esFavorito={esFavorito}
        alAlternarFav={alAlternarFav}
        onAdd={onAdd}
      />
      <GummiShopAll
        tienda={tienda}
        productos={productos}
        esFavorito={esFavorito}
        alAlternarFav={alAlternarFav}
        onAdd={onAdd}
      />
      <GummiSellos tienda={tienda} visible={tienda.tema.beneficios.visible} items={tienda.tema.beneficios.items} />
      <GummiGaleria tienda={tienda} imagenes={imagenes} />
    </div>
  );
}
