// Accueil : capsule interactive (inclinaison, parallaxe, rotation au glisser) et retour après téléchargement.
(function () {
  'use strict';

  var racine = document.documentElement;
  var calme = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- Capsule interactive (port du design d'origine) ---------- */
  var scene = document.querySelector('[data-scene]');
  if (scene) {
    var svg = scene.querySelector('svg');
    var plans = {
      etoiles: scene.querySelector('[data-plan="etoiles"]'),
      orbite: scene.querySelector('[data-plan="orbite"]'),
      capsule: scene.querySelector('[data-plan="capsule"]'),
    };
    var orbite = scene.querySelector('[data-orbite]');
    var capsule = scene.querySelector('[data-capsule]');
    var nx = 0, ny = 0, angle = -45, saisie = false, dernierX = 0, vitesse = 0, image = 0, elan = 0;

    var decale = function (k) {
      return 'translate(' + (nx * k).toFixed(1) + 'px, ' + (ny * k).toFixed(1) + 'px)';
    };

    var dessiner = function () {
      image = 0;
      if (!calme.matches) {
        svg.style.transform = 'rotateX(' + (-ny * 5).toFixed(2) + 'deg) rotateY(' + (nx * 7).toFixed(2) + 'deg)';
        plans.etoiles.style.transform = decale(-6);
        plans.orbite.style.transform = decale(8);
        plans.capsule.style.transform = decale(12);
      }
      orbite.setAttribute('transform', 'rotate(' + ((angle + 45) * 0.25).toFixed(2) + ' 600 290)');
      capsule.setAttribute('transform', 'translate(600 290) rotate(' + angle.toFixed(2) + ') scale(3.1) translate(-60 -24)');
    };
    var planifier = function () {
      if (!image) image = window.requestAnimationFrame(dessiner);
    };

    var lancer = function () {
      window.cancelAnimationFrame(elan);
      var pas = function () {
        if (saisie || Math.abs(vitesse) < 0.05) return;
        vitesse *= 0.97;
        angle += vitesse;
        dessiner();
        elan = window.requestAnimationFrame(pas);
      };
      elan = window.requestAnimationFrame(pas);
    };

    scene.addEventListener('pointermove', function (e) {
      var r = scene.getBoundingClientRect();
      nx = (e.clientX - r.left) / r.width - 0.5;
      ny = (e.clientY - r.top) / r.height - 0.5;
      if (saisie) {
        var d = e.clientX - dernierX;
        dernierX = e.clientX;
        vitesse = Math.max(-1.2, Math.min(1.2, d * 0.12));
        angle += d * 0.12;
      }
      planifier();
    });
    scene.addEventListener('pointerdown', function (e) {
      saisie = true;
      dernierX = e.clientX;
      vitesse = 0;
      window.cancelAnimationFrame(elan);
      if (scene.setPointerCapture) scene.setPointerCapture(e.pointerId);
      scene.classList.add('est-saisie');
    });
    var relacher = function () {
      if (!saisie) return;
      saisie = false;
      scene.classList.remove('est-saisie');
      lancer();
    };
    scene.addEventListener('pointerup', relacher);
    scene.addEventListener('pointercancel', relacher);
    scene.addEventListener('pointerleave', function () {
      if (saisie) return;
      nx = 0;
      ny = 0;
      planifier();
    });
  }

  /* ---------- Après un clic sur Télécharger ---------- */
  var statut = document.querySelector('[data-statut]');
  document.querySelectorAll('[data-cible]').forEach(function (lien) {
    lien.addEventListener('click', function () {
      var cible = lien.getAttribute('data-cible');
      if (statut && !lien.closest('.final')) statut.textContent = statut.getAttribute('data-' + cible);
      var libelle = lien.querySelector('.cta__libelle');
      if (libelle && statut) {
        var initial = libelle.textContent;
        libelle.textContent = statut.getAttribute('data-lance');
        window.setTimeout(function () { libelle.textContent = initial; }, 8000);
      }
    });
  });

  /* ---------- Avant / après : l'interrupteur range les fenêtres ---------- */
  var interrupteur = document.querySelector('[data-interrupteur]');
  var scenePlan = document.querySelector('[data-ap]');
  var legende = document.querySelector('[data-legende]');
  var lignes = document.querySelector('[data-ap-lignes]');
  if (interrupteur && scenePlan) {
    interrupteur.addEventListener('click', function () {
      var avec = interrupteur.getAttribute('aria-checked') !== 'true';
      var mode = avec ? 'avec' : 'sans';
      interrupteur.setAttribute('aria-checked', String(avec));
      scenePlan.setAttribute('data-mode', mode);
      if (lignes) lignes.setAttribute('data-mode-lignes', mode);
      if (legende) legende.textContent = legende.getAttribute('data-' + mode);
    });
  }

  /* ---------- Pour qui : onglets de profils (flèches, Début, Fin) ---------- */
  var onglets = Array.prototype.slice.call(document.querySelectorAll('[data-onglet]'));
  var panneaux = Array.prototype.slice.call(document.querySelectorAll('[data-panneau]'));
  var choisir = function (i, focus) {
    onglets.forEach(function (o, j) {
      var actif = i === j;
      o.setAttribute('aria-selected', String(actif));
      o.tabIndex = actif ? 0 : -1;
      panneaux[j].hidden = !actif;
    });
    if (focus) onglets[i].focus();
  };
  if (onglets.length) {
    choisir(0, false); // sans JavaScript, tous les profils restent visibles
    onglets.forEach(function (o, i) {
      o.addEventListener('click', function () { choisir(i, false); });
      o.addEventListener('keydown', function (e) {
        var n = onglets.length, cible = null;
        if (e.key === 'ArrowRight') cible = (i + 1) % n;
        else if (e.key === 'ArrowLeft') cible = (i - 1 + n) % n;
        else if (e.key === 'Home') cible = 0;
        else if (e.key === 'End') cible = n - 1;
        if (cible !== null) { e.preventDefault(); choisir(cible, true); }
      });
    });
  }

  /* ---------- Formulaire de contact : envoi sans recharger la page ---------- */
  var formulaire = document.querySelector('[data-contact]');
  if (formulaire && window.fetch && window.FormData) {
    var debut = formulaire.querySelector('[data-debut]');
    if (debut) debut.value = String(Date.now());
    var etat = formulaire.querySelector('[data-statut-contact]');
    var bouton = formulaire.querySelector('[data-envoyer]');
    var texteBouton = bouton.textContent;
    var dire = function (texte, type) {
      etat.textContent = texte;
      etat.setAttribute('data-type', type);
    };
    formulaire.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!formulaire.checkValidity()) { formulaire.reportValidity(); return; }
      bouton.disabled = true;
      bouton.textContent = formulaire.getAttribute('data-envoi');
      dire('', '');
      fetch(formulaire.action, { method: 'POST', body: new FormData(formulaire), headers: { Accept: 'application/json' } })
        .then(function (r) { return r.json().catch(function () { return { ok: false }; }); })
        .then(function (rep) {
          if (rep.ok) {
            formulaire.reset();
            formulaire.classList.add('est-envoye');
            dire(formulaire.getAttribute('data-ok'), 'ok');
          } else {
            var cle = rep.raison === 'champs' ? 'data-champs' : rep.raison === 'non-configure' ? 'data-non-configure' : 'data-erreur';
            dire(formulaire.getAttribute(cle), 'erreur');
          }
        })
        .catch(function () { dire(formulaire.getAttribute('data-erreur'), 'erreur'); })
        .then(function () { bouton.disabled = false; bouton.textContent = texteBouton; });
    });
  }

  /* ---------- En-tête : un filet apparaît dès qu'on défile ---------- */
  var entete = document.querySelector('.entete');
  if (entete) {
    var marquer = function () { entete.classList.toggle('est-defile', window.scrollY > 8); };
    marquer();
    window.addEventListener('scroll', marquer, { passive: true });
  }

  /* ---------- Maquettes animées (plan du jour, constellation, briefing) ---------- */
  // Sans JavaScript ou avec « réduire les animations », elles restent affichées, immobiles.
  if (!calme.matches && 'IntersectionObserver' in window) {
    var maquettes = document.querySelectorAll('[data-anime]');
    var joueur = new IntersectionObserver(function (entrees) {
      entrees.forEach(function (en) {
        if (!en.isIntersecting) return;
        en.target.classList.add('est-joue');
        joueur.unobserve(en.target);
      });
    }, { threshold: 0.3 });
    Array.prototype.forEach.call(maquettes, function (el) {
      el.classList.add('anime');
      joueur.observe(el);
    });
  }

  /* ---------- Apparitions douces au défilement ---------- */
  // Ajoutées seulement par JavaScript : sans lui (ou avec « réduire les animations »), tout reste visible.
  if (!calme.matches && 'IntersectionObserver' in window) {
    var cibles = document.querySelectorAll(
      '.bloc__titre, .surtitre--vert, .bloc__intro, .schema-cadre, .trois > li, .ap-tete .interrupteur, .ap-scene, .ap-legende, .ap-lignes > li, ' +
      '.profils__onglets, .profil__texte, .profil__orbite, .fonctions > li, .pilier__points > li, .maison > li, .aussi > li, .comparatif, .comparatif__phrase, .pile > li, .partage__image, .partage__liste, .partage__garanties > li, .pas > li, .signature, .local, .faq details, ' +
      '.final > *, .article > *, .reseaux > li, .formulaire .champ, .formulaire__pied'
    );
    var vue = new IntersectionObserver(function (entrees) {
      entrees.forEach(function (en) {
        if (!en.isIntersecting) return;
        en.target.classList.add('est-visible');
        vue.unobserve(en.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    var hauteur = window.innerHeight;
    Array.prototype.forEach.call(cibles, function (el) {
      // Déjà à l'écran au chargement : on n'y touche pas (l'entrée CSS du haut de page s'en charge).
      if (el.getBoundingClientRect().top < hauteur) return;
      // Décalage en cascade entre éléments frères (cartes, lignes, questions).
      var rang = Array.prototype.indexOf.call(el.parentNode.children, el);
      el.style.setProperty('--rang', String(Math.min(rang, 6)));
      el.classList.add('apparition');
      vue.observe(el);
    });
  }

  /* ---------- Mac à puce Intel : prévenir avant le téléchargement ---------- */
  if (racine.getAttribute('data-os') === 'mac') {
    try {
      var gl = document.createElement('canvas').getContext('webgl');
      if (gl) {
        var info = gl.getExtension('WEBGL_debug_renderer_info');
        var rendu = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
        if (/Intel|AMD|Radeon|NVIDIA/i.test(rendu) && !/Apple (M\d|GPU)/i.test(rendu)) {
          var alerte = document.querySelector('[data-intel]');
          if (alerte) alerte.hidden = false;
        }
        var perte = gl.getExtension('WEBGL_lose_context');
        if (perte) perte.loseContext();
      }
    } catch (erreur) {
      /* pas de WebGL : on ne dit rien plutôt que de se tromper */
    }
  }
})();
