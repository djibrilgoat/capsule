// Fonction Cloudflare Pages : POST /api/avis
// Reçoit un avis écrit depuis l'app Capsule (un champ texte) et te l'envoie par e-mail via Resend.
// Ne reçoit que le texte, la version de Capsule et le système : ni nom, ni e-mail, ni donnée du Noyau.
// Mêmes réglages que le formulaire de contact :
//   RESEND_API_KEY  (secret)  clé API Resend
//   CONTACT_TO      (secret)  l'adresse qui reçoit les messages
//   CONTACT_FROM    (option)  expéditeur, par défaut « Capsule <onboarding@resend.dev> »
//   GUIDE_KV        (option)  KV lié : limite de 10 avis par heure et par IP (empreinte seulement)

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Max-Age': '86400',
};

const repondre = (corps, statut = 200) => Response.json(corps, { status: statut, headers: { ...CORS, 'Cache-Control': 'no-store' } });

const nettoyer = (valeur, max) =>
  String(valeur ?? '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, max);

async function empreinte(texte) {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(texte));
  return [...new Uint8Array(h)].map((x) => x.toString(16).padStart(2, '0')).join('').slice(0, 32);
}

export async function onRequestPost({ request, env }) {
  let d;
  try {
    d = await request.json();
  } catch {
    return repondre({ ok: false, raison: 'format' }, 400);
  }
  const message = nettoyer(d?.message, 5000);
  const version = nettoyer(d?.version, 20);
  const systeme = nettoyer(d?.systeme, 40);
  if (message.length < 2) return repondre({ ok: false, raison: 'vide' }, 422);

  // Limite simple contre les abus : 10 avis par heure et par adresse IP (seule son empreinte est gardée).
  if (env.GUIDE_KV) {
    const ip = request.headers.get('cf-connecting-ip') || '';
    const cle = `avis:${await empreinte(ip)}:${new Date().toISOString().slice(0, 13)}`;
    const n = Number((await env.GUIDE_KV.get(cle)) || 0);
    if (n >= 10) return repondre({ ok: false, raison: 'trop' }, 429);
    await env.GUIDE_KV.put(cle, String(n + 1), { expirationTtl: 3600 });
  }

  if (!env.RESEND_API_KEY || !env.CONTACT_TO) return repondre({ ok: false, raison: 'non-configure' }, 503);

  const envoi = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: env.CONTACT_FROM || 'Capsule <onboarding@resend.dev>',
      to: [env.CONTACT_TO],
      subject: `[Capsule] Avis depuis l'app${version ? ` · v${version}` : ''}`,
      text: [message, '', '—', `Capsule ${version || '?'} · ${systeme || '?'}`, 'Envoyé depuis « Donner mon avis » dans l’app. Anonyme : pas d’adresse pour répondre.'].join('\n'),
    }),
  }).catch(() => null);

  if (!envoi || !envoi.ok) return repondre({ ok: false, raison: 'envoi' }, 502);
  return repondre({ ok: true });
}

export const onRequestOptions = () => new Response(null, { status: 204, headers: CORS });

export const onRequest = () => new Response('Méthode non autorisée', { status: 405, headers: { Allow: 'POST', ...CORS } });
