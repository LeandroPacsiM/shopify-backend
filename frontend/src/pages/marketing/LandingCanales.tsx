import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import canalOnline from '../../assets/canales/canal-online.png';
import canalPos from '../../assets/canales/canal-pos.png';
import canalSocial from '../../assets/canales/canal-social.png';

const FOTOS = [
  { src: canalOnline, alt: 'Comerciante atendiendo su tienda online' },
  { src: canalSocial, alt: 'Cliente comprando desde su celular' },
  { src: canalPos, alt: 'Pago con tarjeta en punto de venta' },
];

export default function LandingCanales() {
  return (
    <section className="bg-white py-16" id="canales">
      <div className="mx-auto w-full max-w-[1260px] px-[90px]">
        <div className="flex flex-wrap items-center justify-between gap-10">
          <div className="max-w-[630px]">
            <p className="text-base font-bold uppercase tracking-[-0.32px] text-black">
              Canales de venta
            </p>
            <h2 className="mt-2 text-[48px] font-bold leading-[56px] tracking-[-0.96px] text-black">
              Vende a cada cliente,
              <br />
              en todas partes
            </h2>
          </div>
          <div className="w-full max-w-[420px]">
            <p className="text-base leading-6 tracking-[-0.32px] text-[#3f3f46]">
              Vende online, en persona y en todo el mundo con las herramientas de marketing,
              integraciones sociales y canales de venta que necesitas para que tus productos lleguen
              a tus clientes.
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
        <div className="mt-16 flex items-center justify-between gap-6">
          {FOTOS.map((f) => (
            <img key={f.src} src={f.src} alt={f.alt} className="h-[404px] w-[404px] object-cover" />
          ))}
        </div>
      </div>
    </section>
  );
}
