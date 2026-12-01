import { Link } from 'react-router-dom';

export default function LandingCta() {
  return (
    <section
      className="flex flex-col items-center justify-center px-6 py-16"
      style={{ backgroundImage: 'linear-gradient(164.44deg, #5fd5b6 0%, #4bfe85 100%)' }}
    >
      <div className="flex w-full max-w-[832px] flex-col items-center gap-6">
        <div className="text-center">
          <h2 className="text-[30px] font-bold leading-[38px] tracking-[-0.6px] md:text-[48px] md:leading-[56px] md:tracking-[-0.96px] text-black">
            Haz crecer
            <br />
            tu negocio aquí
          </h2>
          <p className="mt-4 text-[22px] leading-8 tracking-[-0.44px] text-black">
            Ya sea que quieras vender en tu calle o en todo el mundo, tenemos todas las herramientas
            que necesitas.
          </p>
        </div>
        <Link
          to="/registro"
          className="rounded-full bg-black px-[26px] py-[14px] text-center text-[18px] font-bold tracking-[-0.18px] text-white hover:no-underline"
        >
          Empezar gratis
        </Link>
      </div>
    </section>
  );
}
