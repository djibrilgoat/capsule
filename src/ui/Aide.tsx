import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';

/**
 * Le point d’interrogation : l’explication reste cachée tant qu’on ne la demande pas.
 * Un clic l’ouvre, un clic ailleurs ou Échap la ferme. Lu par les lecteurs d’écran.
 */
export function Aide({ children, label = 'En savoir plus' }: { children: ReactNode; label?: string }) {
  const [ouvert, setOuvert] = useState(false);
  const id = useId();
  const racine = useRef<HTMLSpanElement>(null);
  const bulle = useRef<HTMLSpanElement>(null);
  const [decalage, setDecalage] = useState(0);

  // La bulle reste dans la fenêtre : près du bord droit, elle glisse vers la gauche.
  useLayoutEffect(() => {
    if (!ouvert || !bulle.current) return setDecalage(0);
    const r = bulle.current.getBoundingClientRect();
    const depasse = r.right - (window.innerWidth - 12);
    if (depasse > 0) setDecalage(-Math.min(depasse, r.left - 12));
  }, [ouvert]);

  useEffect(() => {
    if (!ouvert) return;
    const dehors = (e: PointerEvent) => {
      if (racine.current && !racine.current.contains(e.target as Node)) setOuvert(false);
    };
    const echap = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOuvert(false);
      }
    };
    document.addEventListener('pointerdown', dehors);
    document.addEventListener('keydown', echap, true);
    return () => {
      document.removeEventListener('pointerdown', dehors);
      document.removeEventListener('keydown', echap, true);
    };
  }, [ouvert]);

  return (
    <span className="aide" ref={racine}>
      <button
        type="button"
        className="aide-bouton"
        aria-label={label}
        aria-expanded={ouvert}
        aria-controls={id}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setOuvert((o) => !o);
        }}
      >
        ?
      </button>
      {ouvert && (
        <span className="aide-bulle" id={id} role="note" ref={bulle} style={decalage ? { transform: `translateX(${decalage}px)` } : undefined}>
          {children}
        </span>
      )}
    </span>
  );
}

/** Un titre de section suivi de son point d’interrogation. */
export function TitreAide({ titre, aide, niveau = 'h2', className }: { titre: ReactNode; aide: ReactNode; niveau?: 'h2' | 'h3'; className?: string }) {
  const Balise = niveau;
  return (
    <Balise className={`titre-aide${className ? ` ${className}` : ''}`}>
      {titre}
      <Aide>{aide}</Aide>
    </Balise>
  );
}
