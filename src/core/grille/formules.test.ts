import { describe, expect, it } from 'vitest';
import { adresse, affichage, Calcul, indexColonne, lettre, lireAdresse, lireNombre } from './formules';

const calc = (cellules: Record<string, string>) => new Calcul(cellules, 100, 26);
const v = (cellules: Record<string, string>, a: string) => calc(cellules).valeur(a);

describe('Adresses et nombres', () => {
  it('passe des colonnes aux lettres et inversement', () => {
    expect([0, 25, 26, 27, 701].map(lettre)).toEqual(['A', 'Z', 'AA', 'AB', 'ZZ']);
    expect(indexColonne('AB')).toBe(27);
    expect(adresse(2, 9)).toBe('C10');
    expect(lireAdresse('$B$3')).toEqual({ col: 1, ligne: 2 });
  });

  it('lit les nombres comme on les tape en France', () => {
    expect(['12', '12,5', '12.5', '1 234,56', '1.234,56', '2,456', '15 €', '-3', '20 %', 'abc', ''].map(lireNombre)).toEqual([
      12, 12.5, 12.5, 1234.56, 1234.56, 2.456, 15, -3, 0.2, null, null,
    ]);
  });
});

describe('Formules', () => {
  const g = { A1: '10', A2: '20', A3: '15 €', A4: 'texte', B1: '=A1+A2', B2: '=SOMME(A1:A4)', B3: '=MOYENNE(A1:A3)' };

  it('calcule les opérations et les fonctions de base', () => {
    expect(v(g, 'B1')).toBe(30);
    expect(v(g, 'B2')).toBe(45); // le texte d'une plage est ignoré
    expect(v(g, 'B3')).toBe(15);
    expect(v({ A1: '4', B1: '=A1^2-(A1/2)*3' }, 'B1')).toBe(10);
    expect(v({ A1: '200', B1: '=A1*12,5%' }, 'B1')).toBe(25);
  });

  it('accepte l’écriture française et anglaise', () => {
    expect(v({ A1: '1,5', A2: '2', B1: '=SOMME(A1:A2;10)' }, 'B1')).toBe(13.5);
    expect(v({ A1: '1.5', A2: '2', B1: '=SUM(A1:A2, 10)' }, 'B1')).toBe(13.5);
    expect(v({ A1: '2,456', B1: '=ARRONDI(A1;1)' }, 'B1')).toBe(2.5);
    expect(v({ A1: '2.456', B1: '=ROUND(A1, 2)' }, 'B1')).toBe(2.46);
  });

  it('gère les conditions et le texte', () => {
    expect(v({ A1: '150', B1: '=SI(A1>100;"cher";"ok")' }, 'B1')).toBe('cher');
    expect(v({ A1: '50', B1: '=IF(A1>100, "cher", "ok")' }, 'B1')).toBe('ok');
    expect(v({ A1: 'Bon', B1: '="Bon"&"jour"' }, 'B1')).toBe('Bonjour');
    expect(v({ A1: '3', B1: '=ET(A1>1;A1<5)' }, 'B1')).toBe(true);
  });

  it('fait SOMME.SI et NB.SI, utiles pour un budget', () => {
    const b = { A1: 'Courses', B1: '20', A2: 'Snacks', B2: '5', A3: 'Courses', B3: '30', C1: '=SOMME.SI(A1:A3;"Courses";B1:B3)', C2: '=NB.SI(B1:B3;">10")' };
    expect(v(b, 'C1')).toBe(50);
    expect(v(b, 'C2')).toBe(2);
  });

  it('donne des erreurs claires', () => {
    expect(v({ A1: '5', B1: '=A1/0' }, 'B1')).toEqual({ erreur: '#DIV/0!' });
    expect(v({ B1: '=TRUC(1)' }, 'B1')).toEqual({ erreur: '#NOM?' });
    expect(v({ A1: 'abc', B1: '=A1*2' }, 'B1')).toEqual({ erreur: '#VALEUR!' });
    expect(v({ A1: '=B1', B1: '=A1' }, 'A1')).toEqual({ erreur: '#CYCLE!' });
    expect(v({ B1: '=SOMME(A1:' }, 'B1')).toEqual({ erreur: '#ERREUR!' });
  });

  it('affiche joliment le résultat', () => {
    expect(affichage('=A1', 1234.5)).toBe('1 234,5');
    expect(affichage('15 €', 15)).toBe('15 €');
    expect(affichage('=1/0', { erreur: '#DIV/0!' })).toBe('#DIV/0!');
  });
});
