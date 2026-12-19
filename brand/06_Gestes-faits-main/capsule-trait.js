/* CAPSULE V2 · gestes faits main
   Petite aide autour de rough.js (licence MIT, fichier rough.min.js à côté).
   Mêmes réglages partout, graine fixe : un dessin ne bouge jamais entre deux affichages.

   Utilisation :
     <script src="rough.min.js"></script>
     <script src="capsule-trait.js"></script>
     CapsuleTrait.cadre(element)                    // cadre plein noir
     CapsuleTrait.cadre(element, { pointilles: true }) // encadré à remplir
     const rc = CapsuleTrait.dessin(svgElement)     // pour dessiner un schéma
*/
(function () {
  var REGLAGES = { roughness: 1.3, bowing: 1.1, strokeWidth: 1.6, stroke: '#0B0D0C', seed: 7, hachureGap: 5 };
  var COULEURS = { noir: '#0B0D0C', vert: '#B8FF3C', hachure: '#C9CDC9', crayon: '#3D7A00' };
  function opts(o) { var r = {}, k; for (k in REGLAGES) r[k] = REGLAGES[k]; for (k in (o || {})) r[k] = o[k]; return r; }
  var NS = 'http://www.w3.org/2000/svg';
  function cadre(el, o) {
    o = o || {};
    var old = el.querySelector(':scope > svg.cp-line'); if (old) old.remove();
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'cp-line'); svg.setAttribute('viewBox', '0 0 400 200');
    svg.setAttribute('preserveAspectRatio', 'none'); svg.setAttribute('aria-hidden', 'true');
    var gen = window.rough.generator();
    var shape = gen.rectangle(3, 3, 394, 194, { roughness: 1.1, bowing: .8, seed: o.pointilles ? 5 : 3, strokeWidth: o.pointilles ? 1.3 : 1.7, stroke: 'currentColor' });
    gen.toPaths(shape).forEach(function (p) {
      var path = document.createElementNS(NS, 'path');
      path.setAttribute('d', p.d); path.setAttribute('fill', 'none'); path.setAttribute('stroke', 'currentColor');
      path.setAttribute('stroke-width', p.strokeWidth); path.setAttribute('vector-effect', 'non-scaling-stroke');
      if (o.pointilles) path.setAttribute('stroke-dasharray', '7 5');
      svg.appendChild(path);
    });
    el.classList.add(o.pointilles ? 'cp-frame-dash' : 'cp-frame');
    el.prepend(svg);
    return svg;
  }
  function dessin(svg) {
    svg.setAttribute('aria-hidden', 'true');
    var rc = window.rough.svg(svg);
    return {
      couleurs: COULEURS,
      opts: opts,
      ajouter: function (node) { svg.appendChild(node); return node; },
      rc: rc
    };
  }
  window.CapsuleTrait = { reglages: REGLAGES, couleurs: COULEURS, opts: opts, cadre: cadre, dessin: dessin };
})();
