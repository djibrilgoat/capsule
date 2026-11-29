import { ConnecteurError, type ActiviteExterne, type Connecteur, type ContexteSynchro, type MajLien } from './types';

/** Identifiant de page Notion (32 caractères hexadécimaux) depuis une adresse. */
export function pageDepuis(saisie: string): string | null {
  const m = saisie.replace(/-/g, '').match(/([0-9a-f]{32})(?:\?|$|#)/i) ?? saisie.replace(/-/g, '').match(/([0-9a-f]{32})/i);
  if (!m) return null;
  const h = m[1].toLowerCase();
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

async function api(ctx: ContexteSynchro, path: string, init?: RequestInit) {
  const token = await ctx.secret('token');
  if (!token) throw new ConnecteurError('Jeton Notion manquant.');
  const res = await ctx.fetch(`https://api.notion.com/v1${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      'Notion-Version': '2022-06-28',
      'Content-Type': 'application/json',
    },
  });
  if (res.status === 401) throw new ConnecteurError('Jeton Notion refusé.');
  return res;
}

type Page = {
  id: string;
  url: string;
  last_edited_time: string;
  properties: Record<string, { type: string; title?: { plain_text: string }[] }>;
};

function titrePage(p: Page): string {
  for (const prop of Object.values(p.properties ?? {})) {
    if (prop.type === 'title' && prop.title?.length) return prop.title.map((t) => t.plain_text).join('');
  }
  return 'Page sans titre';
}

export const notion: Connecteur = {
  id: 'notion',
  nom: 'Notion',
  categorie: 'notes',
  description: 'Relie des pages à un projet : leurs modifications arrivent dans le fil d’activité.',
  apporte: 'Documents, pages de projet',
  champs: [
    {
      id: 'token',
      label: 'Jeton d’intégration interne',
      type: 'secret',
      placeholder: 'ntn_…',
      aide: 'notion.so/my-integrations → Nouvelle intégration, puis partage tes pages avec elle. Tu choisis ce que Capsule peut voir.',
      requis: true,
    },
  ],
  lien: {
    type: 'page',
    label: 'Page Notion',
    placeholder: 'https://www.notion.so/Ma-page-0123…',
    externeId: pageDepuis,
  },
  async synchroniser(ctx) {
    const activites: ActiviteExterne[] = [];
    const liens: MajLien[] = [];
    const pages = ctx.liens.filter((l) => l.type === 'page' && l.statut === 'actif' && l.projet_id);
    let introuvables = 0;
    let suivies = 0;
    for (const l of pages) {
      const id = l.externe_id ?? pageDepuis(l.url ?? '');
      if (!id) continue;
      const res = await api(ctx, `/pages/${id}`);
      if (res.status === 404) {
        introuvables++;
        continue;
      }
      if (!res.ok) throw new ConnecteurError(`Notion a répondu ${res.status}.`);
      suivies++;
      const page = (await res.json()) as Page;
      const titre = titrePage(page);
      liens.push({ id: l.id, titre, url: page.url });
      activites.push({
        externe_id: `${page.id}@${page.last_edited_time}`,
        date: page.last_edited_time,
        type: 'note',
        texte: `Page « ${titre} » modifiée`,
        url: page.url,
        projet_id: l.projet_id!,
        lien_id: l.id,
      });
    }
    if (introuvables && suivies === 0) throw new ConnecteurError('Page introuvable : partage-la avec ton intégration Notion.');
    const base = `${suivies} page${suivies > 1 ? 's' : ''} suivie${suivies > 1 ? 's' : ''}`;
    return { activites, liens, message: introuvables ? `${base} · ${introuvables} à partager avec l’intégration` : base };
  },
};

/** Recherche de pages à relier (action proposée dans la Constellation). */
export async function chercherPages(ctx: ContexteSynchro, query: string) {
  const res = await api(ctx, '/search', {
    method: 'POST',
    body: JSON.stringify({ query, filter: { property: 'object', value: 'page' }, page_size: 10 }),
  });
  if (!res.ok) throw new ConnecteurError(`Notion a répondu ${res.status}.`);
  const data = (await res.json()) as { results: Page[] };
  return data.results.map((p) => ({ id: p.id, titre: titrePage(p), url: p.url }));
}
