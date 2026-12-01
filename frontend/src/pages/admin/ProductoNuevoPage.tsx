import FormularioProducto from './ProductoForm';

/** Agregar producto: la PLANTILLA ÚNICA de producto en modo "crear"
 * (decisión 2026-11-27: /nuevo y /:id comparten la misma interfaz). */
export default function ProductoNuevoPage() {
  return <FormularioProducto modo="crear" />;
}
