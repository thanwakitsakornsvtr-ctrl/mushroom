const test = require('node:test');
const assert = require('node:assert/strict');
const runtime = require('./support/runtime')();
const app = require('../src/app');
const db = require('../src/shared/db');

let base;
const reading = { deviceId: 'greenhouse-01', co2: 800, temperature: 27.5, humidity: 85 };
const decision = {
  situation: 'MISTING', reasons: ['humidity_low'], targets: { mister: 'on' },
  changed: { mister: true }, outcomes: { mister: { applied: true } },
};

test.before(async () => {
  base = await runtime.listen(app);
});
test.beforeEach(() => {
  for (const table of ['readings', 'control_decisions', 'actuator_events', 'plug_status']) db.exec(`DELETE FROM ${table}`);
});
test.after(() => runtime.cleanup());

async function request(path, body, key = 'test-only-key') {
  const options = body === undefined ? {} : {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(key === null ? {} : { 'x-api-key': key }) },
    body: JSON.stringify(body),
  };
  const response = await fetch(base + path, options);
  return { status: response.status, body: await response.json() };
}

test('empty APIs retain their existing response shapes', async () => {
  const empty = await fetch(base + '/api/sensors/latest');
  assert.equal(empty.status, 204, 'no readings yet is not an error');
  assert.equal(await empty.text(), '');
  assert.deepEqual((await request('/api/sensors/history')).body, { hours: 24, limit: 2000, truncated: false, readings: [] });
  assert.deepEqual((await request('/api/system/decisions')).body, { hours: 24, decisions: [] });
  assert.deepEqual((await request('/api/system/actuators')).body, { actuators: [] });
  const { body } = await request('/api/system/plugs');
  assert.deepEqual(body.plugs.map((p) => p.state), ['unknown']);
});

test('all device write endpoints reject missing, wrong and multibyte API keys', async () => {
  for (const path of ['/api/sensors/readings', '/api/system/decisions', '/api/system/plugs']) {
    for (const key of [null, 'wrong', 'é'.repeat(13)]) {
      const result = await request(path, {}, key);
      assert.equal(result.status, 401);
      assert.equal(result.body.error, 'Unauthorized: missing or invalid X-API-Key');
    }
  }
});

test('invalid device payloads return validation errors without writing any rows', async () => {
  for (const path of ['/api/sensors/readings', '/api/system/decisions', '/api/system/plugs']) {
    const result = await request(path, {});
    assert.equal(result.status, 400);
    assert.equal(result.body.error, 'Invalid payload');
    assert.ok(result.body.details.fieldErrors);
  }
  for (const table of ['readings', 'control_decisions', 'actuator_events', 'plug_status']) {
    assert.equal(db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get().n, 0);
  }
});

test('unknown API paths answer JSON 404 even for clients that accept anything', async () => {
  const response = await fetch(`${base}/api/does-not-exist`, { headers: { accept: '*/*' } });
  assert.equal(response.status, 404);
  assert.deepEqual(await response.json(), { error: 'Not found' });
});

test('reading ingest, latest and history preserve values, classifications and device defaults', async () => {
  const created = await request('/api/sensors/readings', reading);
  assert.equal(created.status, 201);
  assert.equal(created.body.deviceId, reading.deviceId);
  assert.equal(created.body.temperature, 27.5);
  assert.deepEqual(created.body.status, { co2: 'normal', temperature: 'normal', humidity: 'normal' });
  const latest = await request('/api/sensors/latest');
  assert.deepEqual(latest.body, { ...created.body, online: true, deviceOfflineSeconds: 60 });
  const history = await request('/api/sensors/history?hours=24');
  assert.deepEqual(history.body.readings, [created.body]);
  const defaultDevice = await request('/api/sensors/readings', { co2: 1600, temperature: 31, humidity: 79 });
  assert.equal(defaultDevice.body.deviceId, 'esp32-scd40-01');
  assert.deepEqual(defaultDevice.body.status, { co2: 'high', temperature: 'high', humidity: 'low' });
  assert.equal(defaultDevice.body.sht40Temperature, null);
  assert.equal(defaultDevice.body.sht40Humidity, null);
  const withSht40 = await request('/api/sensors/readings', {
    ...reading, sht40Temperature: 26.3, sht40Humidity: 88.7,
  });
  assert.equal(withSht40.status, 201);
  assert.equal(withSht40.body.sht40Temperature, 26.3);
  assert.equal(withSht40.body.sht40Humidity, 88.7);
  assert.deepEqual(withSht40.body.sht40Status, { temperature: 'normal', humidity: 'normal' });
});

test('history and decision queries keep their default and clamped time ranges', async () => {
  for (const path of ['/api/sensors/history', '/api/system/decisions']) {
    for (const [input, expected] of [['-2', 1], ['999', 168], ['0', 24], ['invalid', 24], ['12', 12]]) {
      assert.equal((await request(`${path}?hours=${input}`)).body.hours, expected);
    }
  }
});

test('decision reports persist targets and only record changed actuator outcomes', async () => {
  assert.deepEqual(await request('/api/system/decisions', decision), { status: 202, body: { status: 'recorded' } });
  const saved = (await request('/api/system/decisions')).body.decisions[0];
  assert.equal(saved.mode, 'live');
  assert.equal(saved.situation, 'MISTING');
  assert.deepEqual(saved.reasons, ['humidity_low']);
  assert.equal(saved.misterTarget, 'on');
  assert.equal(saved.smoothed, null);
  const actuators = (await request('/api/system/actuators')).body.actuators;
  assert.equal(actuators.length, 1);
  assert.equal(actuators[0].device, 'mister');
  assert.equal(actuators[0].online, true);
  assert.equal(actuators[0].errorCode, null);
});

test('missing actuator outcomes preserve the apply_failed fallback', async () => {
  const input = { ...decision, changed: { mister: true }, outcomes: {} };
  assert.equal((await request('/api/system/decisions', input)).status, 202);
  const [actuator] = (await request('/api/system/actuators')).body.actuators;
  assert.equal(actuator.device, 'mister');
  assert.equal(actuator.online, false);
  assert.equal(actuator.errorCode, 'apply_failed');
  assert.equal(actuator.errorMessage, 'missing_outcome');
});

test('plug reports persist mister device state and appear on the dashboard', async () => {
  const payload = { mister: { state: 'on', reachable: true } };
  const result = await request('/api/system/plugs', payload);
  assert.equal(result.status, 202);
  assert.equal(result.body.plugs.length, 1);
  assert.equal(result.body.plugs[0].device, 'mister');
  assert.equal(result.body.plugs[0].state, 'on');
  assert.deepEqual((await request('/api/system/plugs')).body, result.body);
  const page = await fetch(base + '/');
  assert.equal(page.status, 200);
  const html = await page.text();
  assert.match(html, /ปลั๊กเปิดอยู่/);
  assert.doesNotMatch(html, /id="plug-fan"/);
  assert.match(html, /href="\/monitoring"/);
  assert.doesNotMatch(html, /I2C 0x44/);
  assert.match(html, /id="greenhouse-2d"/);
  assert.match(html, /greenhouse-backdrop\.jpg/);
  assert.match(html, /id="gh-structure"/);
  assert.match(html, /id="gh-mushroom-racks"/);
  assert.match(html, /id="gh-equipment"/);
  assert.match(html, /id="gh-environment"/);
  assert.match(html, /id="gh-mist-canvas"/);
  assert.match(html, /data-role="gh-humidity-value"/);
  assert.match(html, /data-role="gh-thermo-fill"/);
  assert.match(html, /data-role="gh-thermo-pointer"/);

  const backdropRes = await fetch(base + '/img/greenhouse-backdrop.jpg');
  assert.equal(backdropRes.status, 200);

  const monPage = await fetch(base + '/monitoring');
  assert.equal(monPage.status, 200);
  const monHtml = await monPage.text();
  assert.match(monHtml, /คู่มือแก้ไขปัญหาหน้างาน/);
  assert.match(monHtml, /SHT40/);
  assert.match(monHtml, /id="diag-heading"/);
  assert.match(monHtml, /id="runbook-heading"/);
  assert.match(monHtml, /id="raw-table-heading"/);
  assert.match(monHtml, /id="decision-heading"/);
  assert.match(monHtml, /\/js\/monitoring\.client\.js/);
});

test('SSE streams uncompressed plug updates using the existing event names and payload', { timeout: 5000 }, async (t) => {
  const abort = new AbortController();
  t.after(() => abort.abort());
  const response = await fetch(base + '/api/sensors/events', { signal: abort.signal, headers: { 'accept-encoding': 'gzip' } });
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type'), /text\/event-stream/);
  assert.equal(response.headers.get('content-encoding'), null);
  assert.equal(response.headers.get('x-accel-buffering'), 'no');
  const reader = response.body.getReader();
  const report = await request('/api/system/plugs', {
    mister: { state: 'off', reachable: false, error: 'timeout' },
  });
  let data = '';
  while (!data.includes('\n\n')) {
    const chunk = await reader.read();
    assert.equal(chunk.done, false);
    data += new TextDecoder().decode(chunk.value);
  }
  assert.match(data, /event: plug\ndata: /);
  const payload = JSON.parse(data.split('\n').find((line) => line.startsWith('data: ')).slice(6));
  assert.deepEqual(payload, report.body.plugs[0]);
  abort.abort();
});

test('SHT40-only readings are accepted when SCD40 is unavailable and render cleanly', async () => {
  const res = await request('/api/sensors/readings', {
    sht40Temperature: 26.8,
    sht40Humidity: 84.8,
  });
  assert.equal(res.status, 201);
  assert.equal(res.body.co2, null);
  assert.equal(res.body.sht40Temperature, 26.8);
  assert.equal(res.body.sht40Humidity, 84.8);
  assert.equal(res.body.status.co2, 'unknown');
  assert.equal(res.body.sht40Status.temperature, 'normal');
  assert.equal(res.body.sht40Status.humidity, 'normal');

  const home = await fetch(base + '/');
  assert.equal(home.status, 200);
  const homeHtml = await home.text();
  assert.match(homeHtml, /data-role="value">26\.8/);
  assert.match(homeHtml, /data-role="value">84\.8/);

  const mon = await fetch(base + '/monitoring');
  assert.equal(mon.status, 200);
});
