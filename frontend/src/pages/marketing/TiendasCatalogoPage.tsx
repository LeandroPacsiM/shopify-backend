import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ImageIcon, Minus, Plus, ShoppingBag, X } from 'lucide-react';
import { Navbar } from './LandingPage';
import LandingTiendas from './LandingTiendas';
import LandingFooter from './LandingFooter';

interface TiendaPublica {
  slug: string;
  nombre: string;
  descripcion: string | null;
  logoUrl: string | null;
  bannerUrl: string | null;
  colorPrincipal: string | null;
  plantilla: string;
}

interface ProductoCard {
  id: number;
  titulo: string;
  slug: string;
  precioDesde: number | string;
  imagenUrl: string | null;
}

const soles = (v: number | string) =>
  'S/ ' + Number(v).toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Hero de la página Tiendas, basado en el diseño de Figma
 * (Shopify Website Clone, nodo 9:503): título + CTA a la izquierda,
 * preview de una tienda real con carrito flotante a la derecha, sobre
 * degradado aqua. Datos reales de /api/tiendas + storefront público. */
function HeroTiendas() {
  const [datos, setDatos] = useState<{ tienda: TiendaPublica; producto: ProductoCard } | null>(null);

  useEffect(() => {
    let viva = true;
    (async () => {
      try {
        const r = await fetch('/api/tiendas');
        if (!r.ok) return;
        const tiendas = (await r.json()) as TiendaPublica[];
        for (const t of tiendas) {
          const pr = await fetch(`/api/storefront/${t.slug}/productos?limit=8`);
          if (!pr.ok) continue;
          const productos = (await pr.json()) as ProductoCard[];
          const p = Array.isArray(productos) ? productos.find((x) => x && x.titulo) : null;
          if (p) {
            if (viva) setDatos({ tienda: t, producto: p });
            return;
          }
        }
      } catch {
        /* sin datos: el hero queda de una columna */
      }
    })();
    return () => {
      viva = false;
    };
  }, []);

  const t = datos?.tienda;
  const p = datos?.producto;
  const precio = p ? soles(p.precioDesde) : null;

  return (
    <section
      className="w-full overflow-hidden"
      style={{ background: 'linear-gradient(180deg, #96dfd2 0%, #d8f1ea 60%, #ffffff 100%)' }}
    >
      <div className="mx-auto grid w-full max-w-[1260px] grid-cols-1 items-center gap-12 px-5 sm:px-8 lg:px-[90px] pb-20 pt-14 lg:grid-cols-2">
        {/* Texto */}
        <div>
          <h1 className="max-w-[520px] text-[36px] font-bold leading-[42px] tracking-[-0.72px] sm:text-[44px] sm:leading-[52px] lg:text-[56px] lg:leading-[64px] lg:tracking-[-1.12px] text-black">
            Descubre tiendas reales
          </h1>
          <p className="mt-6 max-w-[520px] text-[22px] leading-8 tracking-[-0.44px] text-[#1f2a28]">
            Emprendedores que ya venden con la plataforma. Entra y compra directo a ellos.
          </p>
          <div className="mt-10 flex flex-wrap items-center gap-5">
            <a
              href="#tiendas"
              className="rounded-full bg-black px-[26px] py-[14px] text-center text-[18px] font-bold tracking-[-0.18px] text-white hover:no-underline"
            >
              Ver tiendas
            </a>
            <span className="max-w-[240px] text-sm leading-5 text-[#1f2a28]">
              Empieza gratis y vende en minutos. Sin tarjeta.
            </span>
          </div>
        </div>

        {/* Visual: storefront real + carrito flotante (todo clickeable) */}
        {t && p && (
          <Link
            to={`/t/${t.slug}`}
            className="group relative mx-auto block w-full max-w-[560px] no-underline lg:h-[560px]"
          >
            {/* Tarjeta de la tienda: apilada en móvil, absoluta en escritorio */}
            <div className="relative mx-auto flex h-[380px] w-full max-w-[440px] flex-col rounded-2xl bg-gradient-to-b from-[#2c4a3f] to-[#141d19] p-6 shadow-[0_24px_60px_rgba(10,30,25,0.35)] lg:absolute lg:right-0 lg:top-0">
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-semibold text-white/90">{t.nombre}</span>
                <div className="flex items-center gap-4 text-[11px] text-white/60">
                  <span>Inicio</span>
                  <span>Catálogo</span>
                  <ShoppingBag className="h-4 w-4" />
                </div>
              </div>
              <div className="flex flex-1 items-center justify-between gap-5">
                <div className="min-w-0">
                  <h3 className="line-clamp-2 text-[36px] font-bold leading-[40px] tracking-[-0.6px] text-white">
                    {p.titulo}
                  </h3>
                  <p className="mt-3 text-[14px] text-white/70">Desde {precio}</p>
                </div>
                <div className="flex h-44 w-40 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white">
                  {p.imagenUrl ? (
                    <img
                      src={p.imagenUrl}
                      alt={p.titulo}
                      className="h-full w-full object-cover"
                      loading="lazy"
                    />
                  ) : (
                    <ImageIcon className="h-10 w-10 text-[#c9ccd1]" />
                  )}
                </div>
              </div>
            </div>

            {/* Carrito flotante (debajo del título en escritorio; debajo de la tarjeta en móvil) */}
            <div className="relative z-10 mx-auto mt-5 w-full max-w-[280px] rounded-xl bg-white p-4 shadow-[0_20px_50px_rgba(0,0,0,0.18)] ring-1 ring-black/5 transition-transform duration-300 group-hover:-translate-y-1 lg:absolute lg:left-0 lg:top-[272px] lg:mx-0 lg:mt-0">
              <div className="flex items-center justify-between">
                <span className="text-[13px] font-semibold text-[#202223]">Carrito</span>
                <X className="h-4 w-4 text-[#6d7175]" />
              </div>
              <div className="mt-3 flex items-center gap-3 border-t border-[#e1e3e5] pt-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#f4f4f5]">
                  {p.imagenUrl ? (
                    <img src={p.imagenUrl} alt="" className="h-full w-full object-cover" loading="lazy" />
                  ) : (
                    <ImageIcon className="h-5 w-5 text-[#c9ccd1]" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12px] font-semibold text-[#202223]">{p.titulo}</p>
                  <div className="mt-1 inline-flex items-center gap-2 rounded-md border border-[#e1e3e5] px-1.5 py-0.5 text-[11px] text-[#6d7175]">
                    <Minus className="h-3 w-3" />
                    <span>1</span>
                    <Plus className="h-3 w-3" />
                  </div>
                </div>
                <span className="text-[12px] font-semibold text-[#202223]">{precio}</span>
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-[#e1e3e5] pt-3 text-[12px] text-[#6d7175]">
                <span>Total</span>
                <span className="text-[13px] font-bold text-[#202223]">{precio}</span>
              </div>
              {/* La tarjeta entera abre la tienda real */}
              <div className="mt-3 rounded-lg bg-[#0d5926] py-2 text-center text-[12px] font-semibold text-white">
                Visitar tienda
              </div>
            </div>
          </Link>
        )}
      </div>
    </section>
  );
}

/** Página individual: catálogo público de storefronts creados. */
export default function TiendasCatalogoPage() {
  return (
    <div className="min-h-screen bg-white">
      <Navbar variante="claro" />
      <main className="pt-[72px]">
        <HeroTiendas />
        <LandingTiendas />
      </main>
      <LandingFooter />
    </div>
  );
}
