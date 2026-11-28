import logo from '../../assets/shopify-logo.svg';

/** Wordmark oficial del Figma (variante clara, solo fondos oscuros). */
export default function Logo({ height = 28 }: { height?: number }) {
  return <img src={logo} alt="Shopify" style={{ height, width: 'auto', display: 'block' }} />;
}
