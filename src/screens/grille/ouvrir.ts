import { useCallback } from 'react';
import { chargerGrilles, demanderGrille } from '../../core/grille';
import { useUi } from '../../state/ui';

/** Ouvre une grille précise dans Grille (depuis la Constellation, la carte des projets…). */
export function useOuvrirGrille() {
  const { aller, toast } = useUi();
  return useCallback(
    async (id: string) => {
      if (!(await chargerGrilles()).some((g) => g.id === id)) {
        toast({ message: 'Cette grille n’est pas sur cet ordinateur (supprimée, ou reliée par quelqu’un d’autre).' });
        return;
      }
      demanderGrille(id);
      aller('grilles');
    },
    [aller, toast],
  );
}
