import { Link } from 'react-router-dom';
import logoBag from '../../assets/footer/logo-bag.svg';

const NAV_FOOTER = [
  { to: '/nosotros', label: 'Nosotros' },
  { to: '/contacto', label: 'Contacto' },
];

export default function LandingFooter() {
  return (
    <footer className="bg-white text-ink">
      <div className="mx-auto w-full max-w-[1260px] px-5 sm:px-8 lg:px-[90px]">
        <div className="flex flex-col items-center justify-between gap-4 border-t border-black/20 py-8 sm:flex-row">
          <div className="flex flex-col items-center gap-3 sm:flex-row sm:items-center sm:gap-4">
            <img src={logoBag} alt="Logo" className="h-[43px] w-auto" />
            <ul className="flex flex-wrap items-center gap-x-6">
              {NAV_FOOTER.map((n) => (
                <li key={n.to}>
                  <Link to={n.to} className="py-3 text-base leading-6 text-[#18181b]">
                    {n.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <p className="text-sm text-[#52525b]">© {new Date().getFullYear()}</p>
        </div>
      </div>
    </footer>
  );
}
