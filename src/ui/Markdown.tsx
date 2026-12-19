/**
 * Markdown simple, rendu en éléments React (jamais de HTML injecté) :
 * titres, listes, cases à cocher, citations, code, séparateurs, gras, italique, code en ligne, liens.
 */
import type { ReactNode } from 'react';
import { openExternal } from '../platform';

function enLigne(texte: string, cle: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /(`[^`]+`)|(\*\*[^*]+\*\*)|(\*[^*\s][^*]*\*|_[^_\s][^_]*_)|(\[[^\]]+\]\((https?:\/\/[^)\s]+)\))|(https?:\/\/[^\s)]+)/g;
  let i = 0;
  let m: RegExpExecArray | null;
  let n = 0;
  while ((m = re.exec(texte))) {
    if (m.index > i) out.push(texte.slice(i, m.index));
    const k = `${cle}-${n++}`;
    if (m[1]) out.push(<code key={k}>{m[1].slice(1, -1)}</code>);
    else if (m[2]) out.push(<strong key={k}>{m[2].slice(2, -2)}</strong>);
    else if (m[3]) out.push(<em key={k}>{m[3].slice(1, -1)}</em>);
    else {
      const url = m[5] ?? m[6];
      const label = m[4] ? m[4].slice(1, m[4].indexOf('](')) : url;
      out.push(
        <a
          key={k}
          href={url}
          onClick={(e) => {
            e.preventDefault();
            void openExternal(url);
          }}
        >
          {label}
        </a>,
      );
    }
    i = m.index + m[0].length;
  }
  if (i < texte.length) out.push(texte.slice(i));
  return out;
}

export function Markdown({ texte, onCocher }: { texte: string; onCocher?: (ligne: number) => void }) {
  const lignes = texte.replace(/\r\n?/g, '\n').split('\n');
  const blocs: ReactNode[] = [];
  let i = 0;
  while (i < lignes.length) {
    const l = lignes[i];
    const k = `b${i}`;
    if (!l.trim()) {
      i++;
      continue;
    }
    if (l.startsWith('```')) {
      const corps: string[] = [];
      i++;
      while (i < lignes.length && !lignes[i].startsWith('```')) corps.push(lignes[i++]);
      i++;
      blocs.push(<pre key={k}>{corps.join('\n')}</pre>);
      continue;
    }
    const h = l.match(/^(#{1,3})\s+(.+)$/);
    if (h) {
      const Tag = (['h3', 'h4', 'h5'] as const)[h[1].length - 1];
      blocs.push(<Tag key={k}>{enLigne(h[2], k)}</Tag>);
      i++;
      continue;
    }
    if (/^(-{3,}|\*{3,})\s*$/.test(l)) {
      blocs.push(<hr key={k} />);
      i++;
      continue;
    }
    if (l.startsWith('>')) {
      const corps: string[] = [];
      while (i < lignes.length && lignes[i].startsWith('>')) corps.push(lignes[i++].replace(/^>\s?/, ''));
      blocs.push(<blockquote key={k}>{enLigne(corps.join(' '), k)}</blockquote>);
      continue;
    }
    const puce = /^\s*[-*+]\s+/;
    const numero = /^\s*\d+[.)]\s+/;
    if (puce.test(l) || numero.test(l)) {
      const ordonnee = numero.test(l);
      const items: ReactNode[] = [];
      while (i < lignes.length && (ordonnee ? numero : puce).test(lignes[i])) {
        const brut = lignes[i].replace(ordonnee ? numero : puce, '');
        const c = brut.match(/^\[( |x|X)\]\s+(.*)$/);
        const idx = i;
        items.push(
          c ? (
            <li key={idx} className="md-case">
              <input type="checkbox" checked={c[1] !== ' '} disabled={!onCocher} onChange={() => onCocher?.(idx)} aria-label={c[2].replace(/[*_`]/g, '')} />
              <span>{enLigne(c[2], `l${idx}`)}</span>
            </li>
          ) : (
            <li key={idx}>{enLigne(brut, `l${idx}`)}</li>
          ),
        );
        i++;
      }
      blocs.push(ordonnee ? <ol key={k}>{items}</ol> : <ul key={k}>{items}</ul>);
      continue;
    }
    const para: string[] = [];
    while (i < lignes.length && lignes[i].trim() && !/^(#{1,3}\s|>|```|\s*[-*+]\s|\s*\d+[.)]\s|-{3,}\s*$)/.test(lignes[i])) para.push(lignes[i++]);
    blocs.push(<p key={k}>{enLigne(para.join(' '), k)}</p>);
  }
  return <div className="markdown">{blocs}</div>;
}

/** Coche ou décoche la case à la ligne donnée, dans le texte Markdown. */
export function basculerCase(texte: string, ligne: number): string {
  const lignes = texte.split('\n');
  const l = lignes[ligne];
  if (l == null) return texte;
  lignes[ligne] = l.replace(/\[( |x|X)\]/, (_m, c: string) => (c === ' ' ? '[x]' : '[ ]'));
  return lignes.join('\n');
}
