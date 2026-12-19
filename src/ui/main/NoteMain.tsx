import { useEffect } from 'react';

/** Une annotation écrite à la main (Caveat). Courte : elle explique, elle ne porte jamais le sens seule. */
export function NoteMain({ children, grande = false, masquee = false }: { children: string; grande?: boolean; /** Si elle répète le texte voisin. */ masquee?: boolean }) {
  useEffect(() => {
    if (import.meta.env.DEV && children.length > 80) console.warn(`NoteMain trop longue (${children.length} caractères) : « ${children} »`);
  }, [children]);
  return (
    <span className={`cp-note${grande ? ' cp-note-lg' : ''}`} aria-hidden={masquee || undefined}>
      {children}
    </span>
  );
}
