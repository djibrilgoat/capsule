// Site : bouton de téléchargement, pile de valeur, formulaire du guide, barre du bas, onglets, contact, apparitions.
(function () {
  'use strict';

  var racine = document.documentElement;
  var calme = window.matchMedia('(prefers-reduced-motion: reduce)');
  racine.classList.add('js'); // les bulles « ? » de la pile ne se replient qu'avec JavaScript

  /* ---------- Après un clic sur Télécharger ---------- */
  var statut = document.querySelector('[data-statut]');
  document.querySelectorAll('[data-cible]').forEach(function (lien) {
    lien.addEventListener('click', function () {
      var cible = lien.getAttribute('data-cible');
      if (statut && !lien.closest('.fin, .barre')) statut.textContent = statut.getAttribute('data-' + cible);
      var libelle = lien.querySelector('.cta__libelle');
      if (libelle && statut) {
        var initial = libelle.textContent;
        libelle.textContent = statut.getAttribute('data-lance');
        window.setTimeout(function () { libelle.textContent = initial; }, 8000);
      }
    });
  });

  /* ---------- Pile : les bulles « D'où vient ce montant » ---------- */
  // Sans JavaScript, chaque justification reste affichée sous sa ligne.
  var questions = Array.prototype.slice.call(document.querySelectorAll('[data-pourquoi]'));
  var fermerBulles = function (sauf) {
    questions.forEach(function (q) {
      if (q === sauf) return;
      q.setAttribute('aria-expanded', 'false');
      var b = document.getElementById(q.getAttribute('aria-controls'));
      if (b) b.classList.remove('est-ouverte');
    });
  };
  questions.forEach(function (q) {
    q.addEventListener('click', function (e) {
      e.stopPropagation();
      var ouvert = q.getAttribute('aria-expanded') === 'true';
      fermerBulles(q);
      q.setAttribute('aria-expanded', String(!ouvert));
      var b = document.getElementById(q.getAttribute('aria-controls'));
      if (b) b.classList.toggle('est-ouverte', !ouvert);
    });
  });
  if (questions.length) {
    document.addEventListener('click', function (e) {
      if (!e.target.closest('.pile-v2__pop')) fermerBulles(null);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      var ouverte = questions.filter(function (q) { return q.getAttribute('aria-expanded') === 'true'; })[0];
      fermerBulles(null);
      if (ouverte) ouverte.focus();
    });
  }

  /* ---------- Guide offert : envoi sans recharger, puis page merci ---------- */
  // Sans JavaScript, le formulaire part en POST classique et la fonction redirige.
  var guide = document.querySelector('[data-guide]');
  if (guide && window.fetch && window.FormData) {
    var debutGuide = guide.querySelector('[data-debut]');
    if (debutGuide) debutGuide.value = String(Date.now());
    var boutonGuide = guide.querySelector('[data-guide-bouton]');
    var etatGuide = guide.querySelector('[data-guide-statut]');
    var texteGuide = boutonGuide.textContent;
    guide.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!guide.checkValidity()) { guide.reportValidity(); return; }
      boutonGuide.disabled = true;
      boutonGuide.textContent = guide.getAttribute('data-envoi');
      etatGuide.textContent = '';
      fetch(guide.action, { method: 'POST', body: new FormData(guide), headers: { Accept: 'application/json' } })
        .then(function (r) { return r.json().catch(function () { return { ok: false }; }); })
        .then(function (rep) {
          if (rep.page) { window.location.href = rep.page; return; }
          throw new Error('envoi');
        })
        .catch(function () {
          etatGuide.textContent = guide.getAttribute('data-erreur');
          boutonGuide.disabled = false;
          boutonGuide.textContent = texteGuide;
        });
    });
  }

  /* ---------- Barre du bas : après le héros, jusqu'à la section finale ---------- */
  var barre = document.querySelector('[data-barre]');
  var heros = document.getElementById('heros');
  var fin = document.getElementById('final');
  if (barre && heros && fin && 'IntersectionObserver' in window) {
    var herosVu = true, finVue = false;
    var majBarre = function () { barre.hidden = herosVu || finVue; };
    new IntersectionObserver(function (e) { herosVu = e[e.length - 1].isIntersecting; majBarre(); }).observe(heros);
    new IntersectionObserver(function (e) { finVue = e[e.length - 1].isIntersecting; majBarre(); }).observe(fin);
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
      '.bloc__titre, .surtitre--vert, .bloc__intro, .trois > li, .cycle > li, .garanties > li, .pile-v2 > li, .aussi-v2 > li, .faq-v2 details, .pq > div, .duo, .dessin-grand, ' +
      '.profils__onglets, .profil__texte, .profil__orbite, .fonctions > li, .pilier__points > li, .maison > li, .aussi > li, .comparatif, .comparatif__phrase, .partage__image, .partage__liste, .partage__garanties > li, .pas > li, .signature, .local, .faq details, ' +
      '.article > *, .reseaux > li, .formulaire .champ, .formulaire__pied'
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
