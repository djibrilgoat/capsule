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


// Cadres tracés à la main (brand kit, 06_Gestes-faits-main) : SVG en ligne, étiré à la taille de la carte.
// Le trait garde son épaisseur grâce à vector-effect. Plein (noir) ou en pointillés (vert foncé), selon la classe du parent.
const CADRE_PLEIN = 'M2.0941204917934204 2.2970025601956117 C81.19687698643983 1.4607348716775177, 159.5448080755663 1.0294214770922157, 398.02703032031883 3.74654730898121 M3.0342530188217385 3.503485864130689 C106.60558657822855 4.68894717501452, 211.24026214325852 4.873510255097756, 397.16419962963425 3.1639271950432373 M397.67112400550394 1.6268696812912822 C397.2760313584775 51.64619411751629, 399.55809979581534 99.95807512570174, 397.18880758900195 198.5311287133023 M397.9823364420794 2.562395614478737 C399.4109541716464 42.16794135933742, 398.38860801183057 82.70279017807916, 396.14269359251483 195.9624042839743 M396.4661961480227 196.59385992337894 C299.0987564465051 198.56751762045403, 201.68378062386694 200.07038829929965, 3.957357459441295 196.2321638907386 M396.4733732831875 196.72650258540466 C267.7041189207032 198.18849536880916, 138.98860627660326 197.67194512199993, 3.518108042986788 197.07962261524918 M5.022006404586136 196.07115577738733 C2.458007669585943 145.833320331946, 1.1409775198876855 96.5479413608089, 4.952941101975739 3.4199334708973765 M3.719257818069309 198.09413602361457 C2.9034805955804885 140.530034681689, 2.373460218540579 83.20444661872462, 2.2544438793323933 4.060499253962189';
const CADRE_POINTILLES = 'M3.181604232989034 3.5197410136593525 C80.79479497739972 6.124439201915864, 161.3784519126105 4.559881837607028, 397.020313787198 4.244245514968683 M3.4799392180362307 2.5705905468844814 C123.98834600371424 2.726409325610866, 245.00043690543083 2.1883127524162584, 396.4279643427238 2.8503611384053955 M396.6518733425066 2.17811613548547 C398.1171189307958 56.74365686252714, 397.5205663263589 114.33012520950288, 395.8480126483366 196.61854785550386 M396.43722740346567 3.003992690797895 C395.403856952744 69.0132355988957, 396.63328001971763 135.83798363013193, 397.0378226541914 196.73734047329054 M397.8017303267045 196.32309987229826 C288.05599749084183 198.2797034777167, 177.38533607977826 199.0930845291261, 3.749894059068825 198.25737827123103 M396.5451396586459 196.54417097567443 C286.5735315345054 197.71227305468193, 176.69149294100544 198.11990853666654, 3.440662551644647 197.1327043587486 M3.436677340976894 195.45192629564553 C1.768146115976572 151.98886721991005, 5.439762533146143 107.17990226801484, 1.8549018366262315 5.166555784828962 M1.9987630301155148 198.09022670602425 C4.7106009926341486 155.350057802815, 5.293900364234299 111.54074436454103, 3.2240731322206555 4.034165423270315';
export const cadre = (pointilles = false) =>
  `<svg class="trait" viewBox="0 0 400 200" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path d="${pointilles ? CADRE_POINTILLES : CADRE_PLEIN}" fill="none" stroke="currentColor" stroke-width="${pointilles ? 1.3 : 1.7}" vector-effect="non-scaling-stroke"/></svg>`;

// Flèche tracée au stylo, pour les notes manuscrites.
export const fleche = (classe = 'main__fleche') =>
  `<svg class="${classe}" viewBox="0 0 48 40" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4 6c14-2 30 4 36 24"/><path d="M32 26l8 6 3-10"/></svg>`;
