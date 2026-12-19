import type { ReactNode } from 'react';

/** Le trait de feutre derrière une phrase. Une phrase par section au plus, jamais sur un lien. */
export function Surligneur({ children, variante = 'trait', pose = false }: { children: ReactNode; variante?: 'trait' | 'souligne'; pose?: boolean }) {
  const cls = `${variante === 'souligne' ? 'cp-ul' : 'cp-hl'}${pose ? ' cp-pose' : ''}`;
  return <mark className={cls}>{children}</mark>;
}
