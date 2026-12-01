import logoClaro from '../../assets/shopify-logo.svg';
import logoOscuro from '../../assets/shopify-logo-dark.svg';

/** Wordmark del Figma. `claro` = blanco (fondos oscuros); `oscuro` = negro (fondos claros). */
export default function Logo({ height = 28, variante = 'claro' }: { height?: number; variante?: 'claro' | 'oscuro' }) {
  return (
    <img
      src={variante === 'oscuro' ? logoOscuro : logoClaro}
      alt="Shopify"
      style={{ height, width: 'auto', display: 'block' }}
    />
  );
}
