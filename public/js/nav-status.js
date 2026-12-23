/* สถานะการเชื่อมต่อบน navbar — ใช้ร่วมทุกหน้า
 *
 * - นับ "x นาทีที่แล้ว" ใหม่ทุก 15 วิ และสลับเป็น "ขาดการติดต่อ" เองเมื่อ ESP32 เงียบเกิน
 *   data-offline-seconds (ค่าเดียวกับ DEVICE_OFFLINE_SECONDS ฝั่ง server)
 * - หน้าที่มีช่องทางสดของตัวเอง (dashboard / monitoring) เรียก NavStatus.useExternalFeed()
 *   แล้วส่งค่าเข้ามาผ่าน NavStatus.update() — ไม่เปิด SSE ซ้ำ
 * - หน้าอื่น (เช่น /learn) ถาม /api/sensors/latest ทุก 30 วิ ตอนแท็บเปิดอยู่เท่านั้น
 */
(function () {
  'use strict';

  var TICK_MS = 15000;
  var POLL_MS = 30000;

  var root = document.getElementById('nav-status');
  var externalFeed = false;
  var state = {
    lastReadingAt: null,
    connected: true,
  };
  var offlineSeconds = 60;
  var clockOffset = 0;

  if (root) {
    state.lastReadingAt = root.dataset.lastReading || null;
    offlineSeconds = Number(root.dataset.offlineSeconds) || 60;
    var serverNowMs = Number(root.dataset.serverNow);
    if (serverNowMs) clockOffset = serverNowMs - Date.now();
  }

  function now() { return Date.now() + clockOffset; }

  function currentState() {
    if (!state.connected) return 'offline';
    if (!state.lastReadingAt) return 'nodata';
    var ageSeconds = (now() - new Date(state.lastReadingAt).getTime()) / 1000;
    return ageSeconds <= offlineSeconds ? 'online' : 'offline';
  }

  function render() {
    if (!root || !window.Labels) return;
    var Labels = window.Labels;
    var s = currentState();
    var dot = document.getElementById('connection-dot');
    var label = document.getElementById('connection-label');
    var time = document.getElementById('nav-last-updated');

    root.className = 'nav-status nav-status--' + s;
    if (dot) {
      dot.classList.toggle('status-dot--online', s === 'online');
      dot.classList.toggle('status-dot--offline', s === 'offline');
      dot.classList.toggle('status-dot--nodata', s === 'nodata');
    }
    var text = Labels.connection({
      hasData: !!state.lastReadingAt,
      online: s === 'online',
      connected: state.connected,
    });
    // อัปเดตเฉพาะตอนข้อความเปลี่ยน — label เป็น aria-live ไม่ให้ screen reader อ่านซ้ำทุก 15 วิ
    if (label && label.textContent !== text) label.textContent = text;
    if (time) {
      if (state.lastReadingAt) {
        time.hidden = false;
        var longEl = time.querySelector('.nav-status__time-long');
        var shortEl = time.querySelector('.nav-status__time-short');
        if (longEl) longEl.textContent = Labels.relativeTime(state.lastReadingAt, now());
        if (shortEl) shortEl.textContent = Labels.relativeTimeShort(state.lastReadingAt, now());
        time.dateTime = state.lastReadingAt;
        time.title = 'อัปเดตล่าสุด ' + Labels.fullTime(state.lastReadingAt);
      } else {
        time.hidden = true;
      }
    }
  }

  function poll() {
    if (document.hidden || typeof fetch !== 'function') return;
    fetch('/api/sensors/latest', { cache: 'no-store' })
      .then(function (response) {
        if (response.status === 204 || response.status === 404) return { createdAt: null };
        return response.ok ? response.json() : null;
      })
      .then(function (reading) {
        state.connected = !!reading;
        if (reading && reading.createdAt) state.lastReadingAt = reading.createdAt;
        render();
      })
      .catch(function () {
        state.connected = false;
        render();
      });
  }

  window.NavStatus = {
    /* หน้าที่รับข้อมูลสดเองเรียกก่อน DOMContentLoaded เพื่อปิดการถามซ้ำ */
    useExternalFeed: function () { externalFeed = true; },
    /* { lastReadingAt?: ISO string, connected?: boolean } */
    update: function (patch) {
      if (!patch) return;
      if (patch.lastReadingAt) state.lastReadingAt = patch.lastReadingAt;
      if (typeof patch.connected === 'boolean') state.connected = patch.connected;
      render();
    },
  };

  document.addEventListener('DOMContentLoaded', function () {
    render();
    setInterval(render, TICK_MS);
    if (externalFeed) return;
    setInterval(poll, POLL_MS);
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) poll();
    });
  });
})();
