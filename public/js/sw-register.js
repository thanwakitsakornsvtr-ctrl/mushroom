/* ลงทะเบียน /sw.js — ?v= เปลี่ยนทุกครั้งที่ server เริ่มใหม่ หน้าแจ้งปัญหาที่เก็บไว้จึงอัปเดตตาม */
(function () {
  'use strict';
  if (!('serviceWorker' in navigator)) return;
  var version = document.currentScript.dataset.version;
  window.addEventListener('load', function () {
    navigator.serviceWorker.register('/sw.js?v=' + version).catch(function (err) {
      console.warn('service worker registration failed', err);
    });
  });
})();
