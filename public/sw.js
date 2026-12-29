/* Service Worker — หน้าแจ้งปัญหาเมื่อเปิดเว็บไม่ได้
 *
 * เก็บลงเครื่องแค่ /offline.html หน้าเดียว ไม่แคชข้อมูลโรงเรือน ทุกหน้ายังเรนเดอร์จาก server (SSR)
 * เปิดหน้าไม่สำเร็จแยกเป็นสองกรณี:
 *   internet — เครื่องนี้ออกอินเทอร์เน็ตไม่ได้
 *   server   — อินเทอร์เน็ตใช้ได้ แต่ server ของเราไม่ตอบ หรือ proxy ตอบ 502 ขึ้นไป
 */
'use strict';

var CACHE = 'offline-page';
var OFFLINE_URL = '/offline.html';
var NAVIGATE_TIMEOUT_MS = 20000; // เน็ตในสวนช้า — รอนานพอก่อนตัดสินว่าเปิดไม่ได้
var PROBE_TIMEOUT_MS = 5000;
// ปลายทางนอกระบบ ใช้ตอบคำถามเดียวว่า "ออกอินเทอร์เน็ตได้ไหม" เรียกเฉพาะตอนเปิดหน้าไม่สำเร็จ
// (ต้องมีใน connect-src ของ CSP ใน src/app.js)
var PROBE_URL = 'https://www.gstatic.com/generate_204';

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE)
      .then(function (cache) { return cache.add(new Request(OFFLINE_URL, { cache: 'reload' })); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(self.clients.claim());
});

function fetchWithTimeout(input, init, ms) {
  var controller = new AbortController();
  var timer = setTimeout(function () { controller.abort(); }, ms);
  return fetch(input, Object.assign({}, init, { signal: controller.signal }))
    .finally(function () { clearTimeout(timer); });
}

function diagnose() {
  if (self.navigator.onLine === false) return Promise.resolve('internet');
  return fetchWithTimeout(PROBE_URL, { mode: 'no-cors', cache: 'no-store' }, PROBE_TIMEOUT_MS)
    .then(function () { return 'server'; })
    .catch(function () { return 'internet'; });
}

function problemPage(reason) {
  return caches.match(OFFLINE_URL)
    .then(function (cached) { return cached.text(); })
    .then(function (html) {
      var checkedAt = new Date().toLocaleTimeString('th-TH', { hour12: false });
      return new Response(
        html.replace('data-reason="internet"', 'data-reason="' + reason + '"').replace('<!--checked-at-->', 'ตรวจล่าสุด ' + checkedAt),
        {
          status: 503,
          headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' },
        }
      );
    });
}

self.addEventListener('fetch', function (event) {
  var request = event.request;
  // จัดการเฉพาะการเปิดหน้า — ไฟล์ประกอบ, API และ SSE ปล่อยผ่านตามปกติ
  if (request.mode !== 'navigate') return;
  var path = new URL(request.url).pathname;
  if (path.indexOf('/api/') === 0 || path === '/healthz') return;

  event.respondWith(
    fetchWithTimeout(request, {}, NAVIGATE_TIMEOUT_MS)
      .then(function (response) {
        // 502/503/504 มาจาก proxy ตอนตัวแอปล่ม ส่วน 500 แอปยังอยู่และมีหน้า error ของตัวเอง
        return response.status >= 502 ? problemPage('server') : response;
      })
      .catch(function () { return diagnose().then(problemPage); })
  );
});
