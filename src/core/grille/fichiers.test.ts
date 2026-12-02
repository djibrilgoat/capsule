import { describe, expect, it } from 'vitest';
import { ecrireCsv, ecrireXlsx, lireCsv, lireXlsx, versExcel } from './fichiers';
import { Calcul } from './formules';

describe('CSV', () => {
  it('lit un CSV avec point-virgule et guillemets', () => {
    const d = lireCsv('﻿Nom;Montant\n"Courses; marché";12,50\nLoyer;220\n');
    expect(d.cellules).toEqual({ A1: 'Nom', B1: 'Montant', A2: 'Courses; marché', B2: '12,50', A3: 'Loyer', B3: '220' });
    expect(d.lignes).toBeGreaterThanOrEqual(3);
  });

  it('écrit un CSV pour Excel en français, avec le résultat des formules', () => {
    const csv = ecrireCsv({ cellules: { A1: 'Total', B1: '=SOMME(B2:B3)', B2: '12,5', B3: '7,5' }, lignes: 10, colonnes: 5 });
    expect(csv.startsWith('﻿')).toBe(true);
    expect(csv.slice(1).split('\r\n')).toEqual(['Total;20', ';12,5', ';7,5']);
  });
});

describe('Excel (.xlsx)', () => {
  it('traduit une formule Grille en formule Excel', () => {
    expect(versExcel('SOMME(A1:A3;2,5)')).toBe('SUM(A1:A3,2.5)');
    expect(versExcel('SI(A1>1;"oui, bien";"non")')).toBe('IF(A1>1,"oui, bien","non")');
    expect(versExcel('A1*12,5')).toBe('A1*12.5');
  });

  it('écrit puis relit un classeur : textes, nombres, formules, plusieurs feuilles', () => {
    const octets = ecrireXlsx([
      { nom: 'Budget', donnees: { cellules: { A1: 'Poste', B1: 'Montant', A2: 'Loyer & charges', B2: '220', A3: 'Free', B3: '21,99', B4: '=SOMME(B2:B3)' }, lignes: 10, colonnes: 4, entete: 1 } },
      { nom: 'Notes', donnees: { cellules: { A1: 'Bonjour <monde>' }, lignes: 5, colonnes: 2 } },
    ]);
    const feuilles = lireXlsx(octets);
    expect(feuilles.map((f) => f.nom)).toEqual(['Budget', 'Notes']);
    const b = feuilles[0].donnees;
    expect(b.cellules.A2).toBe('Loyer & charges');
    expect(b.cellules.B3).toBe('21,99');
    expect(b.cellules.B4).toBe('=SOMME(B2:B3)');
    expect(new Calcul(b.cellules, b.lignes, b.colonnes).valeur('B4')).toBeCloseTo(241.99);
    expect(feuilles[1].donnees.cellules.A1).toBe('Bonjour <monde>');
  });
});

describe('Menus déroulants dans Excel', () => {
  it('garde les listes de choix à l’export et les relit à l’import', () => {
    const octets = ecrireXlsx([
      { nom: 'Suivi', donnees: { cellules: { A1: 'Facture', B1: 'Statut', B2: 'Payé' }, lignes: 10, colonnes: 3, listes: { B2: ['Payé', 'En attente', 'Annulé'], B3: ['Payé', 'En attente', 'Annulé'] } } },
    ]);
    const [f] = lireXlsx(octets);
    expect(f.donnees.listes).toEqual({ B2: ['Payé', 'En attente', 'Annulé'], B3: ['Payé', 'En attente', 'Annulé'] });
    expect(f.donnees.cellules.B2).toBe('Payé');
  });
});
