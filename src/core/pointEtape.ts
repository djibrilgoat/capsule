/**
 * Point d'étape : une page prête pour le tuteur ou le jury, générée depuis le projet.
 * L'étudiant la retouche, puis l'exporte en PDF (impression) ou en page HTML.
 */
import type { EntreeJournal, Personne, Projet, Tache } from './models';
import { update } from './repo';
import { daysBetween, dayKey } from '../lib/dates';
import { nowIso } from '../lib/uuid';

export interface SectionPoint {
  cle: string;
  titre: string;
  texte: string;
}

const puce = (l: string[]) => l.map((x) => `- ${x}`).join('\n');

export function genererPoint(
  p: Projet,
  d: { journal: EntreeJournal[]; taches: Tache[]; personnes: Personne[] },
  now = new Date(),
): SectionPoint[] {
  const depuis = p.dernier_point ?? null;
  const nom = (id: string | null) => (id ? d.personnes.find((x) => x.id === id)?.nom : null);
  const fiche = [
    p.probleme && `Problème : ${p.probleme}`,
    p.pour_qui && `Pour qui : ${p.pour_qui}`,
    p.resultat_vise && `Résultat visé : ${p.resultat_vise}`,
    p.prochaine_etape && `Prochaine étape : ${p.prochaine_etape}`,
  ].filter((x): x is string => !!x);

  const entrees = d.journal
    .filter((j) => j.projet_id === p.id && (!depuis || j.date > depuis))
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((j) => `${j.type === 'appris' ? 'Appris' : 'Décidé'} : ${j.texte}${j.raison ? ` (${j.raison})` : ''}`);

  const ouvertes = d.taches.filter((t) => t.projet_id === p.id && !t.fait);
  const bloque = ouvertes
    .filter((t) => t.statut === 'bloquee' || (t.echeance && t.echeance < dayKey(now)))
    .map((t) => `${t.titre}${t.statut === 'bloquee' ? ' (bloqué)' : ' (en retard)'}`);
  const suite = ouvertes
    .filter((t) => t.statut !== 'bloquee')
    .sort((a, b) => b.priorite - a.priorite || (a.echeance ?? '9').localeCompare(b.echeance ?? '9'))
    .slice(0, 5)
    .map((t) => {
      const qui = nom(t.responsable_id);
      const quand = t.echeance ? ` · avant le ${new Date(`${t.echeance}T12:00:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}` : '';
      return `${t.titre}${qui ? ` · ${qui}` : ''}${quand}`;
    });
  const faites = d.taches.filter((t) => t.projet_id === p.id && t.fait && t.fait_le && (!depuis || t.fait_le > depuis)).map((t) => t.titre);

  const etape = p.etapes[p.etape_courante] ?? '—';
  return [
    { cle: 'projet', titre: 'Le projet', texte: fiche.length ? fiche.join('\n') : 'À compléter : le problème, pour qui, le résultat visé.' },
    { cle: 'etape', titre: 'Où on en est', texte: `Étape ${p.etape_courante + 1} sur ${p.etapes.length} : ${etape}.${faites.length ? `\n\nFait${depuis ? ' depuis le dernier point' : ''} :\n${puce(faites.slice(0, 8))}` : ''}` },
    { cle: 'journal', titre: depuis ? 'Décidé et appris depuis le dernier point' : 'Décidé et appris', texte: entrees.length ? puce(entrees) : 'Rien de noté pour l’instant.' },
    { cle: 'bloque', titre: 'Ce qui bloque', texte: bloque.length ? puce(bloque) : 'Rien ne bloque.' },
    { cle: 'suite', titre: 'La suite', texte: suite.length ? puce(suite) : p.prochaine_etape ?? 'À définir ensemble.' },
  ];
}

export function joursDepuisPoint(p: Projet, now = new Date()): number | null {
  return p.dernier_point ? daysBetween(p.dernier_point, now) : null;
}

const echapper = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Le texte d'une section en HTML : les lignes « - » deviennent une liste. */
function blocHtml(texte: string): string {
  const out: string[] = [];
  let liste: string[] = [];
  const vider = () => {
    if (liste.length) out.push(`<ul>${liste.map((l) => `<li>${echapper(l)}</li>`).join('')}</ul>`);
    liste = [];
  };
  for (const ligne of texte.split('\n')) {
    const l = ligne.trim();
    if (l.startsWith('- ')) liste.push(l.slice(2));
    else {
      vider();
      if (l) out.push(`<p>${echapper(l)}</p>`);
    }
  }
  vider();
  return out.join('');
}

export function pointEnHtml(p: Projet, sections: SectionPoint[], now = new Date()): string {
  const date = now.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
  return `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>Point d’étape · ${echapper(p.nom)}</title>
<style>
@page{margin:22mm 20mm}
body{font-family:Inter,-apple-system,'Segoe UI',sans-serif;color:#111;max-width:680px;margin:40px auto;padding:0 24px;line-height:1.55;font-size:14px}
h1{font-size:28px;letter-spacing:-.02em;margin:0 0 4px}
.date{color:#666;margin:0 0 32px}
h2{font-size:15px;margin:28px 0 8px}
p{margin:0 0 8px}ul{margin:0 0 8px;padding-left:20px}li{margin:2px 0}
footer{margin-top:40px;color:#999;font-size:11px}
</style></head><body>
<h1>${echapper(p.nom)}</h1><p class="date">Point d’étape du ${date}</p>
${sections.map((s) => `<h2>${echapper(s.titre)}</h2>${blocHtml(s.texte)}`).join('\n')}
<footer>Préparé avec Capsule</footer>
</body></html>`;
}

/** PDF : la page s'imprime dans un cadre caché ; « Enregistrer en PDF » dans la fenêtre d'impression. */
export function imprimer(html: string): void {
  const f = document.createElement('iframe');
  f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
  document.body.appendChild(f);
  const doc = f.contentDocument!;
  doc.open();
  doc.write(html);
  doc.close();
  setTimeout(() => {
    f.contentWindow?.focus();
    f.contentWindow?.print();
    setTimeout(() => f.remove(), 60_000);
  }, 250);
}

export function telechargerHtml(p: Projet, html: string, now = new Date()): void {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
  a.download = `point-etape-${p.nom.toLowerCase().replace(/[^a-z0-9]+/gi, '-')}-${dayKey(now)}.html`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

export const noterPoint = (p: Projet) => update('projets', p.id, { dernier_point: nowIso() });
