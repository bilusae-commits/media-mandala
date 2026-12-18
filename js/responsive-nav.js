(function () {
  'use strict';
  function setup() {
    document.querySelectorAll('header .nav, header#siteHeader .nav').forEach(function (nav) {
      var links = nav.querySelector('nav.links, nav.nav-menu');
      if (!links || nav.querySelector('.mandala-mobile-nav-toggle')) return;
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'mandala-mobile-nav-toggle';
      button.setAttribute('aria-label', 'Buka navigasi');
      button.setAttribute('aria-expanded', 'false');
      button.innerHTML = '<span></span><span></span><span></span>';
      if (!links.id) links.id = 'mandala-mobile-navigation';
      button.setAttribute('aria-controls', links.id);
      button.addEventListener('click', function () {
        var open = button.getAttribute('aria-expanded') !== 'true';
        button.setAttribute('aria-expanded', String(open));
        button.setAttribute('aria-label', open ? 'Tutup navigasi' : 'Buka navigasi');
        nav.classList.toggle('mandala-mobile-nav-open', open);
      });
      links.addEventListener('click', function (event) {
        if (event.target.closest('a')) {
          button.setAttribute('aria-expanded', 'false');
          button.setAttribute('aria-label', 'Buka navigasi');
          nav.classList.remove('mandala-mobile-nav-open');
        }
      });
      document.addEventListener('keydown', function (event) {
        if (event.key === 'Escape') {
          button.setAttribute('aria-expanded', 'false');
          button.setAttribute('aria-label', 'Buka navigasi');
          nav.classList.remove('mandala-mobile-nav-open');
        }
      });
      window.addEventListener('resize', function () {
        if (window.innerWidth > 1050) {
          button.setAttribute('aria-expanded', 'false');
          button.setAttribute('aria-label', 'Buka navigasi');
          nav.classList.remove('mandala-mobile-nav-open');
        }
      }, { passive: true });
      nav.appendChild(button);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', setup);
  else setup();
})();