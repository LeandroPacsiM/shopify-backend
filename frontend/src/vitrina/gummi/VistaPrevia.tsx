import { Link } from 'react-router-dom';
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

  return (
    <div className="min-h-full bg-[#fff8f6]">
      {hero.visible && (
        <section>
          <div className="relative overflow-hidden">
            {banner ? (
              <img
                src={banner}
                alt={productos[0]?.titulo ?? tienda.nombre}
                className="absolute inset-0 h-full w-full object-cover object-[20%_center]"
              />
            ) : (
              <div
                className="absolute inset-0 bg-gradient-to-br from-[#f6ecea] via-[#fff8f6] to-white"
                aria-hidden="true"
              />
            )}
            <div
              className="absolute inset-0 bg-gradient-to-t from-white via-white/85 to-white/10 min-[861px]:hidden"
              aria-hidden="true"
            />
            <div className="relative mx-auto flex min-h-[480px] max-w-[1260px] items-center justify-end px-5 py-14 max-[860px]:min-h-[520px] max-[860px]:items-end max-[860px]:justify-start">
              <div className="w-[45%] min-w-[320px] max-[860px]:w-full max-[860px]:min-w-0">
                <span className="text-[15px] font-semibold text-[#454545]">{tienda.nombre}</span>
                <h1 className="m-0 mt-1 text-[42px] font-extrabold leading-[1.05] text-[#454545] max-[640px]:text-[32px]">
                  {hero.titulo.trim() ||
                    (productos[0]
                      ? productos[0].titulo.split(' ').slice(0, 4).join(' ')
                      : tienda.nombre)}
                </h1>
                {(hero.subtitulo.trim() || tienda.descripcion) && (
                  <p className="m-0 mt-3 max-w-[420px] text-[14px] leading-relaxed text-[#5a5a5a]">
                    {hero.subtitulo.trim() || tienda.descripcion}
                  </p>
                )}
                {hero.textoBoton.trim() && (
                  <Link
                    to={`/t/${tienda.slug}/tienda`}
                    className="mt-6 inline-block px-8 py-3 text-[13px] font-bold tracking-[0.12em] text-white no-underline transition-colors hover:brightness-95"
                    style={{ background: '#454545' }}
                  >
                    {hero.textoBoton.trim().toUpperCase()}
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
              className="block h-[70px] w-full object-cover"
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
