import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Aide, TitreAide } from '../Aide';
import { CadreTrace, CarteHabitude, Dessin, DESSINS, EncadreARemplir, NoteMain, PageOuverture, Surligneur, traceCadre, urlDessin } from './index';

describe('les gestes faits main', () => {
  it('le surligneur pose une marque', () => {
    const html = renderToStaticMarkup(h(Surligneur, null, 'ce qui compte'));
    expect(html).toContain('<mark');
    expect(html).toContain('cp-hl');
    expect(renderToStaticMarkup(h(Surligneur, { variante: 'souligne', children: 'x' }))).toContain('cp-ul');
  });

  it('la note à la main se cache des lecteurs d’écran quand elle répète le texte', () => {
    expect(renderToStaticMarkup(h(NoteMain, { children: 'une minute' }))).not.toContain('aria-hidden');
    expect(renderToStaticMarkup(h(NoteMain, { masquee: true, children: 'une minute' }))).toContain('aria-hidden="true"');
  });

  it('le cadre tracé est décoratif et toujours le même', () => {
    const html = renderToStaticMarkup(h(CadreTrace, null));
    expect(html).toContain('aria-hidden="true"');
    expect(traceCadre(false)).toEqual(traceCadre(false));
    expect(traceCadre(true)).toEqual(traceCadre(true));
    expect(traceCadre(true)).not.toEqual(traceCadre(false));
    expect(traceCadre(false).length).toBeGreaterThan(0);
  });

  it('chaque dessin existe et reste décoratif', () => {
    for (const nom of DESSINS) expect(urlDessin(nom)).toBeTruthy();
    const html = renderToStaticMarkup(h(Dessin, { nom: 'route', hauteur: 90 }));
    expect(html).toContain('alt=""');
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain('max-height:90px');
  });

  it('les cartes et les encadrés se rendent', () => {
    expect(renderToStaticMarkup(h(CarteHabitude, { etiquette: 'Habitude', titre: 'Le lundi', logique: 'a', quotidien: 'b' }))).toContain('Le lundi');
    expect(renderToStaticMarkup(h(EncadreARemplir, { titre: 'Note de sortie', children: 'contenu' }))).toContain('Note de sortie');
  });

  it('la page d’ouverture est sombre, avec un seul bouton', () => {
    const html = renderToStaticMarkup(h(PageOuverture, { numero: '12', titre: 'On reprend', action: h('button', null, 'Voir') }));
    expect(html).toContain('data-theme="nuit"');
    expect(html.match(/<button/g)).toHaveLength(1);
  });
});

describe('la bulle d’aide', () => {
  it('reste fermée tant qu’on ne clique pas', () => {
    const html = renderToStaticMarkup(h(Aide, null, 'Une explication'));
    expect(html).toContain('aria-expanded="false"');
    expect(html).not.toContain('Une explication');
  });

  it('se place à côté du titre', () => {
    const html = renderToStaticMarkup(h(TitreAide, { titre: 'Sauvegarde', aide: 'détail', niveau: 'h3' }));
    expect(html).toMatch(/^<h3 class="titre-aide/);
    expect(html).toContain('Sauvegarde');
  });
});
