const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const read = (file) => fs.readFileSync(path.join(__dirname, '..', 'public', file), 'utf8');

// รัน public/sw.js ใน sandbox แล้วจำลองการเปิดหน้า 1 ครั้ง — network(url) กำหนดว่าปลายทางไหนตอบอะไร
async function navigate({ network, onLine = true, url = 'https://farm.test/', mode = 'navigate' }) {
  const listeners = {};
  const requested = [];
  vm.runInNewContext(read('sw.js'), {
    self: { addEventListener: (type, fn) => { listeners[type] = fn; }, navigator: { onLine } },
    caches: { match: async () => new Response(read('offline.html')) },
    fetch: async (input) => {
      const target = typeof input === 'string' ? input : input.url;
      requested.push(target);
      return network(target);
    },
    Response, URL, AbortController, setTimeout, clearTimeout,
  });

  let responded;
  listeners.fetch({ request: { url, mode }, respondWith: (promise) => { responded = promise; } });
  const response = await responded;
  return { response, requested, html: response ? await response.text() : null };
}

const down = () => { throw new TypeError('Failed to fetch'); };

test('server reachable: the page passes through untouched, including its own 500 page', async () => {
  for (const status of [200, 404, 500]) {
    const result = await navigate({ network: () => new Response('ssr', { status }) });
    assert.equal(result.response.status, status);
    assert.equal(result.html, 'ssr');
    assert.equal(result.requested.length, 1, 'no internet probe on a working page');
  }
});

test('server unreachable while the internet works: reports a server problem', async () => {
  const result = await navigate({
    network: (target) => (target.includes('gstatic') ? new Response(null, { status: 204 }) : down()),
  });
  assert.match(result.html, /data-reason="server"/);
});

test('gateway errors from the proxy report a server problem', async () => {
  for (const status of [502, 503, 504]) {
    const result = await navigate({ network: () => new Response('Bad Gateway', { status }) });
    assert.match(result.html, /data-reason="server"/);
  }
});

test('no internet: reports a connection problem, with or without the browser knowing', async () => {
  for (const onLine of [true, false]) {
    const result = await navigate({ network: down, onLine });
    assert.match(result.html, /data-reason="internet"/);
    assert.match(result.html, /ตรวจล่าสุด \d{2}:\d{2}:\d{2}/);
  }
});

test('API, health check and asset requests are left alone', async () => {
  for (const request of [
    { url: 'https://farm.test/api/sensors/latest' },
    { url: 'https://farm.test/healthz' },
    { url: 'https://farm.test/css/style.css', mode: 'no-cors' },
  ]) {
    const result = await navigate({ network: down, ...request });
    assert.equal(result.response, undefined);
  }
});

test('offline page is self-contained', () => {
  const html = read('offline.html');
  assert.doesNotMatch(html, /<script[\s>]/i);
  assert.doesNotMatch(html, /<link\s|\ssrc=|url\(/i);
});
