import { useNavigate, useParams } from 'react-router-dom';
import { GummiShop } from '../../vitrina/gummi/Shop';
import { IndiceCatalogo } from '../../vitrina/indice/Home';
import { useVitrina } from '../../vitrina/gummi/useVitrina';
import { useVitrinaCtx } from '../../vitrina/VitrinaContext';

/** Página Tienda (`/t/:slug/tienda`): catálogo completo con filtros,
 * orden y paginación (Gummi). La búsqueda llega por URL (`?q=`, la
 * escribe el header del layout) y se limpia quitando el query. */
export default function CatalogoPage() {
  const { slug = '' } = useParams();
  const nav = useNavigate();
  const { tienda, cargando, error, esIndice } = useVitrinaCtx();
  const {
    productos,
    colecciones,
    coleccionActiva,
    busqueda,
    destacadosFijos,
    favs,
    alElegirColeccion,
    alBuscar,
    onAdd,
  } = useVitrina(slug);

  /** La búsqueda vive en la URL: quitarla es navegar sin `?q=`. */
  const alLimpiarBusqueda = () => nav(`/t/${slug}/tienda`);

  if (esIndice) {
    if (cargando) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-white">
          <p className="text-[#6e6c62]">Cargando catálogo.</p>
        </div>
      );
    }
    if (error || !tienda) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-white px-4 text-center">
          <p className="text-lg font-bold text-[#111110]">{error ?? 'Tienda no encontrada.'}</p>
        </div>
      );
    }
    return (
      <IndiceCatalogo
        tienda={tienda}
        productos={productos}
        colecciones={colecciones}
        coleccionActiva={coleccionActiva}
        busqueda={busqueda}
        alElegirColeccion={alElegirColeccion}
        alBuscar={alBuscar}
        onAdd={onAdd}
        esFavorito={favs.tiene}
        alAlternarFav={favs.alternar}
      />
    );
  }

  if (cargando) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#fff8f6]">
        <p className="text-[#9d9d9d]">Cargando catálogo…</p>
      </div>
    );
  }

  if (error || !tienda) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[#fff8f6] px-4 text-center">
        <p className="text-lg font-bold text-[#454545]">{error ?? 'Tienda no encontrada.'}</p>
      </div>
    );
  }

  const destacadosItems = destacadosFijos ?? [];

  return (
    <div className="min-h-screen bg-[#fff8f6] pb-24 text-[#1f1b1a] lg:pb-16 lg:text-[#454545]">
      <GummiShop
        tienda={tienda}
        productos={productos}
        colecciones={colecciones}
        coleccionActiva={coleccionActiva}
        alElegirColeccion={alElegirColeccion}
        busqueda={busqueda}
        alLimpiarBusqueda={alLimpiarBusqueda}
        onAdd={onAdd}
        esFavorito={favs.tiene}
        alAlternarFav={favs.alternar}
        destacados={{
          visible: tienda.tema.destacados.visible,
          titulo: tienda.tema.destacados.titulo,
          subtitulo: tienda.tema.destacados.subtitulo,
          items: destacadosItems,
        }}
        beneficios={{
          visible: tienda.tema.beneficios.visible,
          items: tienda.tema.beneficios.items,
        }}
      />
    </div>
  );
}
