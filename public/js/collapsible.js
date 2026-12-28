(function () {
  'use strict';

  function bindCollapsible(details, reducedMotion) {
    if (details.dataset.collapsibleReady === 'true') return;
    details.dataset.collapsibleReady = 'true';

    var summary = details.querySelector('.research__summary');
    var body = details.querySelector('.research__body');
    if (!summary || !body) return;

    var state = { anim: null };
    var canAnimate = !reducedMotion && typeof body.animate === 'function';

    summary.addEventListener('click', function (e) {
      e.preventDefault();
      if (state.anim) state.anim.cancel();

      if (details.open) {
        closePanel(details, body, canAnimate, state);
      } else {
        openPanel(details, body, canAnimate, state);
      }
    });
  }

  function openPanel(details, body, canAnimate, state) {
    details.open = true;
    details.classList.remove('is-closing');
    details.dispatchEvent(new CustomEvent('panel:opened', { bubbles: true }));
    if (!canAnimate) return;

    var endH = body.offsetHeight;
    body.style.overflow = 'hidden';
    state.anim = body.animate(
      [{ height: '0px', opacity: 0 }, { height: endH + 'px', opacity: 1 }],
      { duration: 240, easing: 'cubic-bezier(0.4, 0, 0.2, 1)' }
    );
    state.anim.onfinish = state.anim.oncancel = function () {
      body.style.overflow = '';
      state.anim = null;
      details.dispatchEvent(new CustomEvent('panel:opened', { bubbles: true }));
    };
  }

  function closePanel(details, body, canAnimate, state) {
    details.classList.add('is-closing');
    if (!canAnimate) {
      details.open = false;
      details.classList.remove('is-closing');
      return;
    }

    var startH = body.offsetHeight;
    body.style.overflow = 'hidden';
    state.anim = body.animate(
      [{ height: startH + 'px', opacity: 1 }, { height: '0px', opacity: 0 }],
      { duration: 200, easing: 'cubic-bezier(0.4, 0, 0.2, 1)' }
    );
    state.anim.onfinish = function () {
      details.open = false;
      details.classList.remove('is-closing');
      body.style.overflow = '';
      state.anim = null;
    };
    state.anim.oncancel = function () {
      details.classList.remove('is-closing');
      body.style.overflow = '';
      state.anim = null;
    };
  }

  // ลิงก์ที่ชี้มาที่กล่อง (เช่น /faq#offline) ต้องเห็นคำตอบทันที ไม่ใช่กล่องที่ยังพับอยู่
  function openLinkedPanel() {
    var target = document.getElementById(location.hash.slice(1));
    if (!target || !target.matches('details.collapsible-panel')) return;
    target.open = true;
    target.scrollIntoView();
  }

  function initCollapsibles() {
    var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.querySelectorAll('details.collapsible-panel').forEach(function (details) {
      bindCollapsible(details, reducedMotion);
    });
    openLinkedPanel();
    window.addEventListener('hashchange', openLinkedPanel);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initCollapsibles);
  } else {
    initCollapsibles();
  }
})();
