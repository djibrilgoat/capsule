import { useMemo, type ReactNode } from 'react';
import { RoughGenerator } from 'roughjs/bin/generator';

/** Calcule une fois le tracé d’un rectangle fait main. Graine fixe : le dessin ne bouge jamais. */
export function traceCadre(pointilles: boolean): { d: string; largeur: number }[] {
  const gen = new RoughGenerator();
  const forme = gen.rectangle(3, 3, 394, 194, {
    roughness: 1.1,
    bowing: 0.8,
    seed: pointilles ? 5 : 3,
    strokeWidth: pointilles ? 1.3 : 1.7,
    stroke: 'currentColor',
  });
  return gen.toPaths(forme).map((p) => ({ d: p.d, largeur: p.strokeWidth }));
}

/** Un cadre dessiné autour d’un bloc qui explique. Jamais autour d’une carte de données ou d’une modale. */
export function CadreTrace({
  children,
  pointilles = false,
  trace = false,
  className,
}: {
  children: ReactNode;
  pointilles?: boolean;
  /** Le cadre se trace une fois à l’arrivée (coupé si les animations sont réduites). */
  trace?: boolean;
  className?: string;
}) {
  const chemins = useMemo(() => traceCadre(pointilles), [pointilles]);
  return (
    <div className={`${pointilles ? 'cp-frame-dash' : 'cp-frame'}${className ? ` ${className}` : ''}`}>
      <svg className={`cp-line${trace && !pointilles ? ' cp-trace' : ''}`} viewBox="0 0 400 200" preserveAspectRatio="none" aria-hidden="true">
        {chemins.map((c, i) => (
          <path
            key={i}
            d={c.d}
            fill="none"
            stroke="currentColor"
            strokeWidth={c.largeur}
            vectorEffect="non-scaling-stroke"
            strokeDasharray={pointilles ? '7 5' : undefined}
          />
        ))}
      </svg>
      {children}
    </div>
  );
}
