import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

interface TiendaPublica {
  slug: string;
  nombre: string;
  descripcion: string | null;
  logoUrl: string | null;
  bannerUrl: string | null;
  colorPrincipal: string | null;
  plantilla: string;
}

function iniciales(nombre: string): string {
  const partes = nombre.trim().split(/\s+/).filter(Boolean);
  if (partes.length >= 2) return (partes[0][0] + partes[1][0]).toUpperCase();
  return nombre.slice(0, 2).toUpperCase();
}

export default function LandingTiendas() {
  const [tiendas, setTiendas] = useState<TiendaPublica[]>([]);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    let viva = true;
    fetch('/api/tiendas')
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => viva && setTiendas(Array.isArray(data) ? data : []))
      .catch(() => viva && setTiendas([]))
      .finally(() => viva && setCargando(false));
    return () => {
      viva = false;
    };
  }, []);

  if (cargando) {
    return (
      <section className="bg-white py-20" id="tiendas-publicas">
        <div className="mx-auto w-full max-w-[1260px] px-[90px]">
          <p className="text-sm text-[#52525b]">Cargando tiendas…</p>
        </div>
      </section>
    );
  }
  if (tiendas.length === 0) return null;

  return (
    <section className="bg-white py-20" id="tiendas-publicas">
      <div className="mx-auto w-full max-w-[1260px] px-[90px]">
        <p className="text-base font-bold uppercase tracking-[-0.32px] text-[#08445e]">
          Tiendas publicadas
        </p>
        <h2 className="mt-2 text-[48px] font-bold leading-[56px] tracking-[-0.96px] text-black">
          Descubre tiendas reales
        </h2>
        <p className="mt-3 max-w-[640px] text-[18px] leading-7 text-[#52525b]">
          Emprendedores que ya venden con la plataforma. Entra y compra directo a ellos.
        </p>
        <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {tiendas.map((t) => {
            const color = /^#[0-9a-fA-F]{6}$/.test((t.colorPrincipal ?? '').trim())
              ? (t.colorPrincipal as string)
              : '#303030';
            return (
              <Link
                key={t.slug}
                to={`/t/${t.slug}`}
                className="group flex flex-col overflow-hidden rounded-2xl border border-[#e4e4e7] bg-white shadow-sm transition hover:shadow-md no-underline"
              >
                <div className="relative h-32 w-full overflow-hidden bg-[#f4f4f5]">
                  {t.bannerUrl ? (
                    <img
                      src={t.bannerUrl}
                      alt=""
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      loading="lazy"
                    />
                  ) : (
                    <div className="h-full w-full" style={{ background: color + '22' }} />
                  )}
                </div>
                <div className="flex items-center gap-3 p-5">
                  {t.logoUrl ? (
                    <img
                      src={t.logoUrl}
                      alt={t.nombre}
                      className="h-12 w-12 flex-shrink-0 rounded-full object-cover"
                    />
                  ) : (
                    <span
                      className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full text-sm font-bold text-white"
                      style={{ background: color }}
                    >
                      {iniciales(t.nombre)}
                    </span>
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-base font-bold text-black">{t.nombre}</p>
                    <p className="truncate text-xs text-[#52525b]">
                      {t.descripcion || `tienda en ${t.plantilla === 'indice' ? 'estilo revista' : 'estilo clásico'}`}
                    </p>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
