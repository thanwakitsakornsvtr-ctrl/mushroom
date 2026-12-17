#!/usr/bin/env node
/**
 * ESP32 Greenhouse Simulator (จำลองการทำงานของกล่องควบคุม ESP32 + SHT40 + SCD40 + ปลั๊กเครื่องพ่นน้ำ Tapo)
 *
 * ความสามารถ:
 * 1. จำลองการส่งค่าเซนเซอร์ (POST /api/sensors/readings) ทุกๆ 3 วินาที
 *    - ส่งทั้งค่าจาก SHT40 (sht40Temperature, sht40Humidity) และ SCD40 (co2, temperature, humidity)
 * 2. จำลองลอจิกตัดสินใจเปิด-ปิดเครื่องพ่นน้ำอัตโนมัติ (Hysteresis: เปิดเมื่อความชื้น < 80%, ปิดเมื่อ >= 88%)
 *    พร้อมส่งรายงานคำสั่ง (POST /api/system/decisions) และสถานะปลั๊กไฟ (POST /api/system/plugs)
 * 3. มีโหมดวนลูปสถานการณ์อัตโนมัติ (Auto-Cycle Scenarios) เพื่อให้เห็นตัวอย่าง UI ครบทุกสถานะ:
 *    - ช่วงที่ 1: "อุ่น · ชื้นดี" (อุณหภูมิ ~26.8°C, ความชื้น ~86%, CO2 ~780 ppm, เครื่องพ่นน้ำปิด)
 *    - ช่วงที่ 2: "ร้อน · อากาศแห้ง -> เปิดเครื่องพ่นน้ำ" (อุณหภูมิ ~29.6°C, ความชื้นลดลงเหลือ ~76% แล้วเครื่องพ่นน้ำทำงานดันความชื้นขึ้น)
 *    - ช่วงที่ 3: "เย็น · ชื้นดี" (อุณหภูมิ ~23.5°C, ความชื้น ~90%, CO2 ~690 ppm)
 *    - ช่วงที่ 4: "ร้อนเกินไป · แห้งเกินไป" (อุณหภูมิ ~31.8°C, ความชื้น ~71%, CO2 ~1550 ppm)
 *
 * วิธีรัน:
 *   npm run simulate
 *   หรือระบุโหมดเฉพาะ:
 *   node scripts/simulate-esp32.js --mode=good      (อุ่น + ชื้นดี คงที่)
 *   node scripts/simulate-esp32.js --mode=misting   (อากาศแห้ง + เปิดเครื่องพ่นน้ำ)
 *   node scripts/simulate-esp32.js --mode=hot       (ร้อนเกินไป + CO2 สูง)
 *   node scripts/simulate-esp32.js --mode=cold      (เย็น + ชื้นมาก)
 *   node scripts/simulate-esp32.js --once           (ยิงข้อมูล 1 ชุดแล้วจบ)
 */

const path = require('node:path');
require('dotenv').config({ path: path.resolve(__dirname, '..', '.env') });

const PORT = Number(process.env.PORT) || 8083;
const BASE_URL = (process.env.SIM_BASE_URL || `http://127.0.0.1:${PORT}`).replace(/\/+$/, '');
const API_KEY = (process.env.DEVICE_API_KEY || 'dev-local-key').trim();
const INTERVAL_MS = Number(process.env.SIM_INTERVAL_MS) || 3000;
const DEVICE_ID = 'esp32-sim-house-01';

const args = process.argv.slice(2);
const isOnce = args.includes('--once');
const modeArg = (args.find((a) => a.startsWith('--mode=')) || '').split('=')[1] || 'cycle';

// สถานการณ์จำลองเพื่อให้เห็น UI ครบทุกสี/สถานะ (ปรอทขึ้น-ลง, หมอกหนา-บาง, หัวพ่นหมอกเปิด-ปิด)
const SCENARIOS = {
  good: {
    name: 'สภาพเหมาะสม (อุ่น · ชื้นดี)',
    shtTemp: 26.8,
    shtHumid: 86.5,
    co2: 780,
    mister: 'off',
    situation: 'IDLE',
    reasons: ['humidity_high_skip_mist'],
  },
  misting: {
    name: 'อากาศแห้ง · กำลังพ่นหมอกเพิ่มความชื้น (ร้อน · อากาศแห้ง)',
    shtTemp: 29.4,
    shtHumid: 77.2,
    co2: 920,
    mister: 'on',
    situation: 'MISTING',
    reasons: ['humidity_low'],
  },
  cool: {
    name: 'หลังพ่นน้ำ (เย็นสบาย · ชื้นดี)',
    shtTemp: 24.2,
    shtHumid: 91.0,
    co2: 710,
    mister: 'off',
    situation: 'IDLE',
    reasons: ['humidity_high_skip_mist'],
  },
  hot: {
    name: 'แดดจัดช่วงบ่าย (ร้อนเกินไป · แห้งเกินไป · CO₂ สูง)',
    shtTemp: 31.8,
    shtHumid: 72.4,
    co2: 1560,
    mister: 'on',
    situation: 'MISTING',
    reasons: ['humidity_low', 'temp_high', 'co2_danger'],
  },
  cold: {
    name: 'เช้ามืดฤดูหนาว (เย็นเกินไป · ชื้นเกินไป)',
    shtTemp: 20.4,
    shtHumid: 96.4,
    co2: 650,
    mister: 'off',
    situation: 'IDLE',
    reasons: ['humidity_high_skip_mist'],
  },
};

const CYCLE_ORDER = ['good', 'misting', 'cool', 'hot', 'cold'];
let tickCount = 0;
let lastMisterState = null;

function jitter(val, range, decimals = 1) {
  const delta = (Math.random() - 0.5) * 2 * range;
  const f = Math.pow(10, decimals);
  return Math.round((val + delta) * f) / f;
}

async function postJson(endpoint, payload) {
  const res = await fetch(`${BASE_URL}${endpoint}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-API-Key': API_KEY,
    },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`${endpoint} HTTP ${res.status}: ${text}`);
  }
  return res.json();
}

function pickScenario() {
  if (SCENARIOS[modeArg]) return SCENARIOS[modeArg];
  // โหมด cycle: สลับสถานการณ์ทุกๆ 4 รอบ (~12 วินาที) เพื่อให้ดูการเปลี่ยนแปลงบน UI ได้ต่อเนื่อง
  const idx = Math.floor(tickCount / 4) % CYCLE_ORDER.length;
  return SCENARIOS[CYCLE_ORDER[idx]];
}

async function step() {
  const sc = pickScenario();
  tickCount++;

  const sht40Temperature = jitter(sc.shtTemp, 0.3, 1);
  const sht40Humidity = Math.min(99, Math.max(45, jitter(sc.shtHumid, 0.8, 1)));
  // SCD40 มักจะอ่านอุณหภูมิสูงกว่าเล็กน้อยเนื่องจากความร้อนสะสมของหัววัด CO2
  const temperature = Math.round((sht40Temperature + 0.4) * 10) / 10;
  const humidity = Math.min(99, Math.max(45, Math.round((sht40Humidity - 1.2) * 10) / 10));
  const co2 = Math.round(jitter(sc.co2, 25, 0));

  try {
    // 1. ส่ง狀態ปลั๊กเครื่องพ่นน้ำ
    await postJson('/api/system/plugs', {
      deviceId: DEVICE_ID,
      mister: {
        state: sc.mister,
        reachable: true,
        error: null,
      },
    });

    // 2. ส่งค่าเซนเซอร์ SHT40 + SCD40
    await postJson('/api/sensors/readings', {
      deviceId: DEVICE_ID,
      co2,
      temperature,
      humidity,
      sht40Temperature,
      sht40Humidity,
    });

    // 3. ส่งบันทึกการตัดสินใจของกล่องควบคุมเมื่อสถานะปลั๊กเปลี่ยน หรือทุกๆ 4 รอบ
    const changed = lastMisterState !== sc.mister;
    if (changed || tickCount % 4 === 1) {
      await postJson('/api/system/decisions', {
        situation: sc.situation,
        reasons: sc.reasons,
        targets: { mister: sc.mister },
        smoothed: { co2, temperature: sht40Temperature, humidity: sht40Humidity },
        changed: { mister: changed },
        outcomes: changed ? { mister: { applied: true, error: null } } : undefined,
      });
      lastMisterState = sc.mister;
    }

    console.log(
      `[ESP32-SIM #${tickCount}] ${sc.name} | SHT40: ${sht40Temperature}°C, ${sht40Humidity}% | CO₂: ${co2} ppm | ปลั๊กพ่นน้ำ: ${sc.mister.toUpperCase()}`
    );
  } catch (err) {
    console.error(`[ESP32-SIM] ส่งข้อมูลไม่สำเร็จ (${BASE_URL}):`, err.message);
  }
}

async function main() {
  console.log('================================================================');
  console.log(`🍄 เริ่มจำลองการส่งข้อมูล ESP32 ไปยัง ${BASE_URL}`);
  console.log(`   โหมด: ${modeArg === 'cycle' ? 'วนลูปทุกสถานะอัตโนมัติ (เปลี่ยนทุก ~12 วินาที)' : modeArg}`);
  console.log('================================================================');

  await step();
  if (isOnce) return;

  setInterval(step, INTERVAL_MS);
}

main();
