import { Link, useParams, useSearchParams } from 'react-router-dom';
import { VistaPreviaTienda } from '../../vitrina/gummi/VistaPrevia';
import { IndiceHome } from '../../vitrina/indice/Home';
import { mezclarIndice, parsearTemaIndice } from '../../vitrina/indice/tema';
import { useVitrina } from '../../vitrina/gummi/useVitrina';
import { useVitrinaCtx } from '../../vitrina/VitrinaContext';

/** Home `/t/:slug`: editorial Gummi (o índice) con datos reales.
 * El buscador del header vive en VitrinaLayout y navega a `/tienda?q=`. */
export default function TiendaPage() {
  const { slug = '' } = useParams();
  const [params] = useSearchParams();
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

  if (cargando) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#fff8f6]">
        <p className="text-[#9d9d9d]">Cargando tienda…</p>
      </div>
    );
  }

  if (error || !tienda) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[#fff8f6] px-4 text-center">
        <p className="text-lg font-bold text-[#454545]">{error ?? 'Tienda no encontrada.'}</p>
        <Link to="/" className="font-semibold text-[#454545] underline">
          Volver al inicio
        </Link>
      </div>
    );
  }

  const destacadosItems = destacadosFijos ?? [];
  const borradorParam = params.get('borrador');

  if (esIndice) {
    const crudo = tienda.temaCrudo;
    let temaIndice = typeof crudo === 'string' ? parsearTemaIndice(crudo) : mezclarIndice(crudo);
    if (borradorParam) temaIndice = parsearTemaIndice(borradorParam);
    return (
      <div className="min-h-screen bg-white">
        <IndiceHome
          tienda={tienda}
          tema={temaIndice}
          productos={productos}
          colecciones={colecciones}
          coleccionActiva={coleccionActiva}
          alElegirColeccion={alElegirColeccion}
          busqueda={busqueda}
          alBuscar={alBuscar}
          onAdd={onAdd}
          esFavorito={favs.tiene}
          alAlternarFav={favs.alternar}
        />
      </div>
    );
  }

  return (
    <div className="min-h-full bg-[#fff8f6]">
      <VistaPreviaTienda
        tienda={tienda}
        productos={productos}
        destacadosItems={destacadosItems}
        onAdd={onAdd}
        esFavorito={favs.tiene}
        alAlternarFav={favs.alternar}
      />
    </div>
  );
}
