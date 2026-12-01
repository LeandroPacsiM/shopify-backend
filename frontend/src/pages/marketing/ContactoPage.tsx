import { useState } from 'react';
import type { FormEvent } from 'react';
import { Bolt, ChevronDown, Clock, Mail } from 'lucide-react';
import { Navbar } from './LandingPage';
import LandingFooter from './LandingFooter';

const TEMAS = ['Ventas', 'Soporte técnico', 'Facturación', 'Otro'] as const;

const FAQ = [
  {
    q: '¿Cómo creo mi tienda?',
    a: 'Te registras con tu correo, creas la tienda con nombre y dirección web, y publicas tu catálogo. Todo se hace desde el panel, sin configurar servidores.',
  },
  {
    q: '¿Qué planes hay disponibles?',
    a: 'Los planes y precios actuales se ven en la sección Planes del panel. Cada tienda se factura por separado y nace con periodo de prueba sin cobros.',
  },
  {
    q: '¿Cómo cobro mis ventas?',
    a: 'Conectas tu propia pasarela (Stripe en modo prueba por ahora). El dinero de tus ventas va directo a tu cuenta; no pasa por la plataforma.',
  },
];

export default function ContactoPage() {
  const [nombre, setNombre] = useState('');
  const [correo, setCorreo] = useState('');
  const [tema, setTema] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [abierta, setAbierta] = useState<number | null>(null);

  function enviar(e: FormEvent) {
    e.preventDefault();
    // Sin backend de contacto aún: se abre el cliente de correo con el
    // mensaje listo. Honestidad > respuesta falsa de "enviado".
    const asunto = encodeURIComponent(`[${tema || 'Contacto'}] ${nombre || 'Consulta'}`);
    const cuerpo = encodeURIComponent(`${mensaje}\n\n—\n${nombre}\n${correo}`);
    window.location.href = `mailto:soporte@plataforma.com?subject=${asunto}&body=${cuerpo}`;
  }

  return (
    <div className="min-h-screen bg-white">
      <Navbar variante="claro" />
      <main className="pt-[72px]">
        {/* Hero */}
        <section className="mx-auto w-full max-w-[1260px] px-5 sm:px-8 lg:px-[90px] pb-12 pt-16">
          <div className="inline-flex items-center gap-2 rounded-full bg-[#0d5926]/10 px-3.5 py-1">
            <span className="h-1.5 w-1.5 rounded-full bg-[#0d5926]" />
            <span className="text-[12px] font-semibold uppercase tracking-wider text-[#0d5926]">Contacto</span>
          </div>
          <h1 className="mt-6 text-[36px] font-bold leading-[42px] tracking-[-0.72px] sm:text-[44px] sm:leading-[52px] lg:text-[56px] lg:leading-[64px] lg:tracking-[-1.12px] text-black">
            Cuéntanos qué necesitas
          </h1>
          <p className="mt-6 max-w-xl text-[22px] leading-8 tracking-[-0.44px] text-[#52525b]">
            Respondemos de lunes a viernes.
          </p>
        </section>

        {/* Formulario + info */}
        <section className="mx-auto w-full max-w-[1260px] px-5 sm:px-8 lg:px-[90px] pb-24">
          <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
            {/* Formulario */}
            <form
              onSubmit={enviar}
              className="flex flex-col gap-6 rounded-2xl bg-white p-8 shadow-sm ring-1 ring-[#e1e3e5] md:p-10 lg:col-span-7"
            >
              <div className="flex flex-col gap-2">
                <label htmlFor="nombre" className="flex items-center justify-between text-[14px] font-semibold text-[#202223]">
                  <span>Nombre</span>
                  <span className="text-[12px] font-normal text-[#6d7175]">Requerido</span>
                </label>
                <input
                  id="nombre"
                  required
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  placeholder="Tu nombre completo"
                  className="h-12 w-full rounded-xl bg-[#f6f6f7] px-4 text-[16px] text-[#202223] outline-none transition-colors placeholder:text-[#8c9196] focus:bg-white focus:ring-1 focus:ring-[#0d5926]"
                />
              </div>
              <div className="flex flex-col gap-2">
                <label htmlFor="correo" className="flex items-center justify-between text-[14px] font-semibold text-[#202223]">
                  <span>Correo electrónico</span>
                  <span className="text-[12px] font-normal text-[#6d7175]">Personal o de tu negocio</span>
                </label>
                <input
                  id="correo"
                  type="email"
                  required
                  value={correo}
                  onChange={(e) => setCorreo(e.target.value)}
                  placeholder="tu@correo.com"
                  className="h-12 w-full rounded-xl bg-[#f6f6f7] px-4 text-[16px] text-[#202223] outline-none transition-colors placeholder:text-[#8c9196] focus:bg-white focus:ring-1 focus:ring-[#0d5926]"
                />
              </div>
              <div className="flex flex-col gap-2">
                <label htmlFor="tema" className="text-[14px] font-semibold text-[#202223]">Tema</label>
                <div className="relative">
                  <select
                    id="tema"
                    required
                    value={tema}
                    onChange={(e) => setTema(e.target.value)}
                    className="h-12 w-full cursor-pointer appearance-none rounded-xl bg-[#f6f6f7] px-4 pr-10 text-[16px] text-[#202223] outline-none transition-colors focus:bg-white focus:ring-1 focus:ring-[#0d5926]"
                  >
                    <option value="" disabled hidden>Selecciona una opción</option>
                    {TEMAS.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-5 w-5 -translate-y-1/2 text-[#6d7175]" />
                </div>
              </div>
              <div className="flex flex-col gap-2">
                <label htmlFor="mensaje" className="text-[14px] font-semibold text-[#202223]">Mensaje</label>
                <textarea
                  id="mensaje"
                  required
                  rows={5}
                  value={mensaje}
                  onChange={(e) => setMensaje(e.target.value)}
                  placeholder="¿En qué podemos ayudarte?"
                  className="min-h-[130px] w-full resize-y rounded-xl bg-[#f6f6f7] p-4 text-[16px] text-[#202223] outline-none transition-colors placeholder:text-[#8c9196] focus:bg-white focus:ring-1 focus:ring-[#0d5926]"
                />
                <span className="text-[12px] text-[#6d7175]">
                  Al enviar se abrirá tu cliente de correo con el mensaje listo.
                </span>
              </div>
              <div className="pt-2">
                <button
                  type="submit"
                  className="inline-flex items-center justify-center rounded-full bg-[#0d5926] px-8 py-3.5 text-[16px] font-semibold text-white transition-colors hover:bg-[#0a461e]"
                >
                  Enviar mensaje
                </button>
              </div>
            </form>

            {/* Info */}
            <div className="flex flex-col gap-5 lg:col-span-5">
              <div className="flex items-start gap-4 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-[#e1e3e5]">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#f6f6f7] text-[#0d5926]">
                  <Mail className="h-6 w-6" />
                </div>
                <div className="min-w-0">
                  <span className="text-[12px] uppercase tracking-wider text-[#6d7175]">Correo</span>
                  <p className="mt-0.5 truncate text-[16px] font-semibold text-[#202223]">soporte@plataforma.com</p>
                  <p className="mt-1 text-[14px] text-[#6d7175]">Escríbenos para consultas de ventas o soporte.</p>
                </div>
              </div>
              <div className="flex items-start gap-4 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-[#e1e3e5]">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#f6f6f7] text-[#0d5926]">
                  <Clock className="h-6 w-6" />
                </div>
                <div>
                  <span className="text-[12px] uppercase tracking-wider text-[#6d7175]">Horario</span>
                  <p className="mt-0.5 text-[16px] font-semibold text-[#202223]">Lunes a viernes, 9:00 – 18:00</p>
                </div>
              </div>
              <div className="flex items-start gap-4 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-[#e1e3e5]">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#f6f6f7] text-[#0d5926]">
                  <Bolt className="h-6 w-6" />
                </div>
                <div>
                  <span className="text-[12px] uppercase tracking-wider text-[#6d7175]">Tiempo de respuesta</span>
                  <p className="mt-0.5 text-[16px] font-semibold text-[#202223]">24 – 48 horas hábiles</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="mx-auto w-full max-w-[1260px] px-5 sm:px-8 lg:px-[90px] pb-28">
          <div className="max-w-3xl">
            <h2 className="text-[30px] font-bold leading-[38px] tracking-[-0.6px] md:text-[48px] md:leading-[56px] md:tracking-[-0.96px] text-black">
              Preguntas frecuentes
            </h2>
            <p className="mt-4 text-[18px] leading-[28px] text-[#52525b]">
              Respuestas directas sobre la plataforma.
            </p>
            <div className="mt-10 flex flex-col gap-4">
              {FAQ.map((f, i) => (
                <div key={f.q} className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-[#e1e3e5]">
                  <button
                    type="button"
                    onClick={() => setAbierta(abierta === i ? null : i)}
                    className="flex w-full items-center justify-between gap-4 text-left"
                  >
                    <span className="text-[16px] font-semibold text-[#202223]">{f.q}</span>
                    <ChevronDown
                      className={`h-5 w-5 shrink-0 text-[#6d7175] transition-transform duration-200 ${abierta === i ? 'rotate-180' : ''}`}
                    />
                  </button>
                  {abierta === i && (
                    <p className="mt-3 text-[16px] leading-6 text-[#52525b]">{f.a}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>
      <LandingFooter />
    </div>
  );
}
