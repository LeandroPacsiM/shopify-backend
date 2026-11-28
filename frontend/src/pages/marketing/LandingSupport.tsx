import { BookOpen, ChevronRight, LifeBuoy, Newspaper, Users } from 'lucide-react';

const CARDS = [
  {
    t: 'Blog',
    d: 'Consigue todos los consejos de marketing y estrategia que necesitas para tu negocio online.',
    link: 'Leer',
    Icon: Newspaper,
    chip: 'linear-gradient(46.87deg, #96e4e9 0%, #82f953 96.94%)',
  },
  {
    t: 'Cursos online',
    d: 'Aprende tácticas probadas con acceso instantáneo a lecciones de emprendedores exitosos.',
    link: 'Aprender',
    Icon: BookOpen,
    chip: 'linear-gradient(45deg, #63ffa9 0%, #623aff 100%)',
  },
  {
    t: 'Comunidad',
    d: 'Conecta con marcas, socios y comercios que entienden Shopify.',
    link: 'Conversar',
    Icon: Users,
    chip: 'linear-gradient(46.87deg, #5576ed 0%, #6ffd96 96.94%)',
  },
  {
    t: 'Centro de ayuda',
    d: 'Encuentra respuestas con artículos y videos de nuestro equipo de soporte.',
    link: 'Obtener ayuda',
    Icon: LifeBuoy,
    chip: 'linear-gradient(150.75deg, #66d08a 17.95%, #436af4 93.13%)',
  },
];

export default function LandingSupport() {
  return (
    <section className="flex flex-col items-center gap-16 bg-black py-32">
      <div className="text-center">
        <p className="text-base font-bold uppercase tracking-[-0.32px] text-white">Soporte Shopify</p>
        <h2 className="mt-2 text-[48px] font-bold leading-[56px] tracking-[-0.96px] text-white">
          La ayuda que necesitas,
          <br />
          cuando la necesitas
        </h2>
      </div>
      <div className="grid w-full max-w-[1152px] grid-cols-1 gap-6 px-6 sm:grid-cols-2">
        {CARDS.map((c) => (
          <a
            key={c.t}
            href="#"
            onClick={(e) => e.preventDefault()}
            className="rounded-2xl border border-[#1b1c1c] p-12 text-white hover:no-underline"
            style={{
              backgroundImage:
                'linear-gradient(180deg, #0a0a0a 0%, rgba(5,5,5,0.58) 100%), linear-gradient(90deg, #1b1c1c 0%, #1b1c1c 100%)',
            }}
          >
            <span
              className="flex h-14 w-14 items-center justify-center rounded-[14px] text-black"
              style={{ backgroundImage: c.chip }}
            >
              <c.Icon size={24} />
            </span>
            <span className="mt-8 block text-[40px] font-bold leading-[44px]">{c.t}</span>
            <span className="mt-4 block text-[18px] leading-7">{c.d}</span>
            <span className="mt-12 inline-flex items-center gap-3 rounded-full border border-[#283034] bg-[#1b1f21] px-[13px] py-[5px] text-base leading-6">
              {c.link}
              <ChevronRight size={12} />
            </span>
          </a>
        ))}
      </div>
    </section>
  );
}
