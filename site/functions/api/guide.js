// Fonction Cloudflare Pages : POST /api/guide
// Reçoit le formulaire du guide offert, envoie le guide par e-mail via Resend et,
// seulement si la case des prochains tomes est cochée, ajoute le contact dans Resend.
// Tout reste côté serveur : aucune clé dans le site.
//   RESEND_API_KEY      (secret)  clé API Resend (la même que pour le contact)
//   GUIDE_FROM          (option)  expéditeur, ex. « Capsule <guide@ton-domaine.fr> » (domaine vérifié dans Resend)
//                                 sinon CONTACT_FROM, sinon « Capsule <onboarding@resend.dev> » (n'écrit qu'au titulaire du compte)
//   RESEND_SEGMENT_ID   (option)  segment Resend des abonnés aux prochains tomes (RESEND_AUDIENCE_ID accepté aussi)
//   GUIDE_KV            (option)  KV lié : limite de 5 demandes par heure et par IP, compteur par semaine.
//                                 Le KV ne garde ni adresse e-mail ni IP en clair.

const PAGES = {
  fr: { ok: '/guide/merci/', ko: '/guide/erreur/' },
  en: { ok: '/en/guide/thanks/', ko: '/en/guide/error/' },
};

const GUIDE = {
  telephone: '/guide/un-projet-a-100k-telephone.pdf',
  a5: '/guide/un-projet-a-100k-a5.pdf',
};

const nettoyer = (valeur, max) =>
  String(valeur ?? '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, max);

const hacher = async (texte) => {
  const octets = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(texte));
  return [...new Uint8Array(octets)].map((o) => o.toString(16).padStart(2, '0')).join('').slice(0, 32);
};

// Semaine ISO, au format AAAA-SS.
function semaine(date = new Date()) {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const jour = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - jour);
  const debutAnnee = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const n = Math.ceil(((d - debutAnnee) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-${String(n).padStart(2, '0')}`;
}

function message(langue, prenom, origine) {
  const tel = origine + GUIDE.telephone;
  const a5 = origine + GUIDE.a5;
  if (langue === 'en') {
    return {
      sujet: 'Your guide Un projet à 100K',
      texte: [
        `Hi${prenom ? ' ' + prenom : ''},`,
        '',
        'Here is your guide. The phone version to read on the bus, the A5 version to print and write in:',
        `Phone version: ${tel}`,
        `A5 version: ${a5}`,
        '',
        'Start with the page « Ce guide est pour toi si ». One ticked box is enough. The guide is in French.',
        '',
        'When you are on your computer, Capsule does the same work with you, for free:',
        `${origine}/en/#heros`,
        '',
        'Enjoy the read,',
        'Djibril, Capsule',
      ].join('\n'),
    };
  }
  return {
    sujet: 'Ton guide Un projet à 100K',
    texte: [
      `Salut${prenom ? ' ' + prenom : ''},`,
      '',
      'Voici ton guide. La version téléphone pour le lire dans le bus, la version A5 pour l’imprimer et écrire dedans :',
      `Version téléphone : ${tel}`,
      `Version A5 : ${a5}`,
      '',
      'Commence par la page « Ce guide est pour toi si ». Une case cochée suffit.',
      '',
      'Quand tu seras sur ton ordinateur, Capsule fait le même travail avec toi, gratuitement :',
      `${origine}/#heros`,
      '',
      'Bonne lecture,',
      'Djibril, Capsule',
    ].join('\n'),
  };
}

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
      ? Response.json({ ok, raison, page: PAGES[langue][ok ? 'ok' : 'ko'] }, { status: statut })
      : Response.redirect(new URL(PAGES[langue][ok ? 'ok' : 'ko'], url), 303);

  // Formulaire envoyé depuis un autre site : refusé.
  const origine = request.headers.get('origin');
  if (origine && new URL(origine).host !== url.host) return repondre(false, 403, 'origine');

  // Pot de miel et envoi trop rapide : un robot. On fait semblant d'accepter, sans rien envoyer.
  if (nettoyer(donnees.get('site_web'), 200)) return repondre(true, 200);
  const debut = Number(donnees.get('debut'));
  if (debut && Date.now() - debut < 2500) return repondre(true, 200);

  const prenom = nettoyer(donnees.get('prenom'), 60).replace(/[\r\n<>]/g, '');
  const email = nettoyer(donnees.get('email'), 200);
  const tomes = Boolean(nettoyer(donnees.get('tomes'), 10));

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return repondre(false, 422, 'email');

  // Limite : 5 demandes par heure et par IP (hachée), si le KV est lié.
  const kv = env.GUIDE_KV;
  if (kv) {
    const ip = request.headers.get('cf-connecting-ip') || '';
    const cle = 'limite:' + (await hacher(ip + '|capsule-guide'));
    const deja = Number((await kv.get(cle)) || 0);
    if (deja >= 5) return repondre(true, 200); // on ne renvoie rien, mais la page merci donne les liens
    await kv.put(cle, String(deja + 1), { expirationTtl: 3600 });
    const compteur = 'inscrits:' + semaine();
    await kv.put(compteur, String(Number((await kv.get(compteur)) || 0) + 1));
  }

  if (env.RESEND_API_KEY) {
    const m = message(langue, prenom, url.origin);
    await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: env.GUIDE_FROM || env.CONTACT_FROM || 'Capsule <onboarding@resend.dev>',
        to: [email],
        subject: m.sujet,
        text: m.texte,
      }),
    }).catch(() => null);

    // Prochains tomes : seulement si la case est cochée. Sinon l'adresse n'est gardée nulle part.
    // API Contacts de Resend (les « Audiences » sont devenues des « Segments ») :
    // POST /contacts { email, first_name, unsubscribed, segments: [{ id }] }
    const segment = env.RESEND_SEGMENT_ID || env.RESEND_AUDIENCE_ID;
    if (tomes && segment) {
      await fetch('https://api.resend.com/contacts', {
        method: 'POST',
        headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, first_name: prenom || undefined, unsubscribed: false, segments: [{ id: segment }] }),
      }).catch(() => null);
    }
  }

  // Toujours la page merci : elle donne les liens directs, l'e-mail n'est qu'une copie.
  return repondre(true, 200);
}

// Toute autre méthode : refusée.
export const onRequest = () => new Response('Méthode non autorisée', { status: 405, headers: { Allow: 'POST' } });
