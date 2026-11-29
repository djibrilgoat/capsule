// Icônes du brand kit (04_Icones) : trait 1,75 px, grille 24, couleur du texte courant.
// Toutes décoratives (aria-hidden) : le texte voisin porte le sens.

const trace = (contenu, taille = 24) =>
  `<svg class="icone" width="${taille}" height="${taille}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${contenu}</svg>`;

export const icones = {
  orbite: () => trace('<circle cx="12" cy="12" r="3"/><ellipse cx="12" cy="12" rx="10" ry="4.5" transform="rotate(-30 12 12)"/>'),
  agenda: () => trace('<rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>'),
  dossier: () => trace('<path d="M3.5 7.5a2 2 0 0 1 2-2h4l2 2.5h7a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2Z"/>'),
  mail: () => trace('<rect x="3" y="5.5" width="18" height="13" rx="3"/><path d="m4 7.5 8 6 8-6"/>'),
  code: () => trace('<path d="M8.5 8 4.5 12l4 4M15.5 8l4 4-4 4M13.5 5.5l-3 13"/>'),
  // Pictogrammes génériques dessinés dans le même style (pas de logo de marque tierce).
  instagram: () => trace('<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17 7h.01"/>'),
  linkedin: () => trace('<rect x="3.5" y="3.5" width="17" height="17" rx="3"/><path d="M8 10.5V16M8 7.75h.01M11.5 16v-5.5M11.5 13a2.5 2.5 0 0 1 5 0v3"/>'),
  telecharger: () => `<svg class="icone" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>`,
  plus: () => trace('<path d="M12 5v14M5 12h14"/>', 20),
  externe: () => `<svg class="icone icone--petite" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M14 4h6v6M20 4l-9 9M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4"/></svg>`,
};

// Symbole Capsule : gélule inclinée à −45°, moitié blanche, moitié verte.
export const symbole = (taille = 28, ouvert = false) => {
  const ecart = ouvert ? 14 : 0;
  return `<svg class="symbole" width="${taille}" height="${taille}" viewBox="0 0 98.91 98.91" aria-hidden="true" focusable="false"><g transform="translate(49.456 49.456) rotate(-45) translate(-60 -24)"><path d="M24 0H58V48H24A24 24 0 0 1 24 0Z" fill="#F4F4EF" transform="translate(${-ecart} 0)"/><path d="M62 0H96A24 24 0 0 1 96 48H62Z" fill="#B8FF3C" transform="translate(${ecart} 0)"/></g></svg>`;
};
