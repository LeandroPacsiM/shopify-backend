import { ArrowLeft, ArrowRight } from 'lucide-react';
import fotoAtras from '../../assets/testimonios/testimonio-atras.png';
import fotoFrente from '../../assets/testimonios/testimonio-frente.png';

export default function LandingTestimonial() {
  return (
    <section className="bg-white">
      <div className="mx-auto grid w-full max-w-[1260px] grid-cols-1 items-start gap-12 px-[90px] py-32 lg:grid-cols-[661px_551px] lg:gap-12">
        <div className="pt-8">
          <blockquote className="max-w-[626px] text-[46px] font-bold leading-[52px] text-black">
            Pasamos de quemar granos en nuestro garaje a necesitar una planta de 10.000 pies
            cuadrados para la demanda.
          </blockquote>
          <p className="mt-[58px] text-[30px] font-bold leading-9 text-black">BLK &amp; Bold</p>
          <p className="mt-4 text-base leading-6 text-black">
            <b>Rod Johnson</b> — Dueño
          </p>
          <div className="mt-12 flex gap-3">
            <button
              type="button"
              aria-label="Testimonio anterior"
              className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-black text-black"
            >
              <ArrowLeft size={16} />
            </button>
            <button
              type="button"
              aria-label="Testimonio siguiente"
              className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-black text-black"
            >
              <ArrowRight size={16} />
            </button>
          </div>
        </div>
        <div className="relative pb-10 pl-12">
          <img
            src={fotoAtras}
            alt=""
            aria-hidden
            className="absolute inset-x-12 top-0 rotate-7 rounded-md opacity-50"
          />
          <img
            src={fotoFrente}
            alt="Fundadores de BLK & Bold con sus productos"
            className="relative rounded-md"
          />
        </div>
      </div>
    </section>
  );
}
