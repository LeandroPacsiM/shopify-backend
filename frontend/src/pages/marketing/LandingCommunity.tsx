import { Code2, Handshake, Infinity as InfinityIcon, Layers, Store } from 'lucide-react';
import globe from '../../assets/globe.png';

const STATS = [
  { n: 'Millones', d: 'de comercios en todo el mundo' },
  { n: '170+', d: 'países representados' },
  { n: '10%', d: 'del comercio electrónico de EE. UU.' },
  { n: '$444B', d: 'actividad económica global' },
];

const CARDS = [
  {
    t: 'Empresa',
    d: 'El stack moderno y flexible para el retail empresarial.',
    Icon: Layers,
    chip: 'bg-emerald-100 text-emerald-600',
  },
  {
    t: 'Plus',
    d: 'Una solución de comercio para marcas digitales en crecimiento.',
    Icon: InfinityIcon,
    chip: 'bg-pink-100 text-pink-600',
  },
  {
    t: 'Socios',
    d: 'Ofrece tu experiencia a comercios Shopify de todo el mundo.',
    Icon: Handshake,
    chip: 'bg-blue-100 text-blue-600',
  },
  {
    t: 'Desarrolladores',
    d: 'Construye el futuro del comercio con la potente API de Shopify.',
    Icon: Code2,
    chip: 'bg-red-100 text-red-600',
  },
  {
    t: 'Tiendas físicas',
    d: 'El sistema completo para vender en persona.',
    Icon: Store,
    chip: 'bg-violet-100 text-violet-600',
  },
];

export default function LandingCommunity() {
  return (
    <section className="overflow-x-clip bg-white" id="comunidad">
      <div className="mx-auto w-full max-w-[1440px] px-[90px] pt-8">
        <div className="grid items-start gap-10 lg:grid-cols-[1fr_735px]">
          <img
            src={globe}
            alt="Comercios Shopify en todo el mundo"
            className="w-full lg:-ml-[30%] lg:w-[130%] lg:max-w-none"
          />
          <div>
            <h2 className="max-w-[735px] text-[46px] font-bold leading-[52px] tracking-tight text-black">
              Descubre por qué millones de emprendedores eligieron Shopify para crear su negocio —
              <span className="bg-gradient-to-r from-[#e9f9f4] via-[#cfebfe] via-[45.31%] to-[#f2eefe]">
                {' '}
                desde el hola mundo hasta la bolsa.
              </span>
            </h2>
            <div className="mt-10 grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2">
              {STATS.map((s) => (
                <div key={s.n} className="flex gap-7">
                  <span className="w-1 shrink-0 self-stretch rounded bg-gradient-to-b from-[#01bae2] to-[#01e2a2]" />
                  <div>
                    <p className="text-[40px] font-medium leading-[44px] text-black">{s.n}</p>
                    <p className="mt-0.5 text-[18px] leading-7 text-[#52525b]">{s.d}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
        <p className="mt-16 text-base font-medium uppercase text-[#08445e]">
          Explora la comunidad de comercio más grande del mundo
        </p>
        <div className="mt-4 flex flex-wrap justify-center gap-6 pb-16">
          {CARDS.map((c) => (
            <CardLink key={c.t} card={c} />
          ))}
        </div>
      </div>
    </section>
  );
}

function CardLink({ card }: { card: (typeof CARDS)[number] }) {
  const { Icon } = card;
  return (
    <a
      href="#"
      onClick={(e) => e.preventDefault()}
      className="w-[232px] rounded-lg bg-white p-6 text-black shadow-[0px_8px_48px_0px_#eee,0px_4px_8px_0px_rgba(66,71,76,0.06),0px_0px_1px_0px_rgba(66,71,76,0.48)] hover:no-underline"
    >
      <span
        className={`flex h-14 w-14 items-center justify-center rounded-full ${card.chip}`}
      >
        <Icon size={26} />
      </span>
      <span className="mt-12 block text-[18px] font-medium leading-7">{card.t}</span>
      <span className="mt-2 block text-base leading-6 text-[#52525b]">{card.d}</span>
    </a>
  );
}
