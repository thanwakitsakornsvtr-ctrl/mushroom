const test = require('node:test');
const assert = require('node:assert/strict');
const runtime = require('./support/runtime')();
const app = require('../src/app');
const labels = require('../public/js/labels');
const { thresholds } = require('../src/modules/sensors');
const { controlLogic } = require('../src/modules/system');
const buildFaq = require('../src/modules/dashboard/faq');

let base;
test.before(async () => { base = await runtime.listen(app); });
test.after(() => runtime.cleanup());

const get = async (path) => {
  const res = await fetch(base + path);
  return { res, body: await res.text() };
};
const mainText = (html) => html.match(/<main[\s\S]*?<\/main>/)[0].replace(/<[^>]+>/g, ' ');
const topics = (sections) => sections.flatMap((section) => section.topics);

const TECH_WORDS = /ESP32|Wi-?Fi|SHT40|SCD40|I2C|\bIP\b|firmware|server|sensor|router|reset|API|เซนเซอร์|เซิร์ฟเวอร์|เราเตอร์|เฟิร์มแวร์|บอร์ด/i;

test('the FAQ has 12 distinct topics in 3 groups, each short enough to act on', () => {
  const sections = buildFaq({ thresholds, logic: controlLogic });
  assert.equal(sections.length, 3);
  const all = topics(sections);
  assert.equal(all.length, 12);
  assert.equal(new Set(all.map((topic) => topic.id)).size, 12);
  for (const topic of all) {
    assert.ok(topic.question && topic.answer, topic.id);
    assert.ok((topic.steps || []).length <= 3, `${topic.id} has at most 3 steps`);
    assert.ok((topic.cases || []).length <= 4, `${topic.id} has at most 4 cases`);
    assert.equal(!!topic.cases, !!topic.casesLabel, `${topic.id} labels its cases`);
  }
});

test('numbers in the answers follow the system settings instead of being typed in twice', () => {
  const changed = JSON.stringify(buildFaq({
    thresholds: {
      ...thresholds,
      temperature: { ...thresholds.temperature, normalMax: 33 },
      humidity: { ...thresholds.humidity, normalMin: 71 },
    },
    logic: { ...controlLogic, mister: { ...controlLogic.mister, onHumidityBelow: 71, offHumidityAtOrAbove: 79 } },
  }));
  assert.match(changed, /33 °C/);
  assert.match(changed, /71%/);
  assert.match(changed, /79%/);
  assert.doesNotMatch(changed, /30 °C|80%|88%/);
});

test('GET /faq renders every topic in plain language with its own link target', async () => {
  const { res, body } = await get('/faq');
  assert.equal(res.status, 200);
  assert.match(body, /<h1[^>]*>ถาม-ตอบการใช้งาน<\/h1>/);
  assert.match(body, /rel="canonical" href="https:\/\/example\.test\/faq"/);
  for (const topic of topics(buildFaq({ thresholds, logic: controlLogic }))) {
    assert.match(body, new RegExp(`<article[^>]*id="${topic.id}"`), topic.id);
  }
  assert.doesNotMatch(mainText(body), TECH_WORDS);
  assert.doesNotMatch(body.match(/<main[\s\S]*?<\/main>/)[0], /href="\/monitoring"/);
});

test('the caretaker phone number appears only when it has been set', async () => {
  const { caretaker } = app.locals.site;
  assert.doesNotMatch((await get('/faq')).body, /href="tel:/);
  app.locals.site.caretaker = { phone: '000-111-2222', phoneHref: 'tel:0001112222' };
  try {
    assert.match((await get('/faq')).body, /href="tel:0001112222"[^>]*>[^<]*000-111-2222/);
  } finally {
    app.locals.site.caretaker = caretaker;
  }
});

test('every problem the overview can report leads to an existing answer', () => {
  const ids = new Set(topics(buildFaq({ thresholds, logic: controlLogic })).map((topic) => topic.id));
  for (const topicId of Object.values(labels.HELP_TOPIC)) assert.ok(ids.has(topicId), topicId);
});

test('the overview links to the matching answer while there is a problem and hides the link otherwise', async () => {
  const noData = await get('/');
  assert.match(noData.body, /<a class="summary__help" data-role="help" href="\/faq#offline">/);

  const { recordReading } = require('../src/modules/sensors');
  const { recordPlugStatus } = require('../src/modules/system');
  recordPlugStatus('mister', { state: 'off', reachable: true, error: null });
  recordReading({ deviceId: 'faq-test', co2: 800, temperature: 27, humidity: 85, sht40Temperature: 27, sht40Humidity: 85 });
  assert.match((await get('/')).body, /<a class="summary__help" data-role="help" href="\/faq" hidden>/);

  recordReading({ deviceId: 'faq-test', co2: 800, temperature: 27, humidity: 70, sht40Temperature: 27, sht40Humidity: 70 });
  assert.match((await get('/')).body, /data-role="help" href="\/faq#too-dry">/);
});
