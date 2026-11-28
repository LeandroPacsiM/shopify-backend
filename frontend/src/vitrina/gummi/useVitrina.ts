import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  agregarAlCarrito,
  contarUnidades,
  detalleProducto,
  listarColecciones,
  listarProductos,
  obtenerCarrito,
  productosDeColeccion,
} from './api';
import type { CarritoVitrina, CardProducto, ColeccionVitrina } from './tipos';
import { useFavoritos } from './useFavoritos';
import { useCliente } from '../../features/cliente/ClienteAuthContext';
import { useVitrinaCtx } from '../VitrinaContext';

/** Datos de la página (productos, colecciones, carrito, favoritos).
 * La tienda y la sesión los carga VitrinaLayout una sola vez (contexto);
 * aquí solo se consultan los datos vivos y se sincronizan los contadores
 * del header persistente. */
export function useVitrina(slug: string) {
  const [params] = useSearchParams();
  const { tienda, fijarCarrito, fijarFavoritos } = useVitrinaCtx();
  const [productos, setProductos] = useState<CardProducto[]>([]);
  const [colecciones, setColecciones] = useState<ColeccionVitrina[]>([]);
  const [coleccionActiva, setColeccionActiva] = useState<string | null>(null);
  const [busqueda, setBusqueda] = useState('');
  const [carrito, setCarrito] = useState<CarritoVitrina | null>(null);
  const [destacadosFijos, setDestacadosFijos] = useState<CardProducto[] | null>(null);
  const favs = useFavoritos(slug);
  const { sesion } = useCliente();

  // `?q=` precarga el catálogo filtrado (búsqueda desde otra página).
  useEffect(() => {
    let viva = true;
    const q = params.get('q')?.trim() ?? '';
    if (q) setBusqueda(q);
    Promise.all([listarColecciones(slug), listarProductos(slug, q || undefined)])
      .then(([cols, prods]) => {
        if (!viva) return;
        setColecciones(cols);
        setProductos(prods);
      })
      .catch(() => {});
    return () => {
      viva = false;
    };
  }, [slug, params]);

  useEffect(() => {
    let viva = true;
    obtenerCarrito(slug)
      .then((c) => viva && setCarrito(c))
      .catch(() => {});
    return () => {
      viva = false;
    };
  }, [slug]);

  // Destacados del editor (solo con colección elegida).
  useEffect(() => {
    if (!tienda?.tema.destacados.coleccion) return;
    let viva = true;
    productosDeColeccion(slug, tienda.tema.destacados.coleccion)
      .then((ps) => viva && setDestacadosFijos(ps.slice(0, tienda.tema.destacados.limite)))
      .catch(() => {});
    return () => {
      viva = false;
    };
  }, [slug, tienda]);

  // Sincroniza los contadores del header persistente.
  useEffect(() => {
    fijarCarrito(contarUnidades(carrito));
  }, [carrito, fijarCarrito]);
  useEffect(() => {
    fijarFavoritos(favs.total);
  }, [favs.total, fijarFavoritos]);

  const alElegirColeccion = useCallback(
    (coleccion: string | null) => {
      setColeccionActiva(coleccion);
      setBusqueda('');
      const carga = coleccion ? productosDeColeccion(slug, coleccion) : listarProductos(slug);
      carga.then(setProductos).catch(() => {});
    },
    [slug],
  );

  const alBuscar = useCallback(
    (texto: string) => {
      setBusqueda(texto);
      setColeccionActiva(null);
      listarProductos(slug, texto).then(setProductos).catch(() => {});
    },
    [slug],
  );

  const alLimpiarBusqueda = useCallback(() => alBuscar(''), [alBuscar]);

  /** Agrega la primera variante activa (cards de vitrina no eligen variante). */
  async function onAdd(p: CardProducto) {
    try {
      const det = await detalleProducto(slug, p.slug);
      const variante = det.variantes.find((v) => v.activo) ?? det.variantes[0];
      if (!variante) return;
      const c = await agregarAlCarrito(slug, variante.id, 1);
      setCarrito(c);
    } catch {
      /* el carrito reintenta al abrir la bolsa */
    }
  }

  return {
    tienda,
    productos,
    colecciones,
    coleccionActiva,
    busqueda,
    carrito,
    destacadosFijos,
    favs,
    sesion,
    alElegirColeccion,
    alBuscar,
    alLimpiarBusqueda,
    onAdd,
  };
}
