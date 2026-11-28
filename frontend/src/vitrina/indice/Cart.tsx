import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Minus, Plus } from 'lucide-react';
import type { CarritoVitrina, VitrinaTienda } from '../gummi/tipos';
import { formatoPrecio } from '../gummi/tipos';
import { acentoIndice } from './chrome';

/** Bolsa `/t/:slug/carrito` con estilo Índice (cantidades editables). */
export function IndiceCart({
  tienda,
  carrito,
  onCambiarCantidad,
  onQuitar,
}: {
  tienda: VitrinaTienda | null;
  carrito: CarritoVitrina | null;
  onCambiarCantidad: (varianteId: number, cantidad: number) => Promise<void>;
  onQuitar: (varianteId: number) => Promise<void>;
}) {
  const slug = tienda?.slug ?? '';
  const acento = acentoIndice(tienda);
  const lineas = carrito?.lineas ?? [];
  const [editando, setEditando] = useState(false);

  async function alCambiar(varianteId: number, cantidad: number) {
    if (cantidad < 1 || editando) return;
    setEditando(true);
    try {
      await onCambiarCantidad(varianteId, cantidad);
    } finally {
      setEditando(false);
    }
  }

  async function alQuitarLinea(varianteId: number) {
    if (editando) return;
    setEditando(true);
    try {
      await onQuitar(varianteId);
    } finally {
      setEditando(false);
    }
  }

  if (lineas.length === 0) {
    return (
      <div className="mx-auto max-w-[1180px] bg-white px-4 py-16 text-center sm:px-8">
        <h1 className="text-3xl font-black uppercase tracking-[-0.04em] text-[#111110]">Pedido vacío</h1>
        <p className="mt-2 text-sm text-[#6e6c62]">Aún no elegiste piezas del índice.</p>
        <Link
          to={`/t/${slug}`}
          className="mt-5 inline-block px-5 py-3 text-sm font-bold text-white no-underline"
          style={{ background: acento }}
        >
          Ver el índice
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1180px] bg-white px-4 py-10 text-[#111110] sm:px-8">
      <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#6e6c62]">Tu pedido</span>
      <h1 className="mt-1 text-3xl font-black uppercase tracking-[-0.04em]">Índice del pedido</h1>
      <div className="mt-6 divide-y divide-[#d9d4c2] border-y border-[#d9d4c2]">
        {lineas.map((l, i) => (
          <div key={l.varianteId} className="grid grid-cols-[32px_minmax(0,1fr)_auto] items-center gap-3 py-4">
            <span className="text-xs text-[#6e6c62]">{String(i + 1).padStart(2, '0')}</span>
            <div className="min-w-0">
              <strong className="block truncate text-sm sm:text-base">
                {l.productoTitulo ?? l.sku}
              </strong>
              <span className="mt-1 block text-xs text-[#6e6c62]">
                {l.sku} · {formatoPrecio(l.precioUnitario)} c/u
              </span>
              <div className="mt-2 flex items-center gap-2">
                <button
                  type="button"
                  disabled={editando}
                  onClick={() => alCambiar(l.varianteId, l.cantidad - 1)}
                  className="grid h-8 w-8 place-items-center rounded-full border border-[#d9d4c2] text-[#111110] disabled:opacity-40"
                  aria-label="Restar"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="min-w-6 text-center text-sm font-bold">{l.cantidad}</span>
                <button
                  type="button"
                  disabled={editando}
                  onClick={() => alCambiar(l.varianteId, l.cantidad + 1)}
                  className="grid h-8 w-8 place-items-center rounded-full border border-[#d9d4c2] text-[#111110] disabled:opacity-40"
                  aria-label="Sumar"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={editando}
                  onClick={() => alQuitarLinea(l.varianteId)}
                  className="text-xs text-[#6e6c62] underline underline-offset-2 hover:text-[#111110] disabled:opacity-40"
                >
                  Quitar
                </button>
              </div>
            </div>
            <strong className="min-w-[90px] text-right text-sm">{formatoPrecio(l.total)}</strong>
          </div>
        ))}
      </div>
      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="text-sm text-[#6e6c62]">
          Total del pedido{' '}
          <strong className="ml-2 text-xl text-[#111110]">{formatoPrecio(carrito?.subtotal ?? 0)}</strong>
        </div>
        <Link
          to={`/t/${slug}`}
          className="px-6 py-3 text-center text-sm font-bold text-white no-underline"
          style={{ background: acento }}
        >
          Seguir explorando
        </Link>
      </div>
      <Link
        to={`/checkout/${slug}`}
        className="mt-4 block px-6 py-3.5 text-center text-sm font-bold text-white no-underline"
        style={{ background: acento }}
      >
        Continuar al checkout
      </Link>
    </div>
  );
}
