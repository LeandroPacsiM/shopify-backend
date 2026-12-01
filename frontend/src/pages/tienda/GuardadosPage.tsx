import { useEffect, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { Heart, Plus, X } from 'lucide-react';
import {
  agregarAlCarrito,
  detalleProducto,
  listarProductos,
  obtenerCarrito,
} from '../../vitrina/gummi/api';
import type { CardProducto, CarritoVitrina } from '../../vitrina/gummi/tipos';
import { acentoDe, formatoPrecio } from '../../vitrina/gummi/tipos';
import { useFavoritos } from '../../vitrina/gummi/useFavoritos';
import { useVitrinaCtx } from '../../vitrina/VitrinaContext';

/** Guardados `/t/:slug/guardados`: favoritos locales con quitar y agregar a la bolsa. */
export default function GuardadosPage() {
  const { slug = '' } = useParams();
  const { tienda, cargando: tiendaLista, esIndice, fijarCarrito, fijarFavoritos } = useVitrinaCtx();
  const [productos, setProductos] = useState<CardProducto[]>([]);
  const [carrito, setCarrito] = useState<CarritoVitrina | null>(null);
  const [cargando, setCargando] = useState(true);
  const [agregando, setAgregando] = useState<number | null>(null);
  const favs = useFavoritos(slug);

  useEffect(() => {
    let viva = true;
    Promise.all([listarProductos(slug), obtenerCarrito(slug)])
      .then(([ps, c]) => viva && (setProductos(ps), setCarrito(c)))
      .catch(() => {})
      .finally(() => viva && setCargando(false));
    return () => {
      viva = false;
    };
  }, [slug]);

  // Contadores del header persistente.
  useEffect(() => {
    if (!carrito) return;
    fijarCarrito(carrito.lineas.reduce((n, l) => n + l.cantidad, 0));
  }, [carrito, fijarCarrito]);
  useEffect(() => {
    fijarFavoritos(favs.total);
  }, [favs.total, fijarFavoritos]);

  if (!cargando && tiendaLista && esIndice) {
    return <Navigate to={`/t/${slug}`} replace />;
  }

  const guardados = productos.filter((p) => favs.ids.has(p.id));

  async function onAdd(p: CardProducto) {
    if (agregando !== null) return;
    setAgregando(p.id);
    try {
      const det = await detalleProducto(slug, p.slug);
      const variante = det.variantes.find((v) => v.activo) ?? det.variantes[0];
      if (!variante) return;
      setCarrito(await agregarAlCarrito(slug, variante.id, 1));
    } catch {
      /* la bolsa se reintenta al abrirla */
    } finally {
      setAgregando(null);
    }
  }

  return (
    <div className="min-h-screen bg-white pb-24 text-[#454545] lg:pb-16">
      <main>
        <section className="mx-auto max-w-[1280px] px-4 py-8 lg:px-6">
          <span className="text-[12px] font-bold uppercase tracking-[0.16em]" style={{ color: acentoDe(tienda) }}>
            Artículos guardados
          </span>
          <h1 className="m-0 mt-1 text-[28px] font-extrabold tracking-tight lg:text-[34px]">
            Mi lista{' '}
            {guardados.length > 0 && <span className="text-[#9d9d9d]">({guardados.length})</span>}
          </h1>

          {cargando ? (
            <p className="text-[#9d9d9d]">Cargando…</p>
          ) : guardados.length === 0 ? (
            <div className="py-14 text-center">
              <span className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-[#fff8f6]">
                <Heart className="h-7 w-7" style={{ color: acentoDe(tienda) }} aria-hidden="true" />
              </span>
              <p className="m-0 text-[16px] font-bold">Sin favoritos todavía</p>
              <p className="m-0 mt-1 text-[14px] text-[#9d9d9d]">
                Toca el corazón de un producto para guardarlo aquí.
              </p>
              <Link
                to={`/t/${slug}`}
                className="mt-6 inline-block rounded-full px-8 py-3.5 text-[12px] font-bold tracking-[0.12em] text-white no-underline transition-colors"
                style={{ background: acentoDe(tienda) }}
              >
                DESCUBRIR PRODUCTOS
              </Link>
            </div>
          ) : (
            <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
              {guardados.map((p) => {
                const foto = p.imagenUrl;
                return (
                  <article
                    key={p.id}
                    className="group relative flex flex-col rounded-xl bg-white p-2 shadow-[0_8px_24px_-4px_rgba(231,96,59,0.08)]"
                  >
                    <div className="relative mb-2 aspect-square overflow-hidden rounded-lg bg-[#fff8f6]">
                      <Link to={`/t/${slug}/producto/${p.slug}`} aria-label={p.titulo}>
                        {foto ? (
                          <img
                            src={foto}
                            alt={p.titulo}
                            loading="lazy"
                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                        ) : (
                          <span className="block h-full w-full bg-[#f6ecea]" aria-hidden="true" />
                        )}
                      </Link>
                      <button
                        type="button"
                        onClick={() => favs.alternar(p.id)}
                        aria-label={`Quitar ${p.titulo} de guardados`}
                        className="absolute right-2 top-2 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-white/80 text-[#454545] backdrop-blur transition-colors hover:text-[#ba1a1a]"
                      >
                        <X className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                    <h2 className="m-0 min-h-10 text-[13px] font-bold uppercase leading-tight">
                      <Link
                        to={`/t/${slug}/producto/${p.slug}`}
                        className="text-inherit no-underline"
                        style={{ color: undefined }}
                      >
                        <span className="group-hover:opacity-80">{p.titulo}</span>
                      </Link>
                    </h2>
                    <p className="m-0 mt-0.5 text-[12px] text-[#9d9d9d]">Disponible</p>
                    <div className="mt-auto flex items-center justify-between pt-2">
                      <span className="text-[15px] font-extrabold" style={{ color: acentoDe(tienda) }}>
                        {formatoPrecio(p.precioDesde)}
                      </span>
                      <button
                        type="button"
                        onClick={() => onAdd(p)}
                        disabled={agregando !== null}
                        aria-label={`Agregar ${p.titulo} a la bolsa`}
                        className="flex h-8 cursor-pointer items-center gap-1 rounded-full px-3 text-[11px] font-bold tracking-[0.06em] text-white shadow-sm transition-all active:scale-95 disabled:opacity-70"
                        style={{ background: acentoDe(tienda) }}
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />{' '}
                        {agregando === p.id ? '…' : 'AGREGAR'}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
