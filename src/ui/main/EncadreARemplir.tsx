import type { ReactNode } from 'react';
import { CadreTrace } from './CadreTrace';

/** Ce que la personne remplit : cadre en pointillés, titre écrit à la main, les champs habituels dedans. */
export function EncadreARemplir({ titre, children }: { titre: string; children: ReactNode }) {
  return (
    <CadreTrace pointilles>
      <p className="cp-frame-title">{titre}</p>
      <div className="stack-sm">{children}</div>
    </CadreTrace>
  );
}
