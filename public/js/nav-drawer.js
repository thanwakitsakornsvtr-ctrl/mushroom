/* เมนูมือถือ (drawer สไลด์จากขวา ทับแถบบนทั้งหมด) + เงาใต้ header เมื่อเลื่อนหน้า
 *
 * - < 768px: nav เป็น drawer; ปิดได้ 4 ทาง = ปุ่ม X ใน drawer, backdrop, Esc, กดลิงก์เมนู
 * - ≥ 768px: nav เป็น rail ซ้าย / แถบบน → รีเซ็ตสถานะ drawer ทิ้งทั้งหมด
 * - ตอนเปิด: ล็อกการเลื่อนหน้า + inert เนื้อหาด้านหลัง; ตอนปิด: คืนโฟกัสให้ปุ่ม toggle
 */
(function () {
  'use strict';

  var header = document.querySelector('.site-header');
  var toggle = document.getElementById('nav-toggle');
  var nav = document.getElementById('site-nav');
  var backdrop = document.getElementById('nav-backdrop');
  var closeBtn = document.getElementById('nav-close');
  if (!header || !toggle || !nav || !backdrop || !closeBtn) return;

  var mobile = window.matchMedia('(max-width: 767px)');
  var behind = document.querySelectorAll('.page, .site-footer');
  var isOpen = false;

  function setBehindInert(on) {
    Array.prototype.forEach.call(behind, function (el) { el.inert = on; });
  }

  function apply(open, restoreFocus) {
    isOpen = open;
    document.documentElement.classList.toggle('nav-open', open);
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    toggle.setAttribute('aria-label', open ? 'ปิดเมนู' : 'เปิดเมนู');
    nav.inert = mobile.matches && !open;
    setBehindInert(open);
    if (open) {
      var first = nav.querySelector('a.site-nav__link');
      if (first) first.focus({ preventScroll: true });
    } else if (restoreFocus) {
      toggle.focus({ preventScroll: true });
    }
  }

  toggle.addEventListener('click', function () { apply(!isOpen, true); });
  closeBtn.addEventListener('click', function () { apply(false, true); });
  backdrop.addEventListener('click', function () { apply(false, true); });
  nav.addEventListener('click', function (e) {
    if (e.target.closest('a')) apply(false, false);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && isOpen) apply(false, true);
  });
  // เปลี่ยน breakpoint (หมุนจอ/ย่อขยายหน้าต่าง): รีเซ็ต ไม่ให้ drawer หรือ scroll lock ค้าง
  function onBreakpoint() { apply(false, false); }
  if (mobile.addEventListener) mobile.addEventListener('change', onBreakpoint);
  else mobile.addListener(onBreakpoint);
  window.addEventListener('pageshow', function (e) { if (e.persisted) apply(false, false); });
  apply(false, false);

  // เงาบางๆ ใต้ header เมื่อเนื้อหาเลื่อนลอดใต้แถบ (บอกว่าแถบลอยอยู่เหนือเนื้อหา)
  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      header.classList.toggle('is-scrolled', window.scrollY > 4);
      ticking = false;
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
})();
