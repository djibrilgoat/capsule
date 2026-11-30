// Fonction Cloudflare Pages : POST /api/contact
// Reçoit le formulaire de contact et t'envoie le message par e-mail via Resend.
// Tout reste côté serveur : la clé et ton adresse vivent dans les réglages du projet Cloudflare,
// jamais dans le site.
//   RESEND_API_KEY  (secret)  clé API Resend
//   CONTACT_TO      (secret)  l'adresse qui reçoit les messages
//   CONTACT_FROM    (option)  expéditeur, par défaut « Capsule <onboarding@resend.dev> »

const SUJETS = {
  question: 'Question',
  bug: 'Bug',
  idee: 'Idée',
  donnees: 'Mes données (RGPD)',
  autre: 'Autre',
};

const PAGES = {
  fr: { ok: '/contact/merci/', ko: '/contact/erreur/' },
  en: { ok: '/en/contact/thanks/', ko: '/en/contact/error/' },
};

const nettoyer = (valeur, max) =>
  String(valeur ?? '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, max);

export async function onRequestPost({ request, env }) {
  const url = new URL(request.url);
  const enJson = (request.headers.get('accept') || '').includes('application/json');

  let donnees;
  try {
    donnees = await request.formData();
  } catch {
    return new Response('Requête invalide', { status: 400 });
  }
  const langue = donnees.get('langue') === 'en' ? 'en' : 'fr';

  const repondre = (ok, statut, raison) =>
    enJson
      ? Response.json({ ok, raison }, { status: statut })
      : Response.redirect(new URL(PAGES[langue][ok ? 'ok' : 'ko'], url), 303);

  // Formulaire envoyé depuis un autre site : refusé.
  const origine = request.headers.get('origin');
  if (origine && new URL(origine).host !== url.host) return repondre(false, 403, 'origine');

  // Pot de miel et envoi trop rapide : un robot. On fait semblant d'accepter, sans rien envoyer.
  if (nettoyer(donnees.get('site_web'), 200)) return repondre(true, 200);
  const debut = Number(donnees.get('debut'));
  if (debut && Date.now() - debut < 2500) return repondre(true, 200);

  const nom = nettoyer(donnees.get('nom'), 80);
  const email = nettoyer(donnees.get('email'), 200);
  const sujet = SUJETS[nettoyer(donnees.get('sujet'), 20)] || SUJETS.autre;
  const message = nettoyer(donnees.get('message'), 5000);

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || message.length < 10) {
    return repondre(false, 422, 'champs');
  }
  if (!env.RESEND_API_KEY || !env.CONTACT_TO) return repondre(false, 503, 'non-configure');

  const corps = [
    `Nom : ${nom || '(non précisé)'}`,
    `E-mail : ${email}`,
    `Sujet : ${sujet}`,
    `Langue du site : ${langue}`,
    '',
    message,
    '',
    '—',
    'Envoyé depuis le formulaire de contact du site Capsule. Réponds directement à ce mail pour écrire à la personne.',
  ].join('\n');

  const envoi = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: env.CONTACT_FROM || 'Capsule <onboarding@resend.dev>',
      to: [env.CONTACT_TO],
      reply_to: email,
      subject: `[Capsule] ${sujet} · ${nom || email}`,
      text: corps,
    }),
  }).catch(() => null);

  if (!envoi || !envoi.ok) return repondre(false, 502, 'envoi');
  return repondre(true, 200);
}

// Toute autre méthode : refusée.
export const onRequest = () => new Response('Méthode non autorisée', { status: 405, headers: { Allow: 'POST' } });
