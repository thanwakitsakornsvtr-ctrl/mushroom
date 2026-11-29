(function () {
  'use strict';

  function initCollapsibles() {
    var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    document.querySelectorAll('details.collapsible-panel').forEach(function (details) {
      if (details.dataset.collapsibleReady === 'true') return;
      details.dataset.collapsibleReady = 'true';

      var summary = details.querySelector('.research__summary');
      var body = details.querySelector('.research__body');
      if (!summary || !body) return;
      var anim = null;

      summary.addEventListener('click', function (e) {
        e.preventDefault();
        if (anim) anim.cancel();

        var isOpen = details.open;
        if (!isOpen) {
          /* กางลง (Slide Down) */
          details.open = true;
          details.classList.remove('is-closing');
          details.dispatchEvent(new CustomEvent('panel:opened', { bubbles: true }));

          var endH = body.offsetHeight;
          if (!reducedMotion && typeof body.animate === 'function') {
            body.style.overflow = 'hidden';
            anim = body.animate(
              [
                { height: '0px', opacity: 0 },
                { height: endH + 'px', opacity: 1 }
              ],
              { duration: 240, easing: 'cubic-bezier(0.4, 0, 0.2, 1)' }
            );
            anim.onfinish = anim.oncancel = function () {
              body.style.overflow = '';
              anim = null;
              details.dispatchEvent(new CustomEvent('panel:opened', { bubbles: true }));
            };
          }
        } else {
          /* พับเก็บ (Slide Up) */
          var startH = body.offsetHeight;
          details.classList.add('is-closing');
          if (!reducedMotion && typeof body.animate === 'function') {
            body.style.overflow = 'hidden';
            anim = body.animate(
              [
                { height: startH + 'px', opacity: 1 },
                { height: '0px', opacity: 0 }
              ],
              { duration: 200, easing: 'cubic-bezier(0.4, 0, 0.2, 1)' }
            );
            anim.onfinish = function () {
              details.open = false;
              details.classList.remove('is-closing');
              body.style.overflow = '';
              anim = null;
            };
            anim.oncancel = function () {
              details.classList.remove('is-closing');
              body.style.overflow = '';
              anim = null;
            };
          } else {
            details.open = false;
            details.classList.remove('is-closing');
          }
        }
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initCollapsibles);
  } else {
    initCollapsibles();
  }
})();
