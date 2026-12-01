import { Link } from 'react-router-dom';
import { CheckCircle2, DollarSign, HeartHandshake, PenTool, UserPlus, Wallet } from 'lucide-react';
import { Navbar } from './LandingPage';
import LandingFooter from './LandingFooter';

const PASOS = [
  {
    n: '01',
    t: 'Crea tu cuenta',
    d: 'Regístrate con tu correo y crea tu tienda en minutos.',
    Icon: UserPlus,
  },
  {
    n: '02',
    t: 'Personalízala',
    d: 'Elige un tema, sube tu logo y publica tu catálogo.',
    Icon: PenTool,
  },
  {
    n: '03',
    t: 'Vende',
    d: 'Recibe pedidos y cobra con tu propia pasarela.',
    Icon: Wallet,
  },
];

const VALORES = [
  {
    t: 'Simplicidad',
    d: 'Menos configuración, más velocidad. Lo esencial al frente.',
    Icon: DollarSign,
  },
  {
    t: 'Honestidad',
    d: 'Condiciones claras: cada tienda se factura por separado y hay periodo de prueba sin cobros.',
    Icon: CheckCircle2,
  },
  {
    t: 'Cercanía',
    d: 'Soporte directo con el equipo de la plataforma, sin intermediarios.',
    Icon: HeartHandshake,
  },
];

export default function NosotrosPage() {
  return (
    <div className="min-h-screen bg-white">
      <Navbar variante="claro" />
      <main className="pt-[72px]">
        {/* Hero */}
        <section className="mx-auto w-full max-w-[1260px] px-5 sm:px-8 lg:px-[90px] pb-8 pt-16">
          <div className="inline-flex items-center gap-2 rounded-full bg-[#f0f7f2] px-3.5 py-1">
            <span className="h-1.5 w-1.5 rounded-full bg-[#0d5926]" />
            <span className="text-[12px] font-semibold uppercase tracking-wider text-[#0d5926]">Nosotros</span>
          </div>
          <h1 className="mt-6 max-w-4xl text-[36px] font-bold leading-[42px] tracking-[-0.72px] sm:text-[44px] sm:leading-[52px] lg:text-[56px] lg:leading-[64px] lg:tracking-[-1.12px] text-black">
            Somos la plataforma para vender online
          </h1>
          <p className="mt-6 max-w-3xl text-[22px] leading-8 tracking-[-0.44px] text-[#52525b]">
            Construimos herramientas simples para que cualquier emprendedor publique su tienda,
            gestione su catálogo y venda directo a sus clientes.
          </p>
        </section>

        {/* Misión */}
        <section className="mx-auto w-full max-w-[1260px] px-5 sm:px-8 lg:px-[90px] py-16">
          <div className="rounded-2xl bg-[#f9fafb] p-10 md:p-14">
            <div className="grid grid-cols-1 items-start gap-12 md:grid-cols-2 md:gap-16">
              <div>
                <span className="block text-[12px] font-semibold uppercase tracking-widest text-[#08445e]">
                  Enfoque fundamental
                </span>
                <h2 className="mt-3 text-[28px] font-bold leading-[36px] tracking-tight md:text-[42px] md:leading-[50px] text-black">
                  Nuestra misión — Quitarle fricción a vender en internet.
                </h2>
              </div>
              <div className="flex flex-col gap-6">
                {[
                  ['Tu tienda, tu marca, tus clientes.', 'Control sobre la identidad y la relación directa con tu audiencia.'],
                  ['Sin comisiones ocultas: cobras en tu propia pasarela.', 'El dinero de tus ventas va directo a tu cuenta.'],
                  ['Datos claros y soporte directo.', 'Respuestas humanas y un panel sin jerga técnica.'],
                ].map(([t, d]) => (
                  <div key={t} className="flex items-start gap-4 rounded-xl bg-white p-6 shadow-sm">
                    <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#0d5926]/10">
                      <CheckCircle2 className="h-5 w-5 text-[#0d5926]" />
                    </div>
                    <div>
                      <p className="text-[16px] font-semibold text-[#202223]">{t}</p>
                      <p className="mt-1 text-[14px] text-[#6d7175]">{d}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Cómo funciona */}
        <section className="mx-auto w-full max-w-[1260px] px-5 sm:px-8 lg:px-[90px] py-16">
          <div className="mb-12 flex flex-col justify-between md:flex-row md:items-end">
            <div>
              <span className="block text-[12px] font-semibold uppercase tracking-widest text-[#0d5926]">
                Paso a paso
              </span>
              <h2 className="mt-2 text-[30px] font-bold leading-[38px] tracking-[-0.6px] md:text-[48px] md:leading-[56px] md:tracking-[-0.96px] text-black">
                Cómo funciona
              </h2>
            </div>
            <p className="mt-3 max-w-sm text-[16px] leading-6 text-[#52525b] md:mt-0">
              De la idea a la primera venta en tres pasos.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
            {PASOS.map((p) => (
              <div key={p.n} className="flex flex-col justify-between rounded-2xl bg-white p-8 shadow-[0px_1px_2px_0px_rgba(0,0,0,0.05)] ring-1 ring-[#e4e4e7] transition-colors hover:bg-[#fafafa]">
                <div>
                  <div className="mb-8 flex items-center justify-between">
                    <span className="rounded-full bg-[#0d5926]/10 px-3.5 py-1 text-[16px] font-bold text-[#0d5926]">
                      {p.n}
                    </span>
                    <p.Icon className="h-5 w-5 text-[#6d7175]" />
                  </div>
                  <h3 className="mb-3 text-[32px] font-semibold leading-[40px] tracking-[-0.48px] text-black">{p.t}</h3>
                  <p className="text-[18px] leading-[28px] text-[#52525b]">{p.d}</p>
                </div>
                <div className="mt-8 pt-4">
                  <div className="h-1 w-12 rounded-full bg-[#0d5926]" />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Valores */}
        <section className="mx-auto w-full max-w-[1260px] px-5 sm:px-8 lg:px-[90px] py-16">
          <div className="mb-12">
            <span className="block text-[12px] font-semibold uppercase tracking-widest text-[#0d5926]">
              Principios rectores
            </span>
            <h2 className="mt-2 text-[30px] font-bold leading-[38px] tracking-[-0.6px] md:text-[48px] md:leading-[56px] md:tracking-[-0.96px] text-black">
              Nuestros valores
            </h2>
          </div>
          <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
            {VALORES.map((v) => (
              <div key={v.t} className="rounded-2xl bg-white p-8 shadow-sm ring-1 ring-[#e4e4e7] transition-shadow hover:shadow-md">
                <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-full bg-[#f6f6f7]">
                  <v.Icon className="h-7 w-7 text-[#0d5926]" />
                </div>
                <h3 className="mb-2 text-[32px] font-semibold leading-[40px] tracking-[-0.48px] text-black">{v.t}</h3>
                <p className="text-[16px] leading-6 text-[#52525b]">{v.d}</p>
              </div>
            ))}
          </div>
        </section>

        {/* CTA */}
        <section className="mx-auto mb-16 w-full max-w-[1260px] px-5 sm:px-8 lg:px-[90px]">
          <div
            className="relative overflow-hidden rounded-2xl p-12 text-center md:p-16"
            style={{ background: 'linear-gradient(135deg, #5fd5b6 0%, #4bfe85 100%)' }}
          >
            <div className="relative z-10 mx-auto flex max-w-2xl flex-col items-center">
              <h2 className="mb-8 text-[30px] font-bold leading-[38px] tracking-[-0.6px] md:text-[48px] md:leading-[56px] md:tracking-[-0.96px] text-black">
                Empieza gratis hoy
              </h2>
              <Link
                to="/registro"
                className="inline-flex items-center justify-center rounded-full bg-black px-8 py-4 text-[16px] font-semibold text-white transition-colors hover:bg-[#1a1a1a]"
              >
                Crear mi tienda
              </Link>
            </div>
            <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/20 blur-2xl" />
            <div className="pointer-events-none absolute -bottom-16 -left-16 h-64 w-64 rounded-full bg-emerald-900/10 blur-2xl" />
          </div>
        </section>
      </main>
      <LandingFooter />
    </div>
  );
}
