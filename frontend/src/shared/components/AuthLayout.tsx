import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import Logo from './Logo';
import { Navbar } from '../../pages/marketing/LandingPage';

const PASOS = [
  { titulo: 'Crea tu cuenta', texto: 'Regístrate en segundos y crea tu tienda.' },
  { titulo: 'Activa tu tienda', texto: 'Tu tienda nace con prueba y tú como propietario.' },
  { titulo: 'Protege tu acceso (opcional)', texto: 'Activa la verificación en dos pasos cuando quieras.' },
];

export default function AuthLayout({
  titulo,
  subtitulo,
  children,
  pie,
  sinNavbarDesktop = false,
}: {
  titulo: string;
  subtitulo: string;
  children: ReactNode;
  pie?: ReactNode;
  /** Solo login: en desktop el panel negro ya orienta; el navbar sobra. */
  sinNavbarDesktop?: boolean;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      {/* Mismo navbar del landing para entrar/salir parejo. */}
      <div className={sinNavbarDesktop ? 'lg:hidden' : undefined}>
        <Navbar variante="claro" />
      </div>
      <div className="grid flex-1 grid-cols-1 lg:grid-cols-[1.1fr_1fr]">
        <aside className="hidden flex-col gap-12 bg-[#0c0c0c] px-12 py-10 text-white lg:flex">
          <Link to="/" aria-label="Volver al inicio">
            <Logo />
          </Link>
          <div>
            <h1 className="m-0 text-[clamp(34px,4vw,54px)] font-extrabold leading-[1.05] tracking-tight">
              Tu tienda online, a tu manera
            </h1>
            <p className="mt-4 max-w-[46ch] text-[17px] text-white/70">
              Crea tu tienda, gestiona productos, inventario y pedidos, y vende directo a tus clientes.
            </p>
          </div>
        <ul className="mt-auto flex list-none flex-col gap-3.5 p-0">
          {PASOS.map((p, i) => (
            <li key={p.titulo} className="flex items-start gap-3 text-sm text-white/85">
              <span className="flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-full bg-[#95bf47]/20 text-sm font-extrabold text-[#95bf47]">
                {i + 1}
              </span>
              <span>
                <b>{p.titulo}. </b>
                {p.texto}
              </span>
            </li>
          ))}
        </ul>
      </aside>
      <main className="flex flex-1 items-center justify-center bg-canvas p-6 sm:p-8 lg:p-10">
        <section className="w-full max-w-[440px] rounded-xl border border-[#e1e3e5] bg-white p-6 shadow-[0_1px_2px_rgba(0,0,0,0.06)] sm:p-7">
          <h2 className="m-0 text-[22px] font-bold tracking-tight text-ink">{titulo}</h2>
          <p className="mb-5 mt-1 text-sm text-subdued">{subtitulo}</p>
          {children}
          {pie && <div className="mt-[18px] text-center text-[13px] text-subdued">{pie}</div>}
        </section>
      </main>
      </div>
    </div>
  );
}
