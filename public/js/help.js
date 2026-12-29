/* หน้าถาม-ตอบ — การสลับหัวข้อทำด้วย CSS :target อยู่แล้ว ไฟล์นี้แค่เสริม:
   ไฮไลต์หัวข้อที่เปิดอยู่ ย้ายโฟกัสไปที่คำตอบ และให้ปุ่มย้อนคืนตำแหน่งเดิมในรายการ */
(function () {
  'use strict';

  var rows = document.querySelectorAll('.help-row');
  var wide = window.matchMedia('(min-width: 768px)');
  var openedFromList = false;

  function targetTopic() {
    var el = document.getElementById(location.hash.slice(1));
    return el && el.classList.contains('help-topic') ? el : null;
  }

  function markCurrent() {
    // จอกว้างที่ยังไม่ได้เลือก CSS แสดงหัวข้อแรก รายการจึงต้องไฮไลต์ข้อแรกด้วย
    var topic = targetTopic() || (wide.matches ? document.querySelector('.help-topic') : null);
    rows.forEach(function (row) {
      if (topic && row.hash === '#' + topic.id) row.setAttribute('aria-current', 'true');
      else row.removeAttribute('aria-current');
    });
  }

  document.addEventListener('click', function (event) {
    var link = event.target.closest('a[href^="#"]');
    if (!link) return;
    if (link.classList.contains('help-back') && openedFromList) {
      event.preventDefault();
      history.back();
    }
    openedFromList = link.classList.contains('help-row');
  });

  window.addEventListener('hashchange', function () {
    markCurrent();
    var topic = targetTopic();
    if (topic) topic.focus({ preventScroll: true });
  });
  wide.addEventListener('change', markCurrent);
  markCurrent();
})();
