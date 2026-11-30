// Fonction Cloudflare Pages : /api/partage/…
// Garde les Constellations partagées entre deux Capsule. Tout arrive déjà chiffré par l'app :
// ce serveur ne voit que des blocs illisibles, jamais de nom, d'e-mail ni de contenu.
// La clé de chiffrement voyage uniquement dans le lien de partage (après le #), jamais ici.
//
// Base : une base D1 liée au projet Pages sous le nom PARTAGE (voir site/README.md).
//
//   GET    /api/partage/{code}            liste les emplacements chiffrés (un par membre)
//   PUT    /api/partage/{code}/{membre}   dépose l'emplacement d'un membre (crée le partage au premier dépôt)
//   DELETE /api/partage/{code}/{membre}   un membre quitte le partage
//   DELETE /api/partage/{code}            arrête le partage pour tout le monde
//
// Accès : en-tête « Authorization: Bearer {jeton} ». Le jeton est dérivé de la clé par l'app ;
// le serveur n'en garde que l'empreinte SHA-256.

const HEX32 = /^[0-9a-f]{32}$/;
const HEX64 = /^[0-9a-f]{64}$/;
const TAILLE_MAX = 2_000_000; // 2 Mo par emplacement
const MEMBRES_MAX = 20;

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Authorization, Content-Type',
  'Access-Control-Max-Age': '86400',
};

const repondre = (corps, statut = 200) =>
  Response.json(corps, { status: statut, headers: { ...CORS, 'Cache-Control': 'no-store' } });

async function empreinte(texte) {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(texte));
  return [...new Uint8Array(h)].map((x) => x.toString(16).padStart(2, '0')).join('');
}

async function preparer(db) {
  await db.batch([
    db.prepare(
      'CREATE TABLE IF NOT EXISTS partages (code TEXT PRIMARY KEY, jeton TEXT NOT NULL, cree TEXT NOT NULL, maj TEXT NOT NULL)',
    ),
    db.prepare(
      'CREATE TABLE IF NOT EXISTS emplacements (code TEXT NOT NULL, membre TEXT NOT NULL, donnees TEXT NOT NULL, maj TEXT NOT NULL, PRIMARY KEY (code, membre))',
    ),
  ]);
}

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: CORS });
}

export async function onRequest({ request, env, params }) {
  const db = env.PARTAGE;
  if (!db) return repondre({ ok: false, raison: 'non-configure' }, 503);

  const chemin = Array.isArray(params.chemin) ? params.chemin : [params.chemin].filter(Boolean);
  const [code, membre, ...reste] = chemin;
  if (!code || !HEX32.test(code) || (membre && !HEX32.test(membre)) || reste.length) {
    return repondre({ ok: false, raison: 'adresse' }, 404);
  }

  const auth = (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!HEX64.test(auth)) return repondre({ ok: false, raison: 'jeton' }, 401);
  const jeton = await empreinte(auth);

  await preparer(db);
  const partage = await db.prepare('SELECT jeton FROM partages WHERE code = ?').bind(code).first();
  if (partage && partage.jeton !== jeton) return repondre({ ok: false, raison: 'jeton' }, 403);

  const maintenant = new Date().toISOString();
  const methode = request.method;

  if (methode === 'GET' && !membre) {
    if (!partage) return repondre({ ok: false, raison: 'introuvable' }, 404);
    const { results } = await db
      .prepare('SELECT membre, donnees, maj FROM emplacements WHERE code = ? ORDER BY maj')
      .bind(code)
      .all();
    return repondre({ ok: true, emplacements: results });
  }

  if (methode === 'PUT' && membre) {
    const corps = await request.text();
    if (corps.length > TAILLE_MAX) return repondre({ ok: false, raison: 'trop-gros' }, 413);
    try {
      const c = JSON.parse(corps);
      if (typeof c.iv !== 'string' || typeof c.data !== 'string') throw new Error();
    } catch {
      return repondre({ ok: false, raison: 'format' }, 400);
    }
    if (!partage) {
      // Ménage : un partage sans aucune synchronisation depuis 12 mois est effacé.
      const limite = new Date(Date.now() - 365 * 86_400_000).toISOString();
      await db.batch([
        db.prepare('DELETE FROM emplacements WHERE code IN (SELECT code FROM partages WHERE maj < ?)').bind(limite),
        db.prepare('DELETE FROM partages WHERE maj < ?').bind(limite),
      ]);
      await db.prepare('INSERT INTO partages (code, jeton, cree, maj) VALUES (?, ?, ?, ?)').bind(code, jeton, maintenant, maintenant).run();
    } else {
      const existe = await db.prepare('SELECT 1 FROM emplacements WHERE code = ? AND membre = ?').bind(code, membre).first();
      if (!existe) {
        const n = await db.prepare('SELECT COUNT(*) AS n FROM emplacements WHERE code = ?').bind(code).first();
        if ((n?.n ?? 0) >= MEMBRES_MAX) return repondre({ ok: false, raison: 'complet' }, 409);
      }
    }
    await db.batch([
      db
        .prepare(
          'INSERT INTO emplacements (code, membre, donnees, maj) VALUES (?, ?, ?, ?) ON CONFLICT (code, membre) DO UPDATE SET donnees = excluded.donnees, maj = excluded.maj',
        )
        .bind(code, membre, corps, maintenant),
      db.prepare('UPDATE partages SET maj = ? WHERE code = ?').bind(maintenant, code),
    ]);
    return repondre({ ok: true, maj: maintenant });
  }

  if (methode === 'DELETE') {
    if (!partage) return repondre({ ok: true });
    if (membre) {
      await db.prepare('DELETE FROM emplacements WHERE code = ? AND membre = ?').bind(code, membre).run();
    } else {
      await db.batch([
        db.prepare('DELETE FROM emplacements WHERE code = ?').bind(code),
        db.prepare('DELETE FROM partages WHERE code = ?').bind(code),
      ]);
    }
    return repondre({ ok: true });
  }

  return repondre({ ok: false, raison: 'methode' }, 405);
}
