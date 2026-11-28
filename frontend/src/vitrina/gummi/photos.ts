import hero from '../../assets/gummi/hero.jpg';
import divider from '../../assets/gummi/divider.jpg';
import dealPack from '../../assets/gummi/deal-pack.jpg';
import dealMulti from '../../assets/gummi/deal-multi.jpg';
import dealIron from '../../assets/gummi/deal-iron.jpg';
import healthTall from '../../assets/gummi/health-tall.jpg';
import healthTop from '../../assets/gummi/health-top.jpg';
import healthBottom from '../../assets/gummi/health-bottom.jpg';
import prodHair from '../../assets/gummi/prod-hair.jpg';
import prodDetox from '../../assets/gummi/prod-detox.jpg';
import prodVitaminC from '../../assets/gummi/prod-vitaminc.jpg';
import prodRect8 from '../../assets/gummi/prod-rect8.jpg';
import reviewPack from '../../assets/gummi/review-pack.jpg';
import newsImg18 from '../../assets/gummi/news-img18.jpg';
import newsImg19 from '../../assets/gummi/news-img19.jpg';
import gal35 from '../../assets/gummi/gal-35.jpg';
import gal36 from '../../assets/gummi/gal-36.jpg';
import gal24 from '../../assets/gummi/gal-24.jpg';
import gal37 from '../../assets/gummi/gal-37.jpg';
import gal38 from '../../assets/gummi/gal-38.jpg';
import gal32 from '../../assets/gummi/gal-32.jpg';

export const GUMMI_IMG = {
  hero,
  divider,
  deal: [dealPack, dealMulti, dealIron, hero],
  health: { tall: healthTall, top: healthTop, bottom: healthBottom },
  products: [prodHair, prodDetox, prodVitaminC, prodRect8],
  review: reviewPack,
  news: [newsImg18, newsImg19, gal37],
  gallery: [gal35, gal36, gal38, gal32, gal24],
};

/** Foto determinista por producto (el catálogo aún no trae imagen): rota el pool según el id. */
const POOL = [prodHair, prodDetox, prodVitaminC, prodRect8, dealPack, dealMulti, dealIron, newsImg18];

export function photoForProduct(productId: string | number): string {
  const s = String(productId);
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return POOL[h % POOL.length];
}
