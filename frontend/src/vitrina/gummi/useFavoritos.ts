import { useCallback, useState } from 'react';

/** Favoritos locales por tienda (sin cuenta, en este navegador). */
export function useFavoritos(slug: string | undefined) {
  const [ids, setIds] = useState<Set<number>>(() => {
    try {
      const crudo = localStorage.getItem(`favs-${slug ?? 'x'}`);
      return new Set(crudo ? (JSON.parse(crudo) as number[]) : []);
    } catch {
      return new Set();
    }
  });

  const guardar = useCallback(
    (next: Set<number>) => {
      setIds(new Set(next));
      try {
        localStorage.setItem(`favs-${slug ?? 'x'}`, JSON.stringify([...next]));
      } catch {
        /* sin almacenamiento */
      }
    },
    [slug],
  );

  const tiene = useCallback((id: number) => ids.has(id), [ids]);

  const alternar = useCallback(
    (id: number) => {
      const next = new Set(ids);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      guardar(next);
    },
    [ids, guardar],
  );

  return { tiene, alternar, total: ids.size, ids };
}
