import { httpFetch } from '../../platform';

/**
 * Moteur local : Ollama s'il est installé (llama.cpp embarqué arrivera ensuite).
 * Aucune donnée ne sort de la machine : tout passe par localhost.
 */
export const OLLAMA = 'http://127.0.0.1:11434';
export const MODELE_DEFAUT = 'llama3.2:3b';

export interface EtatMoteur {
  disponible: boolean;
  modeles: string[];
  modele: string;
  pret: boolean;
}

export async function etatOllama(modele = MODELE_DEFAUT): Promise<EtatMoteur> {
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 1500);
    const res = await httpFetch(`${OLLAMA}/api/tags`, { signal: ctrl.signal });
    clearTimeout(t);
    if (!res.ok) return { disponible: false, modeles: [], modele, pret: false };
    const data = (await res.json()) as { models?: { name: string }[] };
    const modeles = (data.models ?? []).map((m) => m.name);
    const pret = modeles.some((m) => m === modele || m.startsWith(`${modele}:`) || modele.startsWith(m));
    return { disponible: true, modeles, modele, pret };
  } catch {
    return { disponible: false, modeles: [], modele, pret: false };
  }
}

/** Téléchargement unique du modèle, avec progression (« Contrôle se prépare… »). */
export async function prepareModele(modele: string, onProgress: (pct: number, statut: string) => void): Promise<void> {
  const res = await httpFetch(`${OLLAMA}/api/pull`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: modele, stream: true }),
  });
  if (!res.ok) throw new Error(`Ollama a répondu ${res.status}.`);
  const reader = res.body?.getReader();
  if (!reader) {
    await res.text();
    onProgress(100, 'success');
    return;
  }
  const dec = new TextDecoder();
  let buf = '';
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    const lines = buf.split('\n');
    buf = lines.pop() ?? '';
    for (const line of lines) {
      if (!line.trim()) continue;
      try {
        const j = JSON.parse(line) as { status: string; total?: number; completed?: number; error?: string };
        if (j.error) throw new Error(j.error);
        const pct = j.total ? Math.round(((j.completed ?? 0) / j.total) * 100) : j.status === 'success' ? 100 : 0;
        onProgress(pct, j.status);
      } catch (e) {
        if (e instanceof Error && !(e instanceof SyntaxError)) throw e;
      }
    }
  }
}

/** Appel au modèle avec un format de sortie imposé (JSON Schema). */
export async function genererJson<T>(
  modele: string,
  system: string,
  user: string,
  schema: object,
  timeoutMs = 20_000,
): Promise<T> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await httpFetch(`${OLLAMA}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: ctrl.signal,
      body: JSON.stringify({
        model: modele,
        stream: false,
        format: schema,
        options: { temperature: 0.2 },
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
