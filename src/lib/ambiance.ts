/**
 * Ambiance : une musique douce générée en direct (Web Audio), sans fichier ni droits.
 * Nappes lentes sur quatre accords, filtre doux, réverbération, quelques notes
 * de clochette au hasard. Elle démarre seulement après un clic (règle des navigateurs).
 */

const ACCORDS = [
  [48, 55, 59, 64], // Do maj7
  [45, 52, 55, 60], // La m7
  [41, 48, 52, 57], // Fa maj7
  [43, 50, 55, 59], // Sol
];
const CLOCHETTES = [72, 74, 76, 79, 81, 84];
const DUREE_ACCORD = 9; // secondes

const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let bus: AudioNode | null = null;
let boucle: ReturnType<typeof setInterval> | null = null;
let index = 0;
let volume = 0.35;

function impulsion(c: AudioContext, secondes: number): AudioBuffer {
  const n = Math.floor(c.sampleRate * secondes);
  const buf = c.createBuffer(2, n, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2.5;
  }
  return buf;
}

function note(c: AudioContext, sortie: AudioNode, midi: number, debut: number, duree: number, niveau: number, type: OscillatorType) {
  const g = c.createGain();
  g.gain.setValueAtTime(0, debut);
  g.gain.linearRampToValueAtTime(niveau, debut + Math.min(3, duree / 3));
  g.gain.setValueAtTime(niveau, debut + duree - 3.5);
  g.gain.linearRampToValueAtTime(0, debut + duree);
  g.connect(sortie);
  for (const detune of [-4, 4]) {
    const o = c.createOscillator();
    o.type = type;
    o.frequency.value = hz(midi);
    o.detune.value = detune;
    o.connect(g);
    o.start(debut);
    o.stop(debut + duree + 0.1);
  }
}

function jouerAccord() {
  if (!ctx || !bus) return;
  const t = ctx.currentTime + 0.05;
  const accord = ACCORDS[index % ACCORDS.length];
  index++;
  for (const m of accord) note(ctx, bus, m, t, DUREE_ACCORD + 3, 0.05, 'sine');
  note(ctx, bus, accord[0] - 12, t, DUREE_ACCORD + 3, 0.06, 'triangle');
  // Une ou deux clochettes discrètes au milieu de l'accord.
  const nb = Math.random() < 0.5 ? 1 : 2;
  for (let i = 0; i < nb; i++) {
    const m = CLOCHETTES[Math.floor(Math.random() * CLOCHETTES.length)];
    note(ctx, bus, m, t + 1.5 + Math.random() * (DUREE_ACCORD - 4), 4.5, 0.025, 'sine');
  }
}

export const ambianceActive = () => ctx !== null;

export async function demarrerAmbiance(vol = volume): Promise<void> {
  if (ctx) return;
  volume = vol;
  const c = new AudioContext();
  ctx = c;
  await c.resume();
  master = c.createGain();
  master.gain.setValueAtTime(0, c.currentTime);
  master.gain.linearRampToValueAtTime(volume, c.currentTime + 3);
  master.connect(c.destination);

  const filtre = c.createBiquadFilter();
  filtre.type = 'lowpass';
  filtre.frequency.value = 1400;
  filtre.Q.value = 0.4;
  const reverb = c.createConvolver();
  reverb.buffer = impulsion(c, 4.5);
  const sec = c.createGain();
  sec.gain.value = 0.55;
  const mouille = c.createGain();
  mouille.gain.value = 0.6;
  filtre.connect(sec).connect(master);
  filtre.connect(reverb).connect(mouille).connect(master);
  bus = filtre;

  jouerAccord();
  boucle = setInterval(jouerAccord, DUREE_ACCORD * 1000);
}

export function arreterAmbiance(): void {
  if (!ctx || !master) return;
  const c = ctx;
  if (boucle) clearInterval(boucle);
  boucle = null;
  master.gain.cancelScheduledValues(c.currentTime);
  master.gain.setValueAtTime(master.gain.value, c.currentTime);
  master.gain.linearRampToValueAtTime(0, c.currentTime + 1.5);
  ctx = null;
  master = null;
  bus = null;
  setTimeout(() => void c.close(), 1700);
}

export function volumeAmbiance(v: number): void {
  volume = v;
  if (ctx && master) master.gain.setTargetAtTime(v, ctx.currentTime, 0.2);
}
