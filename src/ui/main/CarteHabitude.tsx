import { CadreTrace } from './CadreTrace';

/** Une habitude expliquée : étiquette, titre, la logique, au quotidien. */
export function CarteHabitude({ etiquette, titre, logique, quotidien }: { etiquette: string; titre: string; logique: string; quotidien: string }) {
  return (
    <CadreTrace className="cp-habit">
      <span className="cp-tag">{etiquette}</span>
      <h3>{titre}</h3>
      <span className="label">La logique</span>
      <p>{logique}</p>
      <span className="label">Au quotidien</span>
      <p>{quotidien}</p>
    </CadreTrace>
  );
}
