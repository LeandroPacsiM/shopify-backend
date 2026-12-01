import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { GummiDetail } from '../../vitrina/gummi/Detail';
import { IndiceDetail } from '../../vitrina/indice/Detail';
import {
  agregarAlCarrito,
  detalleProducto,
  listarProductos,
  obtenerCarrito,
} from '../../vitrina/gummi/api';
import type {
  CardProducto,
  CarritoVitrina,
  DetalleProducto,
} from '../../vitrina/gummi/tipos';
import { acentoDe } from '../../vitrina/gummi/tipos';
import { useFavoritos } from '../../vitrina/gummi/useFavoritos';
import { useVitrinaCtx } from '../../vitrina/VitrinaContext';

/** Ficha pública `/t/:slug/producto/:productoSlug`. */
export default function ProductoPage() {
  const { slug = '', productoSlug = '' } = useParams();
  const { tienda, cargando, error: errorTienda, esIndice, fijarCarrito, fijarFavoritos } =
    useVitrinaCtx();
  const [producto, setProducto] = useState<DetalleProducto | null>(null);
  const [relacionados, setRelacionados] = useState<CardProducto[]>([]);
  const [carrito, setCarrito] = useState<CarritoVitrina | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cargandoProducto, setCargandoProducto] = useState(true);
  const favs = useFavoritos(slug);

  useEffect(() => {
    let viva = true;
    setCargandoProducto(true);
    setError(null);
    Promise.all([detalleProducto(slug, productoSlug), listarProductos(slug)])
      .then(([det, prods]) => {
        if (!viva) return;
        setProducto(det);
        setRelacionados(prods);
      })
      .catch(() => viva && setError('Este producto no existe o la tienda está en pausa.'))
      .finally(() => viva && setCargandoProducto(false));
    obtenerCarrito(slug)
      .then((c) => viva && setCarrito(c))
      .catch(() => {});
    return () => {
      viva = false;
    };
  }, [slug, productoSlug]);

  // Contadores del header persistente.
  useEffect(() => {
    if (!carrito) return;
    fijarCarrito(carrito.lineas.reduce((n, l) => n + l.cantidad, 0));
  }, [carrito, fijarCarrito]);
  useEffect(() => {
    fijarFavoritos(favs.total);
  }, [favs.total, fijarFavoritos]);

  async function onAdd(varianteId: number, qty: number) {
    try {
      const c = await agregarAlCarrito(slug, varianteId, qty);
      setCarrito(c);
    } catch {
      /* la bolsa reintenta al abrirse */
    }
  }

  if (cargando || cargandoProducto) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white">
        <p className="text-[#9d9d9d]">Cargando producto…</p>
      </div>
    );
  }

  if (error || errorTienda || !tienda || !producto) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-white px-4 text-center">
        <p className="text-lg font-bold text-[#454545]">{error ?? errorTienda ?? 'No encontrado.'}</p>
        <Link to={slug ? `/t/${slug}` : '/'} className="font-semibold" style={{ color: acentoDe(tienda) }}>
          Volver a la tienda
        </Link>
      </div>
    );
  }

  if (esIndice) {
    return (
      <div className="min-h-screen bg-white">
        <IndiceDetail
          tienda={tienda}
          producto={producto}
          relacionados={relacionados}
          onAdd={onAdd}
          esFavorito={favs.tiene}
          alAlternarFav={favs.alternar}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white">
      <GummiDetail
        tienda={tienda}
        producto={producto}
        relacionados={relacionados}
        onAdd={onAdd}
        esFavorito={favs.tiene}
        alAlternarFav={favs.alternar}
      />
    </div>
  );
}
