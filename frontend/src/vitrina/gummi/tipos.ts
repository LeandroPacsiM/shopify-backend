/** Tipos de la vitrina Gummi mapeados a los DTOs reales del backend. */

import type { TemaConfig } from './tema';

export interface VitrinaTienda {
  id: number;
  nombre: string;
  slug: string;
  descripcion: string | null;
  logoUrl: string | null;
  bannerUrl: string | null;
  colorPrincipal: string | null;
  templateId: string;
  tema: TemaConfig;
  /** JSON crudo del back (para plantillas con otro esquema, p. ej. Índice). */
  temaCrudo: unknown;
}

export interface CardProducto {
  id: number;
  titulo: string;
  slug: string;
  precioDesde: number;
  imagenUrl: string | null;
}

export interface ImagenVitrina {
  id: number;
  url: string;
  textoAlt: string | null;
  posicion: number;
  /** Variante dueña de la foto (V34b); null = general (todas). */
  varianteId: number | null;
}

export interface VarianteDetalle {
  id: number;
  sku: string;
  precio: number;
  activo: boolean;
  /** Stock vendible real (null si la variante no controla stock). */
  vendible?: number | null;
}

export interface DetalleProducto {
  id: number;
  titulo: string;
  slug: string;
  descripcion: string | null;
  variantes: VarianteDetalle[];
  etiquetas: string[];
  imagenes: ImagenVitrina[];
}

export interface ColeccionVitrina {
  id: number;
  titulo: string;
  slug: string;
}

export interface LineaCarrito {
  varianteId: number;
  /** Título del producto (publicado) — lo que el cliente lee. */
  productoTitulo?: string;
  sku: string;
  cantidad: number;
  precioUnitario: number;
  total: number;
  /** Stock vendible de la variante (null si no controla stock). */
  vendible?: number | null;
}

export interface CarritoVitrina {
  id: number;
  token: string;
  estado: string;
  lineas: LineaCarrito[];
  subtotal: number;
}

/** Acento de la tienda (V29) con fallback terracota Gummi. */
export function acentoDe(tienda: VitrinaTienda | null): string {
  return tienda?.colorPrincipal ?? '#f6623e';
}

/** S/ con formato peruano. El back manda BigDecimal como número. */
export function formatoPrecio(valor: number): string {
  return new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN' }).format(valor);
}
