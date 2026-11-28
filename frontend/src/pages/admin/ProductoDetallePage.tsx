import FormularioProducto from './ProductoForm';

/** Editar producto: la PLANTILLA ÚNICA de producto en modo "editar"
 * (decisión 2026-11-27: /nuevo y /:id comparten la misma interfaz). */
export default function ProductoDetallePage() {
  return <FormularioProducto modo="editar" />;
}
