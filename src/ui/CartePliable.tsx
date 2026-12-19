import { useState, type ReactNode } from 'react';
import { Icon } from '../brand/icons';

/**
 * Une carte qu'on plie et déplie d'un clic sur son titre.
 * Pliée, elle ne montre que son titre et son compte ; dépliée, elle prend la hauteur de son contenu.
 * Le choix est gardé d'une visite à l'autre (localStorage « capsule.plie.<id> »).
 * pliable={false} : la même carte, toujours ouverte (ex. l'onglet Fichiers).
 */
export function CartePliable({
  id,
  titre,
  compte,
  actions,
  children,
  pliable = true,
  ouvertParDefaut = false,
}: {
  id: string;
  titre: string;
  compte?: number;
  actions?: ReactNode;
  children: ReactNode;
  pliable?: boolean;
  ouvertParDefaut?: boolean;
}) {
  const cle = `capsule.plie.${id}`;
  const [ouvertGarde, setOuvert] = useState(() => {
    const v = localStorage.getItem(cle);
    return v ? v === 'ouvert' : ouvertParDefaut;
  });
  const ouvert = !pliable || ouvertGarde;
  const basculer = () => {
    setOuvert(!ouvertGarde);
    localStorage.setItem(cle, ouvertGarde ? 'plie' : 'ouvert');
  };
  return (
    <section className="card card-col carte-pliable" aria-labelledby={`t-${id}`} style={{ gap: 0 }}>
      <div className="card-head" style={ouvert ? undefined : { marginBottom: 0 }}>
        <h2 id={`t-${id}`} className="kicker">
          {pliable ? (
            <button className="plier" aria-expanded={ouvert} aria-controls={`corps-${id}`} onClick={basculer}>
              <Icon name={ouvert ? 'chevron' : 'chevronDroite'} size={16} />
              {titre}
              {compte !== undefined && <span className="muted num" style={{ fontWeight: 500 }}>{compte}</span>}
            </button>
          ) : (
            titre
          )}
        </h2>
        {actions}
      </div>
      {ouvert && (
        <div id={`corps-${id}`} className="card-col" style={{ gap: 0 }}>
          {children}
        </div>
      )}
    </section>
  );
}
