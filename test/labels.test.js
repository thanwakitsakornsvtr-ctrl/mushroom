const test = require('node:test');
const assert = require('node:assert/strict');
const labels = require('../public/js/labels');
const plugView = require('../public/js/plug-view');

const normal = {
  hasData: true,
  stale: false,
  values: { co2: 800, temperature: 27, humidity: 85 },
  status: { co2: 'normal', temperature: 'normal', humidity: 'normal' },
  co2DangerAt: 1500,
  mister: { known: true, on: false },
};

test('missing data is distinct from an old measurement and reports mushroom-friendly condition labels', () => {
  assert.equal(labels.metricStatus('temperature', 'unknown', true, false), 'ไม่มีข้อมูล');
  assert.equal(labels.metricStatus('temperature', 'normal', true, true), 'ข้อมูลเก่า');
  assert.equal(labels.metricStatus('temperature', 'high', false, true, 32), 'ร้อนเกินไป');
  assert.equal(labels.metricStatus('temperature', 'normal', false, true, 29.5), 'ร้อน');
  assert.equal(labels.metricStatus('temperature', 'normal', false, true, 27), 'อุ่น');
  assert.equal(labels.metricStatus('temperature', 'normal', false, true, 24), 'เย็น');
  assert.equal(labels.metricStatus('temperature', 'low', false, true, 19), 'เย็นเกินไป');
  assert.equal(labels.metricStatus('humidity', 'low', false, true, 78), 'อากาศแห้ง');
  assert.equal(labels.metricStatus('humidity', 'normal', false, true, 85), 'ชื้นดี');
});

test('normal readings with an unknown plug still request attention without prescribing technical actions', () => {
  const result = labels.summary({ ...normal, mister: { known: false } });
  assert.equal(result.tone, 'warn');
  assert.match(result.text, /ไม่ทราบสถานะปลั๊กเครื่องพ่นน้ำ/);
  assert.doesNotMatch(result.text, /ปลั๊กพัดลม|ไม่ต้องทำอะไร|กำลังเปิด|ควรตรวจ/);
  assert.equal(result.tempCond.label, 'อุ่น');
  assert.equal(result.humidCond.label, 'ชื้นดี');
});

test('warnings describe what happened and reported plug state without prescribing what to do', () => {
  const result = labels.summary({
    ...normal,
    values: { ...normal.values, co2: 1600 },
    status: { ...normal.status, co2: 'high' },
  });
  assert.equal(result.tone, 'alert');
  assert.match(result.title, /ระดับแจ้งเตือน/);
  assert.match(result.text, /ปลั๊กเครื่องพ่นน้ำปิดอยู่/);
  assert.doesNotMatch(result.text, /ควรตรวจ|ตรวจไฟ|ปลั๊กพัดลม|ระบบจะเปิด|กำลังเปิด|งดพ่น/);
});

test('browser connection failure never claims that the greenhouse device is offline', () => {
  for (const hasData of [true, false]) {
    const result = labels.summary({ ...normal, connected: false, hasData, stale: true });
    assert.equal(result.tone, 'warn');
    assert.match(result.title, /หน้าเว็บขาดการเชื่อมต่อ/);
    assert.doesNotMatch(result.text, /ตรวจไฟ|กล่องควบคุม|ขาดการติดต่อ/);
    assert.equal(labels.connection({ connected: false, hasData, online: true }), 'หน้าเว็บขาดการเชื่อมต่อ');
  }
});

test('incomplete sensor status cannot produce an all-clear summary', () => {
  const result = labels.summary({ ...normal, status: { temperature: 'normal' } });
  assert.equal(result.tone, 'warn');
  assert.equal(result.title, 'ยังไม่ได้รับค่า CO₂ และความชื้น');
});

test('missing-data warning names exactly the metric that is absent (SCD40 down, SHT40 up)', () => {
  const result = labels.summary({
    ...normal,
    values: { co2: null, temperature: null, humidity: null, sht40Temperature: 27, sht40Humidity: 85 },
    status: { co2: 'unknown', temperature: 'unknown', humidity: 'unknown' },
    sht40Status: { temperature: 'normal', humidity: 'normal' },
    mister: { known: true, on: true },
  });
  assert.equal(result.tone, 'warn');
  assert.equal(result.title, 'ยังไม่ได้รับค่า CO₂');
  assert.doesNotMatch(result.title, /ข้อมูลที่วัดได้ยังไม่ครบ|อุณหภูมิ|ความชื้น/);
  assert.match(result.text, /ปลั๊กเครื่องพ่นน้ำเปิดอยู่/);
});

test('all three metrics missing are listed in Thai conjunction form', () => {
  const result = labels.summary({ ...normal, status: {} });
  assert.equal(result.title, 'ยังไม่ได้รับค่า CO₂, อุณหภูมิ และความชื้น');
});

test('summary prefers SHT40 humidity/temperature status for control alerts when present', () => {
  const result = labels.summary({
    ...normal,
    values: { ...normal.values, sht40Temperature: 27, sht40Humidity: 76 },
    sht40Status: { temperature: 'normal', humidity: 'low' },
  });
  assert.equal(result.tone, 'warn');
  assert.match(result.title, /อากาศแห้ง/);
  assert.doesNotMatch(result.text, /ควรตรวจ/);
});

test('the help topic follows the most urgent problem and is empty when nothing is wrong or the page is offline', () => {
  const topicFor = (changes) => labels.summary({ ...normal, ...changes }).helpTopic;
  const status = (changes) => ({ status: { ...normal.status, ...changes } });
  const unreachable = { mister: { known: false, unreachable: true } };

  assert.equal(topicFor({}), '');
  assert.equal(topicFor({ connected: false }), '');
  assert.equal(topicFor({ hasData: false }), 'offline');
  assert.equal(topicFor({ stale: true, staleSeconds: 90 }), 'offline');
  assert.equal(topicFor(unreachable), 'offline');
  assert.equal(topicFor(status({ humidity: 'low' })), 'too-dry');
  assert.equal(topicFor(status({ temperature: 'high' })), 'hot-or-stuffy');
  assert.equal(topicFor(status({ temperature: 'low' })), 'hot-or-stuffy');
  assert.equal(topicFor(status({ co2: 'high' })), 'hot-or-stuffy');
  assert.equal(topicFor(status({ co2: 'unknown' })), 'old-data');

  assert.equal(topicFor({ ...status({ humidity: 'high', co2: 'high' }), ...unreachable }), 'spray-stuck');
  assert.equal(topicFor({ ...status({ humidity: 'low' }), ...unreachable }), 'offline');
  assert.equal(topicFor(status({ humidity: 'low', temperature: 'high' })), 'too-dry');
});

test('plug reports identify the power outlet and omit troubleshooting instructions on main view', () => {
  const now = Date.now();
  const plug = { state: 'on', reachable: true, reportedAt: new Date(now).toISOString(), changedAt: new Date(now).toISOString() };
  assert.equal(plugView.describe(plug, now, 90).text, 'ปลั๊กเปิดอยู่');
  const failed = plugView.describe({ ...plug, reachable: false, error: 'ETIMEDOUT' }, now, 90);
  assert.equal(failed.text, 'ติดต่อไม่ได้');
  assert.equal(failed.error, null);
  assert.equal(plugView.brief(plug, now + 91000, 90).known, false);
});

test('2D greenhouse mistDensity and physical thermometerLevel align with mushroom condition states', () => {
  const dryMist = labels.mistDensity(70, false, true);
  const goodMist = labels.mistDensity(88, false, true);
  const wetMist = labels.mistDensity(97, false, true);
  assert.equal(dryMist.level, 'too_dry');
  assert.equal(goodMist.level, 'good');
  assert.equal(wetMist.level, 'too_wet');
  assert.ok(dryMist.opacity < goodMist.opacity && goodMist.opacity < wetMist.opacity);

  const coldTherm = labels.thermometerLevel(19, false, true);
  const goodTherm = labels.thermometerLevel(26.5, false, true);
  const hotTherm = labels.thermometerLevel(33, false, true);
  assert.equal(coldTherm.zone, 'too_cold');
  assert.equal(goodTherm.zone, 'warm');
  assert.equal(hotTherm.zone, 'too_hot');
  assert.ok(coldTherm.fillPct < goodTherm.fillPct && goodTherm.fillPct < hotTherm.fillPct);
});

test('relativeTimeShort keeps navbar status compact on phones', () => {
  const now = Date.parse('2026-12-17T07:00:00Z');
  const ago = (s) => new Date(now - s * 1000).toISOString();
  assert.equal(labels.relativeTimeShort(ago(3), now), 'เมื่อสักครู่');
  assert.equal(labels.relativeTimeShort(ago(33), now), '33 วิ');
  assert.equal(labels.relativeTimeShort(ago(5 * 60 + 9), now), '5 นาที');
  assert.equal(labels.relativeTimeShort(ago(2 * 3600), now), '2 ชม.');
  assert.equal(labels.relativeTimeShort(ago(3 * 86400), now), '3 วัน');
});
