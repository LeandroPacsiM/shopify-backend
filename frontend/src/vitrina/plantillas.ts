/** Plantillas de vitrina instaladas (una por tienda vía `template_id`). */

export const PLANTILLAS = [
  { id: 'gummi', nombre: 'Gummi' },
  { id: 'indice', nombre: 'Índice' },
] as const;

export type PlantillaId = (typeof PLANTILLAS)[number]['id'];

/** Normaliza cualquier valor a una plantilla válida (Gummi por defecto). */
export function normalizarPlantilla(v: unknown): PlantillaId {
  return v === 'indice' ? 'indice' : 'gummi';
}
