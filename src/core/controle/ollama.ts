import { httpFetch, isTauri } from '../../platform';

/**
 * Moteur local : Ollama, sur cet ordinateur. Aucune donnée ne sort de la machine : tout passe par localhost.
 */
export const OLLAMA = 'http://127.0.0.1:11434';

/** Les modèles conseillés, du plus malin au plus léger. Capsule prend le meilleur déjà installé. */
export const MODELES = [
  { id: 'qwen2.5:7b', nom: 'Plus malin', poids: '4,7 Go', memoire: '16 Go de mémoire conseillés' },
  { id: 'gemma3:4b', nom: 'Équilibré', poids: '3,3 Go', memoire: '8 Go de mémoire suffisent' },
] as const;
export const MODELE_DEFAUT = 'gemma3:4b';
/** Autres modèles reconnus, si la personne les a déjà. */
const AUSSI = ['llama3.1:8b', 'mistral:7b', 'gemma3:12b', 'qwen2.5:14b', 'qwen2.5:3b', 'llama3.2:3b', 'deepseek-r1:8b'];

export interface EtatMoteur {
  disponible: boolean;
  modeles: string[];
  /** Le modèle demandé dans les réglages. */
  modele: string;
  /** Le modèle réellement utilisé : celui demandé s'il est là, sinon le meilleur installé. */
  utilise: string | null;
  pret: boolean;
}

const memeModele = (installe: string, voulu: string) =>
  installe === voulu || installe === `${voulu}:latest` || (!voulu.includes(':') && installe.startsWith(`${voulu}:`));

/** Choisit le modèle à utiliser parmi ceux installés. */
export function choisirModele(voulu: string, installes: string[]): string | null {
  const trouve = (v: string) => installes.find((m) => memeModele(m, v));
  const direct = trouve(voulu);
  if (direct) return direct;
  for (const m of [...MODELES.map((x) => x.id), ...AUSSI]) {
    const t = trouve(m);
    if (t) return t;
  }
  return installes.find((m) => !/embed|vision|llava|bge|minilm/i.test(m)) ?? null;
}

/**
 * Ollama refuse les demandes venues d'une origine qu'il ne connaît pas, dont celle de l'app sous Windows
 * (http://tauri.localhost). Sur l'app de bureau, on se présente donc comme localhost.
 */
function ollamaFetch(chemin: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  if (isTauri) headers.set('Origin', 'http://127.0.0.1');
  return httpFetch(`${OLLAMA}${chemin}`, { ...init, headers });
}

export async function etatOllama(modele = MODELE_DEFAUT): Promise<EtatMoteur> {
  const vide: EtatMoteur = { disponible: false, modeles: [], modele, utilise: null, pret: false };
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 1500);
    const res = await ollamaFetch('/api/tags', { signal: ctrl.signal });
    clearTimeout(t);
    if (!res.ok) return vide;
    const data = (await res.json()) as { models?: { name: string }[] };
    const modeles = (data.models ?? []).map((m) => m.name);
    const utilise = choisirModele(modele, modeles);
    return { disponible: true, modeles, modele, utilise, pret: !!utilise };
  } catch {
    return vide;
  }
}

/** Lit une réponse en flux (une ligne JSON par morceau). */
async function lireFlux(res: Response, ligne: (j: Record<string, unknown>) => void, inactivite?: () => void): Promise<void> {
  const reader = res.body?.getReader();
  if (!reader) {
    for (const l of (await res.text()).split('\n')) if (l.trim()) ligne(JSON.parse(l) as Record<string, unknown>);
    return;
  }
  const dec = new TextDecoder();
  let buf = '';
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    inactivite?.();
    buf += dec.decode(value, { stream: true });
    const lignes = buf.split('\n');
    buf = lignes.pop() ?? '';
    for (const l of lignes) {
      if (!l.trim()) continue;
      let j: Record<string, unknown>;
      try {
        j = JSON.parse(l) as Record<string, unknown>;
      } catch {
        continue;
      }
      ligne(j);
    }
  }
  if (buf.trim()) {
    try {
      ligne(JSON.parse(buf) as Record<string, unknown>);
    } catch {
      // fin de flux incomplète : ignorée
    }
  }
}

/** Téléchargement unique du modèle, avec progression (« Contrôle se prépare… »). */
export async function prepareModele(modele: string, onProgress: (pct: number, statut: string) => void): Promise<void> {
  const res = await ollamaFetch('/api/pull', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: modele, stream: true }),
  });
  if (!res.ok) throw new Error(`Ollama a répondu ${res.status}.`);
  await lireFlux(res, (j) => {
    if (typeof j.error === 'string') throw new Error(j.error);
    const total = Number(j.total) || 0;
    const pct = total ? Math.round(((Number(j.completed) || 0) / total) * 100) : j.status === 'success' ? 100 : 0;
    onProgress(pct, String(j.status ?? ''));
  });
}

/** Appel au modèle avec un format de sortie imposé (JSON Schema). Sert aux briefings. */
export async function genererJson<T>(modele: string, system: string, user: string, schema: object, timeoutMs = 60_000): Promise<T> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await ollamaFetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: ctrl.signal,
      body: JSON.stringify({
        model: modele,
        stream: false,
        format: schema,
        keep_alive: '15m',
        options: { temperature: 0.2, num_ctx: 8192 },
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: user },
        ],
      }),
    });
    if (!res.ok) throw new Error(`Ollama a répondu ${res.status}.`);
    const data = (await res.json()) as { message?: { content?: string } };
    return JSON.parse(data.message?.content ?? '{}') as T;
  } finally {
    clearTimeout(t);
  }
}

export interface MessageModele {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

/**
 * Conversation libre, en flux : chaque morceau de texte arrive dès qu'il est écrit.
 * Le premier mot peut tarder (le modèle se charge) ; ensuite, un silence trop long coupe l'appel.
 */
export async function discuter(
  modele: string,
  messages: MessageModele[],
  onMorceau: (texte: string) => void,
  opts: { signal?: AbortSignal; premierMotMs?: number; silenceMs?: number } = {},
): Promise<string> {
  const ctrl = new AbortController();
  const stop = () => ctrl.abort();
  opts.signal?.addEventListener('abort', stop);
  let t = setTimeout(stop, opts.premierMotMs ?? 120_000);
  const relancer = () => {
    clearTimeout(t);
    t = setTimeout(stop, opts.silenceMs ?? 30_000);
  };
  let tout = '';
  try {
    const res = await ollamaFetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: ctrl.signal,
      body: JSON.stringify({
        model: modele,
        stream: true,
        keep_alive: '15m',
        options: { temperature: 0.6, num_ctx: 8192 },
        messages,
      }),
    });
    if (!res.ok) throw new Error(`Ollama a répondu ${res.status}.`);
    await lireFlux(
      res,
      (j) => {
        if (typeof j.error === 'string') throw new Error(j.error);
        const m = (j.message as { content?: string } | undefined)?.content ?? '';
        if (m) {
          tout += m;
          onMorceau(tout);
        }
      },
      relancer,
    );
    return tout;
  } finally {
    clearTimeout(t);
    opts.signal?.removeEventListener('abort', stop);
  }
}

/**
 * Prépare le modèle pendant que la personne écrit : il se charge et lit déjà la consigne.
 * La vraie question réutilise ce travail (Ollama garde le début de la conversation en mémoire).
 */
export async function prechauffer(modele: string, system: string): Promise<void> {
  try {
    await ollamaFetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: modele,
        stream: false,
        keep_alive: '15m',
        options: { temperature: 0.6, num_ctx: 8192, num_predict: 1 },
        messages: [{ role: 'system', content: system }],
      }),
    });
  } catch {
    // rien de grave : la question fera le travail
  }
}
