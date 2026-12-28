/* ตอบสนองทันทีเมื่อกดไปหน้าอื่นในเว็บ — เน็ตในสวนช้า กดแล้วเงียบจะทำให้คนกดซ้ำ
 *
 * - ใส่ class is-navigating (html) และ is-pending (ลิงก์ที่กด) ให้ CSS แสดงสถานะ
 *   แถบความคืบหน้าขึ้นหลัง 150ms จึงไม่กะพริบเมื่อหน้าเปิดเร็ว
 * - การเปลี่ยนภาพระหว่างหน้าเป็น CSS ล้วน (::view-transition ใน style.css)
 *   เบราว์เซอร์ที่ไม่รองรับจะเปลี่ยนหน้าแบบปกติ
 */
(function () {
  'use strict';

  var GIVE_UP_MS = 15000;   // ผู้ใช้กดหยุดโหลด: ไม่มี event บอก จึงล้างสถานะเองไม่ให้แถบค้าง
  var root = document.documentElement;
  var pendingLink = null;
  var giveUpTimer = null;

  function clearPending() {
    clearTimeout(giveUpTimer);
    root.classList.remove('is-navigating');
    if (pendingLink) pendingLink.classList.remove('is-pending');
    pendingLink = null;
  }

  function opensAnotherPage(event, link) {
    var plainClick = event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
    if (!plainClick || event.defaultPrevented) return false;
    if (link.target || link.hasAttribute('download') || link.origin !== location.origin) return false;
    var sameDocument = link.pathname === location.pathname && link.search === location.search;
    return !(sameDocument && link.hash);
  }

  document.addEventListener('click', function (event) {
    var link = event.target.closest('a[href]');
    if (!link || !opensAnotherPage(event, link)) return;
    clearPending();
    pendingLink = link;
    link.classList.add('is-pending');
    root.classList.add('is-navigating');
    giveUpTimer = setTimeout(clearPending, GIVE_UP_MS);
  });
  window.addEventListener('pagehide', clearPending);   // กดย้อนกลับมาแล้วต้องไม่เห็นสถานะค้าง
})();
