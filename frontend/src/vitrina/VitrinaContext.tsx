import { createContext, useContext } from 'react';
import type { VitrinaTienda } from './gummi/tipos';

export type TabVitrina = 'inicio' | 'tienda' | 'guardados' | 'pedidos' | null;

/** Estado compartido del storefront (lo llena VitrinaLayout una vez):
 * evita que cada página re-consulte la tienda y re-pinte header/footer. */
export interface VitrinaEstado {
  tienda: VitrinaTienda | null;
  cargando: boolean;
  error: string | null;
  /** True cuando la restauración de sesión (cookie) ya terminó. */
  sesionLista: boolean;
  /** Plantilla efectiva (`?plantilla=` del editor o la guardada). */
  esIndice: boolean;
  unidadesCarrito: number;
  favoritosTotal: number;
  /** Tab inferior activo (móvil) — derivado de la URL por el layout. */
  tabActivo: TabVitrina;
  /** El carrito pinta su header mínimo ("Tu bolsa (N)" + X). */
  modoCarrito: boolean;
  fijarCarrito: (unidades: number) => void;
  fijarFavoritos: (total: number) => void;
  fijarTab: (tab: TabVitrina) => void;
  fijarModoCarrito: (activo: boolean) => void;
}

export const VitrinaContexto = createContext<VitrinaEstado | null>(null);

/** Hook del layout persistente (tienda compartida, contadores, tabs).
 * Se llama `useVitrinaCtx` para no chocar con el hook de datos
 * `useVitrina` (gummi) que usan las páginas. */
export function useVitrinaCtx(): VitrinaEstado {
  const ctx = useContext(VitrinaContexto);
  if (!ctx) {
    throw new Error('useVitrinaCtx requiere estar bajo VitrinaLayout');
  }
  return ctx;
}
