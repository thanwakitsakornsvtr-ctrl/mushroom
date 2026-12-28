// สถานะผิดปกติ: ฐานข้อมูลใช้งานไม่ได้ — หน้าที่ไม่พึ่งข้อมูลสดต้องยังเปิดได้ และ /healthz ต้องบอกว่าไม่ healthy
const test = require('node:test');
const assert = require('node:assert/strict');
const runtime = require('./support/runtime')();

const app = require('../src/app');
const db = require('../src/shared/db');

let base;

test.before(async () => {
  base = await runtime.listen(app);
  db.close(); // จำลองฐานข้อมูลพัง/ไฟล์หาย หลังแอปเริ่มทำงานแล้ว
});

test.after(() => runtime.cleanup());

const get = async (path, headers = {}) => {
  const res = await fetch(base + path, { headers });
  return { res, body: await res.text() };
};

test('healthz answers 503 JSON when the database is unavailable', async () => {
  const { res, body } = await get('/healthz');
  assert.equal(res.status, 503);
  assert.match(res.headers.get('content-type'), /application\/json/);
  assert.deepEqual({ status: JSON.parse(body).status, db: JSON.parse(body).db }, { status: 'error', db: 'unavailable' });
});

test('the knowledge page still renders with a "no data" navbar while the database is down', async () => {
  const { res, body } = await get('/learn');
  assert.equal(res.status, 200);
  assert.match(body, /nav-status--nodata/);
});

test('the FAQ stays available while the database is down, when people need it most', async () => {
  const { res, body } = await get('/faq');
  assert.equal(res.status, 200);
  assert.match(body, /id="offline"/);
});

test('pages that need live data answer a friendly 500 page, APIs answer JSON 500 without leaking details', async () => {
  const page = await get('/', { accept: 'text/html' });
  assert.equal(page.res.status, 500);
  assert.match(page.body, /เกิดข้อผิดพลาดภายในระบบ/);
  assert.match(page.body, /โหลดหน้านี้ใหม่/);
  assert.doesNotMatch(page.body, /at .*\.js:\d+/);

  const api = await get('/api/sensors/history');
  assert.equal(api.res.status, 500);
  assert.deepEqual(JSON.parse(api.body), { error: 'Internal server error' });
});
