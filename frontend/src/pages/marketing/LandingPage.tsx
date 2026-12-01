import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { LogIn, Mail, Menu, Store, Users, X } from 'lucide-react';

import Logo from '../../shared/components/Logo';
import LandingCommunity from './LandingCommunity';
import LandingTienda from './LandingTienda';
import LandingCanales from './LandingCanales';
import LandingCta from './LandingCta';
import LandingFooter from './LandingFooter';

export function Navbar({ variante = 'oscuro' }: { variante?: 'oscuro' | 'claro' }) {
  const [abierto, setAbierto] = useState(false);
  const [scrollY, setScrollY] = useState(0);
  const claro = variante === 'claro';

  // Al bajar el scroll, el navbar toma fondo sólido para que las letras
  // se sigan viendo sobre el contenido claro.
  useEffect(() => {
    const alScroll = () => setScrollY(window.scrollY);
    alScroll();
    window.addEventListener('scroll', alScroll, { passive: true });
    return () => window.removeEventListener('scroll', alScroll);
  }, []);

  // Oscuro (solo el landing): transparente sobre el hero, negro al bajar.
  const claseOscuro = scrollY > 24
    ? 'bg-[#0c0c0c] text-white'
    : 'bg-transparent text-white';
  // Claro (catálogo/nosotros/contacto): transparente arriba (sobre el hero
  // aqua de /catalogo) y blanco con sombra al bajar.
  const claseClaro = scrollY > 24
    ? 'bg-white text-ink shadow-[0_1px_10px_rgba(0,0,0,0.08)]'
    : 'bg-transparent text-ink';

  // Dinámica del drawer como en Stitch: bloquea el scroll del body abierto.
  useEffect(() => {
    document.body.style.overflow = abierto ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [abierto]);

  const enlaces: Array<{ to: string; etiqueta: string; Icon: typeof Store }> = [
    { to: '/catalogo', etiqueta: 'Tiendas', Icon: Store },
    { to: '/nosotros', etiqueta: 'Nosotros', Icon: Users },
    { to: '/contacto', etiqueta: 'Contacto', Icon: Mail },
  ];

  return (
    <>
      <header
        className={`sticky top-0 z-50 h-[72px] transition-colors duration-300 ${
          claro ? claseClaro : claseOscuro
        }`}
      >
        <div className="mx-auto flex h-[72px] w-full max-w-[1260px] items-center px-5 sm:px-8 lg:px-[90px]">
          <Link to="/" aria-label="Inicio" className="shrink-0">
            <Logo height={36} variante={claro ? 'oscuro' : 'claro'} />
          </Link>
          {/* Desktop: enlaces en línea + acceso directo */}
          <nav className="ml-10 hidden items-center gap-8 lg:flex" aria-label="Secciones">
            {enlaces.map(({ to, etiqueta }) => (
              <Link
                key={to}
                to={to}
                className="text-[15px] font-medium no-underline opacity-90 transition-opacity hover:opacity-100"
              >
                {etiqueta}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-4">
            <Link
              to="/login"
              className="hidden items-center gap-2 rounded-full bg-[#008060] px-6 py-2.5 text-[14px] font-semibold text-white no-underline shadow-sm transition-colors hover:bg-[#006e52] lg:inline-flex"
            >
              <LogIn className="h-4 w-4" aria-hidden />
              Iniciar sesión
            </Link>
            {/* Móvil: hamburguesa + drawer */}
            <button
              type="button"
              onClick={() => setAbierto(true)}
              aria-label="Menú"
              className={`grid h-11 w-11 place-items-center rounded-full transition-colors lg:hidden ${
                claro ? 'text-ink hover:bg-[#f6f6f7]' : 'text-white hover:bg-white/10'
              }`}
            >
              <Menu className="h-6 w-6" aria-hidden />
            </button>
          </div>
        </div>
      </header>
      {/* Drawer solo móvil: overlay con dim + panel lateral que entra
          desde la derecha; se cierra con la X, el backdrop o un enlace. */}
      <div
        className={`fixed inset-0 z-[60] flex justify-end bg-[#202223]/70 backdrop-blur-sm transition-opacity duration-300 ease-out lg:hidden ${
          abierto ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
        onClick={(e) => {
          if (e.target === e.currentTarget) setAbierto(false);
        }}
        aria-hidden={!abierto}
      >
        <div
          className={`flex h-full w-[84%] max-w-[320px] flex-col justify-between bg-white p-6 shadow-2xl transition-transform duration-300 ease-out ${
            abierto ? 'translate-x-0' : 'translate-x-full'
          }`}
          role="dialog"
          aria-label="Menú"
        >
          <div className="flex flex-col gap-6">
            <div className="flex items-center justify-between">
              <Link to="/" aria-label="Inicio" onClick={() => setAbierto(false)}>
                <Logo height={32} variante="oscuro" />
              </Link>
              <button
                type="button"
                onClick={() => setAbierto(false)}
                aria-label="Cerrar menú"
                className="grid h-11 w-11 place-items-center rounded-full text-ink transition-colors hover:bg-[#f6f6f7]"
              >
                <X className="h-6 w-6" aria-hidden />
              </button>
            </div>
            <nav className="flex flex-col gap-1 pt-2" aria-label="Secciones">
              {enlaces.map(({ to, etiqueta, Icon }) => (
                <Link
                  key={to}
                  to={to}
                  onClick={() => setAbierto(false)}
                  className="flex h-11 items-center rounded-lg px-3 text-[14px] font-semibold text-ink transition-colors hover:bg-[#f6f6f7]"
                >
                  <Icon className="mr-3 h-5 w-5 text-[#008060]" aria-hidden />
                  {etiqueta}
                </Link>
              ))}
            </nav>
          </div>
          <div className="flex flex-col gap-2 pt-4">
            <Link
              to="/login"
              onClick={() => setAbierto(false)}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#008060] text-[14px] font-semibold text-white no-underline shadow-sm transition-colors hover:bg-[#006e52]"
            >
              <LogIn className="h-4 w-4" aria-hidden />
              Iniciar sesión
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}

export default function LandingPage() {
  return (
    <div className="landing">
      {/* El navbar va FUERA del hero-wrap: `sticky` solo funciona dentro de su
       * contenedor y `.landing-hero-wrap > *` fuerza `position: relative`.
       * El wrap se sube 72px para que la imagen del hero quede detrás del
       * navbar transparente; el padding del hero lo compensa. */}
      <Navbar />
      <div className="landing-hero-wrap -mt-[72px]">
        <section className="mx-auto w-full max-w-[1260px] px-5 sm:px-8 lg:px-[90px] pb-14 pt-[200px] sm:pt-[260px] lg:pt-[322px]">
          <div className="flex max-w-[480px] flex-col gap-10">
            <h1 className="text-[36px] font-bold leading-[42px] tracking-[-0.72px] sm:text-[44px] sm:leading-[52px] lg:text-[56px] lg:leading-[64px] lg:tracking-[-1.12px] text-white">
              Tu tienda online,
              <br />
              a tu manera
            </h1>
            <p className="text-[22px] leading-8 tracking-[-0.44px] text-white">
              Crea tu tienda, gestiona productos, inventario y pedidos, y vende directo a tus clientes.
            </p>
          </div>
          <div className="mt-16 lg:mt-[154px] flex flex-wrap items-start justify-between gap-6">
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
              href="#tiendas-publicas"
              className="flex items-center justify-center gap-4 rounded-full border border-white/40 bg-white/15 px-[25px] py-[14px] text-[18px] text-white hover:no-underline"
            >
              Ver tiendas reales
            </a>
          </div>
        </section>
      </div>

      <LandingCommunity />

      <LandingTienda />
      <LandingCanales />

      <LandingCta />
      <LandingFooter />
    </div>
  );
}
