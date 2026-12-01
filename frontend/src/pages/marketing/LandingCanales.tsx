import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

export default function LandingCanales() {
  return (
    <section className="bg-white py-16" id="canales">
      <div className="mx-auto w-full max-w-[1260px] px-5 sm:px-8 lg:px-[90px]">
        <div className="flex flex-wrap items-center justify-between gap-10">
          <div className="max-w-[630px]">
            <p className="text-base font-bold uppercase tracking-[-0.32px] text-black">
              Canales de venta
            </p>
            <h2 className="mt-2 text-[30px] font-bold leading-[38px] tracking-[-0.6px] md:text-[48px] md:leading-[56px] md:tracking-[-0.96px] text-black">
              Vende online,
              <br />
              a tu manera
            </h2>
          </div>
          <div className="w-full max-w-[420px]">
            <p className="text-base leading-6 tracking-[-0.32px] text-[#3f3f46]">
              Publica tu tienda, gestiona tu catálogo y recibe pedidos desde un solo panel.
              Tus clientes compran directo en tu vitrina.
            </p>
            <Link
              to="/registro"
              className="mt-16 flex items-center justify-between border-b border-black pb-[17px] text-[18px] font-medium leading-7 text-black hover:no-underline"
            >
              Empezar a vender
              <ArrowRight size={24} />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
