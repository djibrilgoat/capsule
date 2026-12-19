import type { ReactNode } from 'react';
import { NoteMain } from './NoteMain';

/** Le grand moment d’un rituel : scène sombre, grand numéro vert, titre en capitales, un seul bouton. */
export function PageOuverture({
  numero,
  titre,
  sousTitre,
  voyant,
  note,
  action,
}: {
  numero: string;
  titre: string;
  sousTitre?: string;
  voyant?: string;
  note?: string;
  /** Le bouton primaire, en bas. */
  action: ReactNode;
}) {
  return (
    <section className="cp-opener" data-theme="nuit">
      <p className="num" aria-hidden="true">{numero}</p>
      <h2 className="titre">{titre}</h2>
      {sousTitre && <p className="sous">{sousTitre}</p>}
      <div className="pied">
        <div className="inline" style={{ gap: 16 }}>
          {voyant && <span className="cp-voyant">{voyant}</span>}
          {action}
        </div>
        {note && <NoteMain>{note}</NoteMain>}
      </div>
    </section>
  );
}
