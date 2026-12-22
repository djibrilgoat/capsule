import { daysBetween, fmtJourCourt, fmtJourLong } from '../../lib/dates';
import { norm } from '../../lib/format';
import type { Ref, Tache } from '../models';
import { etapeLabel } from '../projets';
import { discuter, etatOllama, prechauffer, type MessageModele } from './ollama';
import { repondre } from './regles';
import { construireResume, type DonneesNoyau, type Resume } from './resume';
import { reglagesControle } from './index';

/**
 * La conversation avec Contrôle.
 * Avec un modèle local : une vraie discussion, nourrie de ce que Capsule sait (projets, tâches, agenda, objectifs).
 * Sans modèle : des réponses simples, qui comprennent au moins les échanges du quotidien.
 */

export interface MessageControle {
  role: 'moi' | 'controle';
  texte: string;
  refs?: Ref[];
  /** « ollama:modèle » ou « regles ». */
  moteur?: string;
}

export interface ContexteConversation {
  prenom: string;
  noyau: DonneesNoyau;
  taches: Tache[];
  /** Ce que la personne regarde en ce moment. */
  ecran: { nom: string; projetId?: string | null };
}

/* ——— Ce que Contrôle sait ——— */

const tacheTexte = (t: Tache, now: Date) => {
  const bits = [t.titre];
  if (t.statut === 'en_cours') bits.push('en cours');
  if (t.echeance) {
    const j = daysBetween(now, t.echeance);
    bits.push(j < 0 ? `en retard de ${-j} j` : j === 0 ? "pour aujourd'hui" : j === 1 ? 'pour demain' : `pour le ${fmtJourCourt(t.echeance)}`);
  }
  if (t.priorite === 3) bits.push('priorité haute');
  return bits.join(', ');
};

/** Un portrait court et fidèle des données, écrit pour le modèle. */
export function contexteTexte(c: ContexteConversation, r: Resume): string {
  const { noyau: d, now } = { noyau: c.noyau, now: r.now };
  const L: string[] = [];
  const projetCourant = c.ecran.projetId ? d.projets.find((p) => p.id === c.ecran.projetId) : undefined;
  L.push(`Écran ouvert : ${c.ecran.nom}${projetCourant ? `, projet « ${projetCourant.nom} »` : ''}.`);

  const actifs = d.projets.filter((p) => p.statut === 'actif');
  const ouvertes = c.taches.filter((t) => !t.fait && !t.deleted_at);
  if (actifs.length) {
    L.push('', 'Projets en cours :');
    for (const p of actifs.slice(0, 12)) {
      const ts = ouvertes.filter((t) => t.projet_id === p.id);
      const pause = p.pause ? `, en pause jusqu'au ${fmtJourCourt(p.pause)}` : '';
      const fiche = [p.probleme && `problème : ${p.probleme}`, p.pour_qui && `pour : ${p.pour_qui}`, p.resultat_vise && `résultat visé : ${p.resultat_vise}`].filter(Boolean).join(' ; ');
      L.push(`- « ${p.nom} » : étape ${etapeLabel(p)}${p.echeance ? `, échéance ${fmtJourCourt(p.echeance)}` : ''}${pause}, ${ts.length} tâche${ts.length > 1 ? 's' : ''} ouverte${ts.length > 1 ? 's' : ''}.${fiche ? ` ${fiche}.` : ''}`);
    }
  } else {
    L.push('', 'Aucun projet en cours pour l’instant.');
  }

  // Tâches : celles du projet ouvert d'abord, puis les plus urgentes.
  const rang = (t: Tache) => (t.projet_id === c.ecran.projetId ? 0 : 1) * 1e6 + (t.statut === 'en_cours' ? 0 : 1e5) + (t.echeance ? daysBetween(now, t.echeance) * 10 : 5e4) - t.priorite;
  const choisies = [...ouvertes].sort((a, b) => rang(a) - rang(b)).slice(0, 20);
  if (choisies.length) {
    L.push('', 'Tâches à faire :');
    for (const t of choisies) {
      const p = d.projets.find((x) => x.id === t.projet_id);
      L.push(`- ${tacheTexte(t, now)}${p ? ` (projet « ${p.nom} »)` : ''}`);
    }
    if (ouvertes.length > choisies.length) L.push(`(et ${ouvertes.length - choisies.length} autres)`);
  }
  const faites = c.taches.filter((t) => t.fait && t.fait_le && daysBetween(t.fait_le, now) <= 7);
  if (faites.length) L.push('', `Fait ces 7 derniers jours : ${faites.slice(0, 10).map((t) => t.titre).join(' ; ')}.`);

  if (r.semaine.length) {
    L.push('', 'Agenda des 7 prochains jours :');
    for (const e of r.semaine.slice(0, 12)) L.push(`- ${e.texte}`);
  } else {
    L.push('', 'Rien à l’agenda ces 7 prochains jours.');
  }
  if (r.objectifs.length) {
    L.push('', 'Objectifs :');
    for (const o of r.objectifs) L.push(`- ${o.texte}`);
  }
  if (r.alertes.length) {
    L.push('', 'Points d’attention :');
    for (const a of r.alertes.slice(0, 6)) L.push(`- ${a.alerte.titre} ${a.alerte.detail}`);
  }
  return L.join('\n');
}

export function consigne(c: ContexteConversation, r: Resume): string {
  return [
    `Tu es Contrôle, l’assistant intégré à Capsule, l’app où ${c.prenom} gère ses projets, ses tâches et son agenda.`,
    `Tu parles à ${c.prenom}. Tu écris en français, tu tutoies, phrases courtes, ton calme et chaleureux.`,
    'Pas d’emoji, pas de point d’exclamation, pas de titres.',
    'Tu réponds naturellement à tout : une salutation par une salutation, une question générale par une vraie réponse, une demande de conseil par un conseil concret.',
    `Quand on parle du travail de ${c.prenom}, appuie-toi sur les données ci-dessous et cite les noms exacts des projets et des tâches.`,
    'N’invente jamais une donnée. Si une information manque, dis-le simplement.',
    'Tu ne peux rien créer ni modifier dans Capsule : tu conseilles, et tu dis où cliquer si besoin.',
    'Réponds en 1 à 5 phrases, ou en une courte liste avec des tirets quand c’est plus clair.',
    '',
    // Pas l'heure exacte : le début de la consigne reste identique d'un message à l'autre, et Ollama le garde en mémoire.
    `Nous sommes ${fmtJourLong(r.now)}, ${momentDuJour(r.now)}.`,
    '',
    'Ce que Capsule sait :',
    contexteTexte(c, r),
  ].join('\n');
}

const momentDuJour = (d: Date) => {
  const h = d.getHours();
  return h < 6 ? 'en pleine nuit' : h < 12 ? 'le matin' : h < 14 ? 'vers midi' : h < 18 ? 'l’après-midi' : 'le soir';
};

/** Ton de Capsule : pas d'emoji, pas de point d'exclamation. */
export function nettoyer(t: string): string {
  return t
    .replace(/\p{Extended_Pictographic}\uFE0F?/gu, '')
    .replace(/\s*!+/g, '.')
    .replace(/\.{2}(?!\.)/g, '.')
    .replace(/^#+\s*/gm, '')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/[ \t]+\n/g, '\n')
    .trim();
}

/* ——— Sans modèle : les échanges du quotidien, puis les règles ——— */

const SALUT = /^(salut|bonjour|bonsoir|coucou|hello|hey|yo|wesh|slt|bjr|cc|re|hi)\b/;
const MERCI = /^(merci|thanks|top|super|parfait|nickel|cool|ok merci)\b/;
const CAVA = /\b(ca va|comment vas|comment tu vas|la forme|quoi de neuf)\b/;
const QUI = /\b(qui es[- ]tu|t es qui|tu es qui|tu sers a quoi|tu fais quoi|que sais[- ]tu faire|tu peux faire quoi|aide|help)\b/;
const BYE = /^(au revoir|bye|a plus|a\+|bonne nuit|bonne soiree|a demain|ciao)\b/;
const PROJETS = /\b(mes projets|quels projets|projets en cours|ou j en suis|ou en est|avancement)\b/;
const TACHES = /\b(mes taches|quoi faire|que faire|je fais quoi|par quoi commencer|prochaine tache|a faire)\b/;

function etatDuJour(c: ContexteConversation, r: Resume): string {
  const ouvertes = c.taches.filter((t) => !t.fait && !t.deleted_at);
  const enCours = ouvertes.filter((t) => t.statut === 'en_cours').length;
  const bits: string[] = [];
  bits.push(r.aujourdhui.length ? `${r.aujourdhui.length} rendez-vous aujourd’hui` : 'rien à l’agenda aujourd’hui');
  if (enCours) bits.push(`${enCours} tâche${enCours > 1 ? 's' : ''} en cours`);
  const graves = r.alertes.filter((a) => a.alerte.gravite >= 3).length;
  if (graves) bits.push(`${graves} point${graves > 1 ? 's' : ''} à surveiller`);
  return `${bits.join(', ')}.`.replace(/^./, (x) => x.toUpperCase());
}

export function repondreSansModele(texte: string, c: ContexteConversation, r: Resume): { texte: string; refs: Ref[] } {
  const t = norm(texte).replace(/[?.!,;:'’-]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (SALUT.test(t) && t.split(' ').length <= 4) return { texte: `Salut ${c.prenom}. ${etatDuJour(c, r)} Qu’est-ce que je peux faire pour toi ?`, refs: [] };
  if (CAVA.test(t)) return { texte: `Ça va, merci. Et de ton côté ? ${etatDuJour(c, r)}`, refs: [] };
  if (MERCI.test(t)) return { texte: 'Avec plaisir.', refs: [] };
  if (BYE.test(t)) return { texte: `À plus tard, ${c.prenom}.`, refs: [] };
  if (QUI.test(t))
    return {
      texte: 'Je suis Contrôle, ton assistant dans Capsule. Je connais tes projets, tes tâches, ton agenda et tes objectifs. Demande-moi où tu en es, quoi faire ensuite, ou ce qui est en retard.',
      refs: [],
    };
  if (PROJETS.test(t)) {
    const actifs = c.noyau.projets.filter((p) => p.statut === 'actif');
    if (!actifs.length) return { texte: 'Tu n’as pas encore de projet en cours. Crée-le depuis Projets.', refs: [] };
    return {
      texte: [`Tu as ${actifs.length} projet${actifs.length > 1 ? 's' : ''} en cours :`, ...actifs.slice(0, 6).map((p) => `- ${p.nom} : étape ${etapeLabel(p)}${p.pause ? ', en pause' : ''}`)].join('\n'),
      refs: actifs.slice(0, 6).map((p) => ({ type: 'projet', id: p.id, label: p.nom, source: 'projets' })),
    };
  }
  if (TACHES.test(t)) {
    const ouvertes = c.taches.filter((x) => !x.fait && !x.deleted_at);
    if (!ouvertes.length) return { texte: 'Aucune tâche ouverte. Ajoute la prochaine action d’un projet pour savoir par où commencer.', refs: [] };
    const tri = [...ouvertes].sort((a, b) => (a.statut === 'en_cours' ? -1 : 0) - (b.statut === 'en_cours' ? -1 : 0) || (a.echeance ?? '9').localeCompare(b.echeance ?? '9') || b.priorite - a.priorite);
    return { texte: ['Par ici :', ...tri.slice(0, 3).map((x) => `- ${tacheTexte(x, r.now)}`)].join('\n'), refs: [] };
  }
  const rep = repondre(texte, r);
  if (rep.points.length || !/^Je réponds sur/.test(rep.intro)) {
    return { texte: [rep.intro, ...rep.points.map((p) => `- ${p.texte}`)].join('\n'), refs: rep.points.flatMap((p) => p.refs) };
  }
  return {
    texte:
      'Pour l’instant, je tourne en mode simple : je comprends les questions sur tes projets, tes tâches, ton agenda, tes retards et tes objectifs. Pour discuter de tout, prépare l’IA locale dans Réglages, Contrôle.',
    refs: [],
  };
}

/** À l'ouverture du panneau : le modèle se prépare en arrière-plan. */
export async function preparerControle(c: ContexteConversation, now = new Date()): Promise<void> {
  const reg = await reglagesControle();
  if (reg.moteur !== 'auto') return;
  const etat = await etatOllama(reg.modele);
  if (etat.utilise) await prechauffer(etat.utilise, consigne(c, construireResume(c.noyau, now)));
}

/* ——— La réponse ——— */

/**
 * Répond au dernier message de la conversation.
 * onMorceau reçoit le texte au fur et à mesure (modèle local) ; la réponse finale est renvoyée.
 */
export async function repondreControle(
  historique: MessageControle[],
  c: ContexteConversation,
  onMorceau: (texte: string) => void,
  signal?: AbortSignal,
  now = new Date(),
): Promise<MessageControle> {
  const r = construireResume(c.noyau, now);
  const dernier = historique[historique.length - 1]?.texte ?? '';
  const reg = await reglagesControle();
  if (reg.moteur === 'auto') {
    const etat = await etatOllama(reg.modele);
    if (etat.utilise) {
      try {
        const messages: MessageModele[] = [
          { role: 'system', content: consigne(c, r) },
          ...historique.slice(-12).map((m): MessageModele => ({ role: m.role === 'moi' ? 'user' : 'assistant', content: m.texte })),
        ];
        const brut = await discuter(etat.utilise, messages, (t) => onMorceau(nettoyer(t)), { signal });
        const texte = nettoyer(brut);
        if (texte) return { role: 'controle', texte, moteur: `ollama:${etat.utilise}` };
      } catch (e) {
        if (signal?.aborted) throw e;
        // Modèle trop lent ou indisponible : le mode simple prend le relais.
      }
    }
  }
  const rep = repondreSansModele(dernier, c, r);
  return { role: 'controle', texte: rep.texte, refs: rep.refs, moteur: 'regles' };
}
