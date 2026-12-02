import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import initSqlJs from 'sql.js';
import { beforeEach, describe, expect, it } from 'vitest';
import { setDb } from '../../db';
import { migrate } from '../../db/migrate';
import { SqlJsDb } from '../../db/sqljs';
import { insert, list, resetColumnsCache, setRepoUser, update } from '../repo';
import { alertesPrelevements, aRanger, courbe, cyclePaie, detecterRecurrences, fuites, paieADemander, parMois, resumer, soldeCompte, type DonneesBudget } from './calcul';
import { categoriser, cleMarchand, nettoyerLibelle, nomMarchand } from './categories';
import { ajouterRentree, ajouterTicket, chargerBudget, enregistrerPropositions, enregistrerRecurrence, importerReleve, pointerSolde, rangerOperation } from './index';
import { lireCsv, lireReleve, type LignePdf, type Morceau } from './releves';

const require = createRequire(import.meta.url);
const wasm = readFileSync(require.resolve('sql.js/dist/sql-wasm.wasm'));
const SQL = await initSqlJs({ wasmBinary: wasm.buffer.slice(wasm.byteOffset, wasm.byteOffset + wasm.byteLength) as ArrayBuffer });
const USER = '00000000-0000-4000-8000-0000000000b0';

beforeEach(async () => {
  const d = await SqlJsDb.create(SQL);
  setDb(d);
  resetColumnsCache();
  await migrate(d);
  setRepoUser(USER);
  await insert('users', { id: USER, prenom: 'Test', email: 'budget@test.fr', profils: ['job'], theme: 'nuit', langue: 'fr' });
});

/* ——— Relevés fictifs, à la mise en page des vraies banques ——— */

const m = (x: number, s: string, w = s.length * 4): Morceau => ({ x, w, s });
const l = (y: number, ...ms: Morceau[]): LignePdf => ({ y, m: ms });

function releveBnp(): LignePdf[][] {
  return [
    [
      l(820, m(210, 'RELEVE'), m(256, 'DE'), m(274, 'COMPTE')),
      l(809, m(268, 'du'), m(280, '22'), m(293, 'septembre'), m(338, '2026'), m(360, 'au'), m(373, '22'), m(385, 'octobre'), m(418, '2026')),
      l(700, m(65, 'IBAN:'), m(100, 'FR76 3000 4008 5000 0040 0123 448')),
      l(690, m(65, 'BNP PARIBAS')),
      l(512, m(29, 'Date'), m(68, 'Nature des opérations'), m(307, 'Valeur'), m(420, 'Débit', 24), m(516, 'Crédit', 28)),
      l(492, m(68, 'SOLDE'), m(102, 'DEBITEUR'), m(151, 'AU'), m(166, '22.09.2026'), m(418, '100,00', 30)),
      l(477, m(28, '23.09'), m(68, 'PRLV SEPA FREE MOBILE ECH/230926'), m(312, '23.09'), m(423, '22,21', 25)),
      l(467, m(68, 'EMETTEUR/FR07ZZZ591778')),
      l(441, m(28, '01.10'), m(68, 'VIR SEPA INSTANT RECU /DE RESTO DU LAC'), m(312, '01.10'), m(516, '1 529,16', 40)),
      l(431, m(68, '/REF NOTPROVIDED /MOTIF PAYE OCTOBRE')),
      l(405, m(28, '02.10'), m(68, 'FACTURE(S) CARTE 4974XXXXXXXX9350'), m(312, '02.10'), m(428, '7,00', 20)),
      l(395, m(68, 'DU 011026 TACOS FOOD ANNECY')),
      l(380, m(28, '05.10'), m(68, 'VIR SEPA INSTANT EMIS /MOTIF VIREMENT DE'), m(312, '05.10'), m(423, '50,00', 25)),
      l(370, m(68, 'MOI /BEN MOI BOURSO /REFDO 123')),
      l(300, m(68, 'TOTAL DES OPERATIONS'), m(418, '79,21', 25), m(516, '1 529,16', 40)),
      l(290, m(68, 'SOLDE CREDITEUR AU 22.10.2026'), m(516, '1 349,95', 40)),
      l(260, m(50, 'Montant de votre autorisation de débit en compte au 22.10.2026 : 300,00 euros au taux nominal')),
      l(41, m(11, '3477 (service gratuit + prix appel)')),
    ],
  ];
}

function releveBourso(): LignePdf[][] {
  return [
    [
      l(780, m(322, 'BOURSOBANK')),
      l(515, m(46, '02/11/2026'), m(295, 'du 01/10/2026 au 30/10/2026')),
      l(470, m(65, 'B.I.C. BOUSFRPPXXX I.B.A.N. FR76 4061 8805 0500 0406 9999 564')),
      l(427, m(95, 'Libellé'), m(381, 'Valeur'), m(442, 'Débit', 22), m(506, 'Crédit', 26)),
      l(405, m(327, 'SOLDE AU :'), m(375, '30/09/2026'), m(532, '1,22', 18)),
      l(371, m(46, '05/10/2026'), m(95, 'VIR INST MOI'), m(376, '05/10/2026'), m(526, '50,00', 24)),
      l(360, m(46, '06/10/2026'), m(95, 'CARTE 05/10/26 NYX*DALLMAYRDAFRR CB*5398'), m(375, '06/10/2026'), m(464, '0,50', 18)),
      l(348, m(46, '06/10/2026'), m(95, 'CARTE 05/10/26 CARREFOUR ANNECY CB*5398'), m(375, '06/10/2026'), m(460, '15,88', 24)),
      l(151, m(145, 'Nouveau solde en EUR :'), m(531, '34,84', 22)),
      l(143, m(464, '0,00', 18), m(530, '0,00', 18)),
    ],
  ];
}

describe('Lecture des relevés', () => {
  it('lit un relevé BNP : sens, lignes de suite, année, solde, découvert', () => {
    const r = lireReleve(releveBnp());
    expect(r.banque).toBe('bnp');
    expect(r.numero).toBe('1234');
    expect(r.debut).toBe('2026-09-22');
    expect(r.fin).toBe('2026-10-22');
    expect(r.soldeInitial).toBe(-10000);
    expect(r.soldeFinal).toBe(134995);
    expect(r.decouvert).toBe(30000);
    expect(r.operations.map((o) => [o.date, o.centimes])).toEqual([
      ['2026-09-23', -2221],
      ['2026-10-01', 152916],
      ['2026-10-02', -700],
      ['2026-10-05', -5000],
    ]);
    expect(r.operations[1].libelle).toContain('MOTIF PAYE OCTOBRE');
    expect(r.ecart).toBe(0);
  });

  it('lit un relevé Boursobank', () => {
    const r = lireReleve(releveBourso());
    expect(r.banque).toBe('bourso');
    expect(r.numero).toBe('9995');
    expect(r.soldeInitial).toBe(122);
    expect(r.soldeFinal).toBe(3484);
    expect(r.operations).toHaveLength(3);
    expect(r.operations[0]).toEqual({ date: '2026-10-05', libelle: 'VIR INST MOI', centimes: 5000 });
    expect(r.ecart).toBe(0);
  });

  it('lit un export CSV, avec montant signé ou colonnes débit et crédit', () => {
    const a = lireCsv('dateOp;dateVal;label;category;amount;accountbalance\n2026-10-06;2026-10-06;"CARTE 05/10/26 CARREFOUR";Courses;-15,88;34,84\n2026-10-05;2026-10-05;VIR INST MOI;Virement;50,00;50,72\n');
    expect(a.operations.map((o) => o.centimes)).toEqual([5000, -1588]);
    expect(a.soldeFinal).toBe(3484);
    const b = lireCsv('Date;Libellé;Débit;Crédit\n05/10/2026;Salaire;;1 529,16\n06/10/2026;Tacos;7,00;\n');
    expect(b.operations.map((o) => o.centimes)).toEqual([152916, -700]);
  });
});

describe('Rangement', () => {
  it('nettoie les libellés et regroupe les marchands', () => {
    expect(nettoyerLibelle('FACTURE(S) CARTE 4974XXXXXXXX9350 DU 011026 SPOTIFY FRANCE PARIS')).toBe('SPOTIFY FRANCE PARIS');
    expect(nettoyerLibelle('CARTE 05/10/26 CARREFOUR ANNECY CB*5398')).toBe('CARREFOUR ANNECY');
    expect(nettoyerLibelle('PRLV SEPA FREE MOBILE ECH/230926 ID EMETTEUR/FR07')).toBe('Prélèvement FREE MOBILE');
    expect(nettoyerLibelle('VIR SEPA INSTANT EMIS /MOTIF SCOLARITE FATOU /BEN AMI /REFDO 75')).toBe('Virement à AMI (SCOLARITE FATOU)');
    expect(cleMarchand('CARREFOUR CITY 2')).toBe(cleMarchand('CARREFOUR ANNECY'));
    expect(cleMarchand('SumUp *ODIN MCK7')).toBe('ODIN');
    expect(cleMarchand('NYX*DALLMAYRDAF')).toBe('DALLMAYR');
    expect(nomMarchand('DALLMAYR')).toBe('Distributeur café');
  });

  it('range par mots-clés, sans confondre une rentrée et une dépense', () => {
    expect(categoriser('CARTE 01/10/26 TACOS FOOD CB*5398', -700)).toBe('snacks');
    expect(categoriser('CARTE 01/10/26 taptap send CB*5398', -4000)).toBe('famille');
    expect(categoriser('VIR SEPA INSTANT RECU /DE RESTO /MOTIF PAYE MDP', 52916)).toBe('salaire');
    expect(categoriser('*COMMISSIONS COTISATION A UNE OFFRE', -458)).toBe('frais');
    expect(categoriser('P.SKOOL.COM 32,40USD+COMMISSION : 1,71', -3000)).toBe('autre');
    expect(categoriser('VIR INST AMIE DUPONT', 3000)).toBe('recu');
    expect(categoriser('CARTE 05/10/26 CHEZ NINA CB*5398', -800, { 'CHEZ NINA': 'snacks' })).toBe('snacks');
  });
});

describe('Budget dans la base', () => {
  it('importe sans doublon et repère les virements entre mes comptes', async () => {
    const a = await importerReleve(lireReleve(releveBnp()));
    expect(a.nouvelles).toBe(4);
    expect(a.compte.decouvert).toBe(30000);
    expect((await importerReleve(lireReleve(releveBnp()))).doublons).toBe(4);
    await importerReleve(lireReleve(releveBourso()));
    const ops = await list('budget_operations');
    expect(ops).toHaveLength(7);
    expect(ops.filter((o) => o.interne).map((o) => o.centimes).sort()).toEqual([-5000, 5000]);
    const d = await chargerBudget();
    expect(d.comptes).toHaveLength(2);
    expect(soldeCompte(a.compte.id, d, '2026-10-22')).toBe(134995);
    expect(soldeCompte(a.compte.id, d, '2026-10-01')).toBe(-10000 - 2221 + 152916);
  });

  it('réimporte un CSV sans numéro de compte dans le même compte', async () => {
    const csv = 'Date;Libellé;Montant\n01/10/2026;Salaire;1000,00\n02/10/2026;Tacos;-7,00\n03/10/2026;Carrefour;-15,00\n';
    const a = await importerReleve(lireCsv(csv));
    const b = await importerReleve(lireCsv(`${csv}04/10/2026;Free;-21,99\n`));
    expect(b.compte.id).toBe(a.compte.id);
    expect(b.nouvelles).toBe(1);
    expect(await list('budget_comptes')).toHaveLength(1);
  });

  it('une paie notée à la main ouvre le mois, puis le relevé la remplace', async () => {
    const { compte } = await importerReleve(lireReleve(releveBnp()));
    await enregistrerRecurrence({ nom: 'Paie', centimes: 152916, jour: 1, categorie: 'salaire', compte_id: compte.id, marchand: null, paie: 1 });
    // Le 3 novembre : on est en novembre (le mois commence le 1er), et Capsule demande la paie.
    let d = await chargerBudget();
    expect(cyclePaie(d, '2026-11-03')).toMatchObject({ derniere: '2026-11-01', prochaine: '2026-12-01' });
    expect(paieADemander(d, '2026-11-03')?.date).toBe('2026-11-01');
    // Le 3 novembre : « Rentrée », case « C'est ma paie » (datée à la main ici).
    const t = await ajouterRentree(150000, 'salaire', compte.id);
    await update('budget_operations', t.id, { date: '2026-11-03' });
    d = await chargerBudget();
    expect(cyclePaie(d, '2026-11-03')).toMatchObject({ derniere: '2026-11-01', prochaine: '2026-12-01' });
    expect(paieADemander(d, '2026-11-03')).toBeNull();
    // Le 31 octobre, on est encore dans le mois d'octobre.
    expect(cyclePaie(d, '2026-10-31')).toMatchObject({ derniere: '2026-10-01', prochaine: '2026-11-01' });
    // Le relevé de novembre arrive avec la vraie paie : la rentrée notée à la main disparaît.
    const novembre = releveBnp().map((p) => p.map((l) => ({ ...l, m: l.m.map((x) => ({ ...x, s: x.s.replace('01.10', '01.11').replace('octobre', 'novembre').replace('septembre', 'octobre') })) })));
    await importerReleve(lireReleve(novembre));
    expect((await list('budget_operations')).some((o) => o.id === t.id)).toBe(false);
  });

  it('pointe le solde : l’écart devient une dépense non détaillée', async () => {
    const { compte } = await importerReleve(lireReleve(releveBourso()));
    const ecart = await pointerSolde(compte.id, 1000);
    expect(ecart).toBe(1000 - 3484);
    const d = await chargerBudget();
    expect(d.operations.find((o) => o.source === 'ecart')?.centimes).toBe(-2484);
    const t = await ajouterTicket(450, 'snacks', compte.id);
    expect(t.centimes).toBe(-450);
  });

  it('apprend une catégorie pour un marchand', async () => {
    await importerReleve(lireReleve(releveBourso()));
    const op = (await list('budget_operations')).find((o) => o.marchand === 'CARREFOUR')!;
    await rangerOperation(op, 'snacks', true);
    expect((await list('budget_operations')).find((o) => o.id === op.id)?.categorie).toBe('snacks');
  });
});

/* ——— Calculs sur un mois fictif ——— */

function mois(): DonneesBudget {
  const commun = { user_id: USER, created_at: '2026-01-01T00:00:00Z', updated_at: '2026-01-01T00:00:00Z', deleted_at: null };
  const compte = { ...commun, id: 'c1', nom: 'BNP', banque: 'bnp' as const, numero: '1234', decouvert: 30000, quotidien: 1, ordre: 0 };
  let n = 0;
  const op = (date: string, centimes: number, marchand: string, categorie: string) => ({
    ...commun,
    id: `o${++n}`,
    compte_id: 'c1',
    date,
    centimes,
    libelle: marchand,
    marchand,
    categorie,
    categorie_fixee: 0,
    source: 'releve' as const,
    externe_id: null,
    interne: 0,
  });
  const operations = [
    op('2026-10-01', 61000, 'EMPLOYEUR', 'salaire'),
    op('2026-10-07', -25000, 'RESIDENCE', 'logement'),
    op('2026-10-21', -2199, 'FREE', 'abonnements'),
    op('2026-11-01', 61000, 'EMPLOYEUR', 'salaire'),
    op('2026-11-07', -25000, 'RESIDENCE', 'logement'),
    ...Array.from({ length: 10 }, (_, i) => op(`2026-11-${String(i + 2).padStart(2, '0')}`, -50, 'DALLMAYR', 'snacks')),
    op('2026-11-12', -1000, 'TACOS', 'snacks'),
    op('2026-11-14', -6000, 'TAPTAP', 'famille'),
  ];
  const rec = (id: string, nom: string, centimes: number, jour: number, categorie: string, marchand: string | null, paie = 0) => ({
    ...commun,
    id,
    nom,
    centimes,
    jour,
    categorie,
    compte_id: 'c1',
    marchand,
    paie,
    actif: 1,
  });
  return {
    comptes: [compte],
    operations,
    soldes: [{ ...commun, id: 's1', compte_id: 'c1', date: '2026-09-30', centimes: -30000, source: 'releve' as const }],
    recurrences: [
      rec('r1', 'Paie', 61000, 1, 'salaire', 'EMPLOYEUR', 1),
      rec('r2', 'Loyer', -25000, 7, 'logement', 'RESIDENCE'),
      rec('r3', 'Free', -2199, 21, 'abonnements', 'FREE'),
      rec('r4', 'Envois à la famille', -10000, 1, 'famille', null),
    ],
  };
}

describe('Le chiffre du jour', () => {
  it('calcule ce qu’on peut dépenser par jour jusqu’à la paie', () => {
    const d = mois();
    const r = resumer(d, { effort: 3000, vise: null }, '2026-11-15');
    expect(r.prochaine).toBe('2026-12-01');
    expect(r.derniere).toBe('2026-11-01');
    expect(r.jours).toBe(16);
    // Fin du mois dernier (31 oct) : -300 + 610 - 250 - 21,99 = 38,01 € ; visé : 68,01 €.
    expect(r.finPrecedente).toBe(3801);
    expect(r.vise).toBe(6801);
    // À venir : Free (21,99) et le reste de l'enveloppe famille (100 - 60 = 40).
    expect(r.aVenir.map((x) => [x.recurrence.nom, x.centimes])).toEqual([
      ['Free', -2199],
      ['Envois à la famille', -4000],
    ]);
    const solde = 3801 + 61000 - 25000 - 500 - 1000 - 6000;
    expect(r.soldeTotal).toBe(solde);
    expect(r.parJour).toBe(Math.floor((solde - 2199 - 4000 - 6801) / 16 / 10) * 10);
    expect(r.etat).toBe('ok');
    expect(courbe(d, r).at(-1)?.jour).toBe('2026-11-30');
  });

  it('prévient quand un prélèvement ferait dépasser le découvert', () => {
    const d = mois();
    d.soldes.push({ ...d.soldes[0], id: 's2', date: '2026-11-18', centimes: -29000, source: 'pointage' });
    const a = alertesPrelevements(d, '2026-11-18');
    expect(a).toHaveLength(1);
    expect(a[0].recurrence.nom).toBe('Free');
    expect(a[0].manque).toBe(29000 + 2199 - 30000);
  });

  it('repère les charges, la paie, les fuites et les mois', () => {
    const d = mois();
    const props = detecterRecurrences({ ...d, recurrences: [] }, nomMarchand);
    expect(props.find((p) => p.paie)?.centimes).toBe(61000);
    expect(props.map((p) => p.nom)).toEqual(expect.arrayContaining(['Paie', 'Residence', 'Envois à la famille']));
    expect(fuites(d, '2026-11-20').map((f) => [f.marchand, f.nb])).toEqual([['DALLMAYR', 10]]);
    expect(parMois(d).map((x) => x.mois)).toEqual(['2026-10', '2026-11']);
    expect(aRanger(d)).toEqual([]);
  });

  it('enregistre les propositions sans doublon', async () => {
    const d = mois();
    const props = detecterRecurrences({ ...d, recurrences: [] }, nomMarchand).map((p) => ({ ...p, compte_id: null }));
    await enregistrerPropositions(props);
    await enregistrerPropositions(props);
    expect((await list('budget_recurrences')).length).toBe(props.length);
  });
});
