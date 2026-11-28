import logoBag from '../../assets/footer/logo-bag.svg';
import globe from '../../assets/footer/globe.svg';
import chevron from '../../assets/footer/chevron.svg';
import socialFacebook from '../../assets/footer/social-facebook.svg';
import socialX from '../../assets/footer/social-x.svg';
import socialYoutube from '../../assets/footer/social-youtube.svg';
import socialInstagram from '../../assets/footer/social-instagram.svg';
import socialTiktok from '../../assets/footer/social-tiktok.svg';
import socialLinkedin from '../../assets/footer/social-linkedin.svg';
import socialPinterest from '../../assets/footer/social-pinterest.svg';

const COLS_TOP: { h: string; items: string[] }[] = [
  {
    h: 'Shopify',
    items: [
      'About',
      'Careers',
      'Investors',
      'Press and Media',
      'Partners',
      'Affiliates',
      'Legal',
      'Service status',
    ],
  },
  {
    h: 'Support',
    items: ['Merchant support', 'Help center', 'Hire a Partner', 'Shopify Community', 'Shopify Events'],
  },
  { h: 'Developers', items: ['Shopify.dev', 'API documentation', 'Dev Degree'] },
  {
    h: 'Products',
    items: [
      'Shop',
      'Shop Pay',
      'Shopify Plus',
      'Shopify Fulfillment Network',
      'Linkpop',
      'Shopify for enterprise',
    ],
  },
];

const COLS_BOTTOM: { h: string; items: string[] }[] = [
  {
    h: 'Global impact',
    items: ['Sustainability', 'Social impact', 'Build Black', 'Build Native', 'Research'],
  },
  {
    h: 'Solutions',
    items: ['Online store builder', 'Website builder', 'Ecommerce website'],
  },
];

const LEGAL = ['Terms of Service', 'Privacy Policy', 'Sitemap', 'Privacy Choices'];

const SOCIALS = [
  { alt: 'Facebook', src: socialFacebook },
  { alt: 'X', src: socialX },
  { alt: 'YouTube', src: socialYoutube },
  { alt: 'Instagram', src: socialInstagram },
  { alt: 'TikTok', src: socialTiktok },
  { alt: 'LinkedIn', src: socialLinkedin },
  { alt: 'Pinterest', src: socialPinterest },
];

export default function LandingFooter() {
  return (
    <footer className="bg-white text-ink">
      <div className="mx-auto w-full max-w-[1260px] px-[90px]">
        <div className="grid grid-cols-[120px_repeat(4,1fr)] gap-x-8 py-20">
          <div>
            <img src={logoBag} alt="Shopify" className="h-[43px] w-auto" />
          </div>
          {COLS_TOP.map((c) => (
            <nav key={c.h} aria-label={c.h}>
              <h3 className="mb-6 text-base font-bold text-black">{c.h}</h3>
              <ul className="flex flex-col gap-2">
                {c.items.map((i) => (
                  <li key={i}>
                    <a
                      href="#"
                      onClick={(e) => e.preventDefault()}
                      className="py-0.5 text-base leading-6 text-[#18181b]"
                    >
                      {i}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
          <div />
          {COLS_BOTTOM.map((c) => (
            <nav key={c.h} aria-label={c.h} className="mt-[72px]">
              <h3 className="mb-6 text-base font-bold text-black">{c.h}</h3>
              <ul className="flex flex-col gap-2">
                {c.items.map((i) => (
                  <li key={i}>
                    <a
                      href="#"
                      onClick={(e) => e.preventDefault()}
                      className="py-0.5 text-base leading-6 text-[#18181b]"
                    >
                      {i}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
          <div />
          <div />
        </div>
        <div className="flex items-center justify-between gap-8 border-t border-black/20 py-8">
          <div className="flex items-center gap-14">
            <button
              type="button"
              className="flex items-center gap-1 py-3 text-base text-[#18181b]"
              aria-label="Region: USA"
            >
              <img src={globe} alt="" className="h-4 w-4" />
              <span className="leading-6">USA</span>
              <img src={chevron} alt="" className="ml-2 h-1.5 w-3" />
            </button>
            <ul className="flex flex-wrap items-center gap-x-10">
              {LEGAL.map((l) => (
                <li key={l}>
                  <a
                    href="#"
                    onClick={(e) => e.preventDefault()}
                    className="py-3 text-base leading-6 text-[#18181b]"
                  >
                    {l}
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <ul className="flex items-start gap-6">
            {SOCIALS.map((s) => (
              <li key={s.alt}>
                <a
                  href="#"
                  onClick={(e) => e.preventDefault()}
                  aria-label={s.alt}
                  className="block h-8 w-8"
                >
                  <img src={s.src} alt="" className="h-8 w-8" />
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}
