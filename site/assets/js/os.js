// Détecte le système avant l'affichage, pour montrer le bon bouton sans clignotement.
// Rien n'est enregistré ni envoyé : l'information reste dans le navigateur.
(function () {
  var nav = window.navigator;
  var ua = nav.userAgent || '';
  var plateforme = (nav.userAgentData && nav.userAgentData.platform) || nav.platform || '';
  var tactile = nav.maxTouchPoints > 1;
  var os = 'windows';

  if (/Android|iPhone|iPad|iPod/i.test(ua) || (nav.userAgentData && nav.userAgentData.mobile) || (/Mac/i.test(plateforme) && tactile)) {
    os = 'mobile'; // iPad récent : se présente comme un Mac, mais tactile
  } else if (/Mac/i.test(plateforme) || /Macintosh|Mac OS X/.test(ua)) {
    os = 'mac';
  } else if (/Win/i.test(plateforme) || /Windows/.test(ua)) {
    os = 'windows';
  } else if (/Linux|X11|CrOS/i.test(plateforme + ' ' + ua)) {
    os = 'linux';
  }

  document.documentElement.setAttribute('data-os', os);
})();
