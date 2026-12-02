/**
 * Petits sons de l'interface, générés en direct (Web Audio) : pas de fichier, pas de droits.
 * Courts et bas, jamais plus de 300 ms. Activables ou non dans Réglages (par ordinateur).
 */

export type Son = 'pop' | 'ouvrir' | 'succes' | 'piece' | 'tick' | 'erreur' | 'ouverture' | 'fermer';

const CLE = 'capsule.sons';
let ctx: AudioContext | null = null;
let dernier = 0;

export function sonsActifs(): boolean {
  try {
    return localStorage.getItem(CLE) !== '0';
  } catch {
    return true;
  }
}
export function activerSons(oui: boolean) {
  try {
    localStorage.setItem(CLE, oui ? '1' : '0');
  } catch {
    /* sans stockage : réglage pour cette session seulement */
  }
  if (oui) jouer('tick');
}

function contexte(): AudioContext | null {
  if (typeof window === 'undefined' || !('AudioContext' in window)) return null;
  ctx ??= new AudioContext();
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

/** Une note : fréquence de départ, d'arrivée, durée, forme, niveau. */
function note(c: AudioContext, t: number, f1: number, f2: number, duree: number, type: OscillatorType, niveau: number) {
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f1, t);
  if (f2 !== f1) o.frequency.exponentialRampToValueAtTime(f2, t + duree);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(niveau, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
  o.connect(g).connect(c.destination);
  o.start(t);
  o.stop(t + duree + 0.02);
}

export function jouer(son: Son) {
  if (!sonsActifs()) return;
  // Pas de mitraille : deux sons à moins de 40 ms, on n'en garde qu'un.
  const maintenant = performance.now();
  if (maintenant - dernier < 40) return;
  dernier = maintenant;
  const c = contexte();
  if (!c) return;
  const t = c.currentTime + 0.005;
  switch (son) {
    case 'pop':
      note(c, t, 880, 620, 0.07, 'sine', 0.06);
      break;
    case 'ouvrir':
      note(c, t, 420, 640, 0.09, 'triangle', 0.035);
      break;
    case 'tick':
      note(c, t, 1900, 1500, 0.025, 'sine', 0.035);
      break;
    case 'succes':
      note(c, t, 660, 660, 0.14, 'sine', 0.05);
      note(c, t + 0.07, 990, 990, 0.2, 'sine', 0.045);
      break;
    case 'piece':
      note(c, t, 1320, 1320, 0.09, 'triangle', 0.04);
      note(c, t + 0.06, 1760, 1760, 0.22, 'triangle', 0.04);
      break;
    case 'erreur':
      note(c, t, 240, 190, 0.14, 'triangle', 0.05);
      break;
    case 'ouverture':
      note(c, t, 523, 523, 0.12, 'sine', 0.045);
      note(c, t + 0.07, 659, 659, 0.12, 'sine', 0.045);
      note(c, t + 0.14, 784, 784, 0.24, 'sine', 0.045);
      break;
    case 'fermer':
      note(c, t, 784, 784, 0.1, 'sine', 0.04);
      note(c, t + 0.07, 523, 523, 0.18, 'sine', 0.04);
      break;
  }
}
