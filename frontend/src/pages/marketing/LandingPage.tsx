import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Play } from 'lucide-react';
import Logo from '../../shared/components/Logo';
import LandingCommunity from './LandingCommunity';
import LandingSupport from './LandingSupport';
import LandingTestimonial from './LandingTestimonial';
import LandingTienda from './LandingTienda';
import LandingTiendas from './LandingTiendas';
import LandingCanales from './LandingCanales';
import LandingCta from './LandingCta';
import LandingFooter from './LandingFooter';

const POR_QUE = [
  { t: 'Empieza rápido', d: 'Empieza a vender mañana mismo.' },
  { t: 'Cambia a Shopify', d: 'Consigue más clientes. Haz crecer tus ventas.' },
  { t: 'Las marcas líderes confían', d: 'Da igual tu tamaño o lo que vendas.' },
];

const PRODUCTOS: { h: string; items: string[] }[] = [
  { h: 'Crea tu sitio web', items: ['Creador web', 'Temas', 'Dominios', 'Cuentas de cliente'] },
  { h: 'Vende donde quieras', items: ['Online', 'Punto de venta', 'Redes y mercados', 'Internacional', 'B2B'] },
  { h: 'Crece', items: ['Marketing', 'Descuentos', 'Informes', 'Pagos', 'Envíos'] },
];

function Caret() {
  return (
    <span className="relative ml-[9px] inline-block h-[7px] w-[12px]" aria-hidden>
      <span className="absolute left-[2px] top-0 block h-[8px] w-[2px] rounded-[4px] bg-white rotate-135" />
      <span className="absolute right-[2px] top-0 block h-[8px] w-[2px] rounded-[4px] bg-white -rotate-135" />
    </span>
  );
}

function Navbar() {
  const [abierto, setAbierto] = useState(false);
  return (
    <>
      <header className="sticky top-0 z-50 h-[72px] text-white">
        <div className="mx-auto flex h-[72px] w-full max-w-[1260px] items-center px-6">
          <Link to="/" aria-label="Inicio" className="mr-12 shrink-0">
            <Logo height={36} />
          </Link>
          <nav aria-label="Principal" className="h-[72px]">
            <ul className="group flex h-full items-center">
              <li className="group/item flex h-full items-center pr-[32px] transition-opacity duration-300 group-hover:opacity-50 group-hover:hover:opacity-100">
                <button type="button" className="flex h-full items-center text-[16px] leading-[24px]" aria-haspopup="true">
                  Por qué Shopify <Caret />
                </button>
                <div className="invisible absolute inset-x-0 top-[72px] bg-white text-ink opacity-0 shadow-[0_24px_48px_rgba(0,0,0,0.12)] transition-all duration-200 translate-y-2 group-hover/item:visible group-hover/item:opacity-100 group-hover/item:translate-y-0">
                  <div className="mx-auto grid max-w-[1200px] grid-cols-3 gap-7 p-8">
                    {POR_QUE.map((c) => (
                      <Link key={c.t} to="/registro">
                        <span className="block text-[15px] font-semibold text-ink">{c.t}</span>
                        <span className="block text-[13px] text-subdued">{c.d}</span>
                      </Link>
                    ))}
                  </div>
                </div>
              </li>
              <li className="group/item flex h-full items-center pr-[32px] transition-opacity duration-300 group-hover:opacity-50 group-hover:hover:opacity-100">
                <button type="button" className="flex h-full items-center text-[16px] leading-[24px]" aria-haspopup="true">
                  Productos <Caret />
                </button>
                <div className="invisible absolute inset-x-0 top-[72px] bg-white text-ink opacity-0 shadow-[0_24px_48px_rgba(0,0,0,0.12)] transition-all duration-200 translate-y-2 group-hover/item:visible group-hover/item:opacity-100 group-hover/item:translate-y-0">
                  <div className="mx-auto grid max-w-[1200px] grid-cols-3 gap-7 p-8">
                    {PRODUCTOS.map((c) => (
                      <div key={c.h}>
                        <p className="mb-2 text-[12px] font-bold uppercase tracking-wider text-subdued">{c.h}</p>
                        {c.items.map((i) => (
                          <Link key={i} to="/registro" className="block py-1 text-[14px] text-ink hover:text-brand">
                            {i}
                          </Link>
                        ))}
                      </div>
                    ))}
                  </div>
                </div>
              </li>
              <li className="flex h-full items-center pr-[32px] transition-opacity duration-300 group-hover:opacity-50 group-hover:hover:opacity-100">
                <Link to="/registro" className="flex h-full items-center text-[16px] leading-[24px] text-white">
                  Precios
                </Link>
              </li>
              <li className="flex h-full items-center transition-opacity duration-300 group-hover:opacity-50 group-hover:hover:opacity-100">
                <Link to="/registro" className="flex h-full items-center text-[16px] leading-[24px] text-white">
                  Enterprise
                </Link>
              </li>
            </ul>
          </nav>
          <div className="ml-auto flex items-center gap-4">
            <Link to="/login" className="text-[15px] font-medium text-white">
              Iniciar sesión
            </Link>
            <Link to="/registro" className="flex h-[44px] items-center rounded-full bg-white px-[22px] text-[15px] font-semibold text-ink">
              Empezar gratis
            </Link>
            <button type="button" className="menu-btn" onClick={() => setAbierto((v) => !v)}>
              {abierto ? 'Cerrar' : 'Menú'}
            </button>
          </div>
        </div>
      </header>
      {abierto && (
        <div className="mobile-menu">
          <details>
            <summary>Por qué Shopify</summary>
            {POR_QUE.map((c) => (
              <Link key={c.t} to="/registro">
                {c.t}
              </Link>
            ))}
          </details>
          <details>
            <summary>Productos</summary>
            {PRODUCTOS.flatMap((c) => c.items).map((i) => (
              <Link key={i} to="/registro">
                {i}
              </Link>
            ))}
          </details>
          <Link to="/registro">Precios</Link>
          <Link to="/registro">Enterprise</Link>
          <Link to="/login">Iniciar sesión</Link>
        </div>
      )}
    </>
  );
}

export default function LandingPage() {
  return (
    <div className="landing">
      <div className="landing-hero-wrap">
        <Navbar />
        <section className="mx-auto w-full max-w-[1260px] px-[90px] pb-14 pt-[250px]">
          <div className="flex max-w-[480px] flex-col gap-10">
            <h1 className="text-[56px] font-bold leading-[64px] tracking-[-1.12px] text-white">
              Hacer el comercio mejor
              <br />
              para todos
            </h1>
            <p className="text-[22px] leading-8 tracking-[-0.44px] text-white">
              Apoyamos a la próxima generación de emprendedores, a las marcas más grandes del mundo
              y a todos los que están en medio.
            </p>
          </div>
          <div className="mt-[154px] flex flex-wrap items-start justify-between gap-6">
            <div className="flex flex-wrap items-center gap-4">
              <Link
                to="/registro"
                className="rounded-full bg-white px-[26px] py-[14px] text-center text-[18px] font-bold tracking-[-0.18px] text-black hover:no-underline"
              >
                Empezar gratis
              </Link>
              <span className="max-w-[208px] text-sm leading-5 tracking-wide text-white">
                Empieza gratis y vende en minutos. Sin tarjeta.
              </span>
            </div>
            <a
              href="#comunidad"
              className="flex items-center justify-center gap-4 rounded-full border border-white/40 bg-white/15 px-[25px] py-[14px] text-[18px] text-white hover:no-underline"
            >
              <Play size={12} /> Ver la historia
            </a>
          </div>
        </section>
      </div>

      <LandingCommunity />
      <LandingSupport />
      <LandingTestimonial />

      <LandingTienda />
      <LandingTiendas />
      <LandingCanales />

      <LandingCanales />

      <LandingCta />
      <LandingFooter />
    </div>
  );
}
