import { ConnecteurError, type ActiviteExterne, type Connecteur, type ContexteSynchro, type MajLien } from './types';

/** « owner/repo » depuis une adresse GitHub ou une saisie directe. */
export function repoDepuis(saisie: string): string | null {
  const s = saisie.trim().replace(/\.git$/, '');
  const m = s.match(/github\.com[/:]([\w.-]+)\/([\w.-]+)/i) ?? s.match(/^([\w.-]+)\/([\w.-]+)$/);
  return m ? `${m[1]}/${m[2]}` : null;
}

async function api(ctx: ContexteSynchro, path: string, init?: RequestInit) {
  const token = await ctx.secret('token');
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await ctx.fetch(`https://api.github.com${path}`, { ...init, headers: { ...headers, ...(init?.headers ?? {}) } });
  if (res.status === 401) throw new ConnecteurError('Jeton GitHub refusé. Génère un nouveau jeton.');
  if (res.status === 403) throw new ConnecteurError('Limite de l’API GitHub atteinte. Ajoute un jeton pour la relever.');
  return res;
}

export const github: Connecteur = {
  id: 'github',
  nom: 'GitHub',
  categorie: 'code',
  description: 'Relie un dépôt à un projet : ses commits arrivent dans le fil d’activité.',
  apporte: 'Dépôts, commits',
  champs: [
    {
      id: 'token',
      label: 'Jeton d’accès (facultatif)',
      type: 'secret',
      placeholder: 'github_pat_…',
      aide: 'Nécessaire pour les dépôts privés et pour créer un dépôt. GitHub → Settings → Developer settings → Fine-grained tokens, accès en lecture aux contenus.',
    },
  ],
  lien: {
    type: 'depot',
    label: 'Dépôt GitHub',
    placeholder: 'https://github.com/toi/mon-projet ou toi/mon-projet',
    externeId: repoDepuis,
  },
  actions: [
    {
      id: 'creer-depot',
      label: 'Créer un dépôt privé',
      async executer(ctx, args) {
        const res = await api(ctx, '/user/repos', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: args.nom, private: true, auto_init: true }),
        });
        if (!res.ok) throw new ConnecteurError('GitHub n’a pas créé le dépôt. Vérifie les droits du jeton.');
        const r = (await res.json()) as { full_name: string; html_url: string };
        return { url: r.html_url, titre: r.full_name, externe_id: r.full_name };
      },
    },
  ],
  async synchroniser(ctx) {
    const activites: ActiviteExterne[] = [];
    const liens: MajLien[] = [];
    const depots = ctx.liens.filter((l) => l.type === 'depot' && l.statut === 'actif' && l.projet_id);
    const erreurs: string[] = [];
    let suivis = 0;
    for (const l of depots) {
      const repo = l.externe_id ?? repoDepuis(l.url ?? '');
      if (!repo) continue;
      const res = await api(ctx, `/repos/${repo}/commits?per_page=30`);
      // Un dépôt introuvable ne bloque pas les autres.
      if (res.status === 404 || res.status === 409) {
        erreurs.push(res.status === 404 ? `${repo} introuvable ou privé` : `${repo} est vide`);
        continue;
      }
      if (!res.ok) throw new ConnecteurError(`GitHub a répondu ${res.status}.`);
      suivis++;
      const commits = (await res.json()) as {
        sha: string;
        html_url: string;
        commit: { message: string; author: { name: string; date: string } | null };
      }[];
      for (const c of commits) {
        const msg = c.commit.message.split('\n')[0].slice(0, 90);
        activites.push({
          externe_id: c.sha,
          date: c.commit.author?.date ?? ctx.now.toISOString(),
          type: 'commit',
          texte: `Commit « ${msg} »`,
          url: c.html_url,
          projet_id: l.projet_id!,
          lien_id: l.id,
        });
      }
      liens.push({ id: l.id, titre: repo, url: `https://github.com/${repo}` });
    }
    if (erreurs.length && suivis === 0) throw new ConnecteurError(`Dépôt ${erreurs.join(', ')}.`);
    const base = suivis === 0 ? 'Aucun dépôt relié pour l’instant' : `${suivis} dépôt${suivis > 1 ? 's' : ''}, ${activites.length} commits`;
    return { activites, liens, message: erreurs.length ? `${base} · ${erreurs.join(', ')}` : base };
  },
};
