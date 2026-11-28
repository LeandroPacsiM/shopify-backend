import tiendaEditor from '../../assets/tienda-editor.png';

const FEATURES = [
  {
    t: 'Crea tu tienda online',
    d: 'Dale vida a tu visión con nuestro creador con arrastrar y soltar. Sin saber programar: solo tu próxima gran idea.',
    l: 'Constructor de tiendas',
  },
  {
    t: 'Diseña la marca que quieres',
    d: 'Elige entre plantillas personalizables creadas por una comunidad de diseñadores de talla mundial.',
    l: 'Tienda de temas',
  },
  {
    t: 'Poténciala con apps',
    d: 'Agrega funciones a tu tienda con apps creadas por desarrolladores de confianza.',
    l: 'Tienda de apps',
  },
];

export default function LandingTienda() {
  return (
    <section className="bg-[#f9fafb] py-20" id="tienda">
      <div className="mx-auto w-full max-w-[1260px] px-[90px]">
        <p className="text-base font-bold uppercase tracking-[-0.32px] text-[#08445e]">
          Crea una tienda online
        </p>
        <h2 className="mt-2 text-[48px] font-bold leading-[56px] tracking-[-0.96px] text-black">
          Tu tienda, a tu manera
        </h2>
        <img
          src={tiendaEditor}
          alt="Editor de tiendas Shopify con una tienda de ejemplo"
          className="mt-16 w-full rounded-xl shadow-[0px_1px_2px_0px_rgba(0,0,0,0.05)]"
        />
        <div className="mt-6 grid grid-cols-1 gap-10 border-t border-[#e4e4e7] pt-6 md:grid-cols-3">
          {FEATURES.map((f) => (
            <div key={f.t}>
              <h3 className="text-[20px] font-bold leading-7 text-[#52525b]">{f.t}</h3>
              <p className="mt-3 text-[18px] leading-7 text-[#52525b]">{f.d}</p>
              <span className="mt-4 block text-base font-bold leading-6 text-[#52525b] underline underline-offset-2">
                {f.l}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
