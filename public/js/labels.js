// คำแปลโค้ดจาก ESP32 เป็นภาษาคน + รูปแบบเวลา — ใช้ร่วมกันทั้งตอน SSR (views/*.ejs) และฝั่ง browser
// (dashboard.client.js) ให้ผลตรงกันเสมอ โค้ดดิบยังเก็บไว้ใน title ให้นักวิจัยดูได้
// ต้นทางของโค้ดอยู่ใน decide() / applyStaleFailSafe() ใน Microcontroller/sketch_dht11/sketch_dht11.ino
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Labels = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var SITUATION = {
    IDLE: 'ปกติ',
    VENTILATE_COOLING: 'ร้อนหรืออากาศอับ',
    VENTILATE_SHORT: 'CO₂ สูงกว่าเกณฑ์',
    VENTILATE_URGENT: 'CO₂ สูงระดับแจ้งเตือน',
    MISTING: 'อากาศแห้ง · เปิดเครื่องพ่นน้ำ',
    SENSOR_STALE: 'ขาดค่าเซนเซอร์ · ปิดเครื่องพ่นน้ำ',
  };

  var REASON = {
    co2_danger: 'CO₂ ถึงระดับแจ้งเตือน',
    co2_high: 'CO₂ สูงกว่าเกณฑ์',
    temp_high: 'อุณหภูมิสูงกว่าเกณฑ์',
    humidity_low: 'ความชื้นต่ำกว่าเกณฑ์',
    humidity_high_skip_mist: 'ความชื้นพอแล้ว',
    sensor_stale: 'ไม่ได้รับค่าจากเซนเซอร์',
  };

  var TARGET = { on: 'เปิด', off: 'ปิด' };

  var STATUS = { normal: 'ปกติ', high: 'สูงกว่าเกณฑ์', low: 'ต่ำกว่าเกณฑ์', unknown: 'ไม่มีข้อมูล', stale: 'ข้อมูลเก่า' };
  var METRIC_STATUS = {
    co2: { normal: 'อากาศดี', high: 'อากาศเริ่มอับ' },
    temperature: { normal: 'ปกติ', high: 'ร้อนเกินไป', low: 'เย็นเกินไป' },
    humidity: { normal: 'ชื้นดี', high: 'ชื้นเกินไป', low: 'อากาศแห้ง' },
  };

  function baseMetric(metric) {
    if (metric === 'sht40Temperature') return 'temperature';
    if (metric === 'sht40Humidity') return 'humidity';
    return metric;
  }

  /* ── สถานะสภาพอากาศที่สื่อสารกับคนเพาะเห็ด (อุณหภูมิ + ความชื้นสัมพัทธ์) ──
     temperature: เย็นเกินไป (<22) · เย็น (22–25.9) · อุ่น (26–28.9) · ร้อน (29–30) · ร้อนเกินไป (>30)
     humidity:    อากาศแห้ง (<75)  · เริ่มแห้ง (75–79.9) · ชื้นดี (80–95) · ชื้นเกินไป (>95) */
  function tempCondition(v, stale, hasValue) {
    var has = hasValue !== undefined ? hasValue : (v !== null && v !== undefined && !isNaN(v));
    if (!has) return { code: 'unknown', badge: 'unknown', label: STATUS.unknown };
    if (stale) return { code: 'stale', badge: 'unknown', label: STATUS.stale };
    var n = Number(v);
    if (n < 22) return { code: 'too_cold', badge: 'low', label: 'เย็นเกินไป' };
    if (n < 26) return { code: 'cool', badge: 'normal', label: 'เย็น' };
    if (n < 29) return { code: 'warm', badge: 'normal', label: 'อุ่น' };
    if (n <= 30) return { code: 'hot', badge: 'high', label: 'ร้อน' };
    return { code: 'too_hot', badge: 'high', label: 'ร้อนเกินไป' };
  }

  function humidityCondition(v, stale, hasValue) {
    var has = hasValue !== undefined ? hasValue : (v !== null && v !== undefined && !isNaN(v));
    if (!has) return { code: 'unknown', badge: 'unknown', label: STATUS.unknown };
    if (stale) return { code: 'stale', badge: 'unknown', label: STATUS.stale };
    var n = Number(v);
    if (n < 75) return { code: 'too_dry', badge: 'high', label: 'แห้งเกินไป' };
    if (n < 80) return { code: 'dry', badge: 'high', label: 'อากาศแห้ง' };
    if (n <= 95) return { code: 'good', badge: 'normal', label: 'ชื้นดี' };
    return { code: 'too_wet', badge: 'low', label: 'ชื้นเกินไป' };
  }

  /* ── โมเดล 2D โรงเรือน: ความหนาแน่นของความชื้นในอากาศ (Mist Density) ──
     คำนวณความทึบหมอก (opacity 0.06–0.90) และโทนสีจากค่าความชื้นหลัก (SHT40) */
  function mistDensity(v, stale, hasValue) {
    var cond = humidityCondition(v, stale, hasValue);
    if (cond.code === 'unknown' || cond.code === 'stale') {
      return { opacity: 0.14, level: 'unknown', badge: cond.badge, label: cond.label };
    }
    var n = Math.min(100, Math.max(40, Number(v)));
    // แปลงช่วง 50%..100% เป็นความหนาแน่นหมอก 0.10..0.90
    var norm = Math.min(1, Math.max(0, (n - 50) / 50));
    var opacity = Math.round((0.10 + norm * 0.78) * 100) / 100;
    return {
      opacity: opacity,
      level: cond.code, // too_dry | dry | good | too_wet
      badge: cond.badge,
      label: cond.label,
    };
  }

  /* ── ปรอทวัดอุณหภูมิแบบกายภาพ (Physical Thermometer 15–40 °C) ──
     คำนวณความสูงของเส้นปรอท (fillPct 6–100%) และโทนสีที่สอดคล้องกับสถานะเห็ด */
  function thermometerLevel(v, stale, hasValue) {
    var cond = tempCondition(v, stale, hasValue);
    if (cond.code === 'unknown' || cond.code === 'stale') {
      return { fillPct: 12, zone: 'unknown', badge: cond.badge, label: cond.label };
    }
    var n = Number(v);
    var rawPct = ((n - 15) / (40 - 15)) * 100;
    var fillPct = Math.min(100, Math.max(6, Math.round(rawPct * 10) / 10));
    return {
      fillPct: fillPct,
      zone: cond.code, // too_cold | cool | warm | hot | too_hot
      badge: cond.badge,
      label: cond.label,
    };
  }

  function metricStatus(metric, status, stale, hasValue, rawValue) {
    if (!hasValue) return STATUS.unknown;
    if (stale) return STATUS.stale;
    var key = baseMetric(metric);
    if (rawValue !== undefined && rawValue !== null && !isNaN(rawValue)) {
      if (key === 'temperature') return tempCondition(rawValue, false, true).label;
      if (key === 'humidity') return humidityCondition(rawValue, false, true).label;
    }
    return (METRIC_STATUS[key] || {})[status] || STATUS[status] || STATUS.unknown;
  }

  function connection(o) {
    if (o.connected === false) return 'หน้าเว็บขาดการเชื่อมต่อ';
    if (!o.hasData) return 'ไม่มีข้อมูล';
    return o.online ? 'ออนไลน์' : 'ขาดการติดต่อ';
  }

  var TZ = 'Asia/Bangkok';

  // ปัดเลขให้อ่านง่าย — CO₂ เป็นจำนวนเต็ม อุณหภูมิ/ความชื้นทศนิยม 1 ตำแหน่ง (เซนเซอร์/ตัวจำลองอาจส่งทศนิยมยาวมา)
  var DECIMALS = { co2: 0, temperature: 1, humidity: 1 };

  function value(metric, v) {
    if (v === null || v === undefined || v === '' || isNaN(v)) return '--';
    var d = DECIMALS[baseMetric(metric)] !== undefined ? DECIMALS[baseMetric(metric)] : 1;
    var f = Math.pow(10, d);
    return String(Math.round(Number(v) * f) / f);
  }

  function situation(code) { return SITUATION[code] || 'ยังไม่มีคำอธิบายสภาพนี้'; }

  function reasons(codes) {
    if (!codes || codes.length === 0) return '-';
    return codes.map(function (c) { return REASON[c] || 'ยังไม่มีคำอธิบายเหตุผลนี้'; }).join(', ');
  }

  function target(code) { return TARGET[code] || 'ไม่ทราบคำสั่ง'; }

  function actionSummary(fanTarget, misterTarget) {
    var actions = [];
    if (fanTarget) actions.push(target(fanTarget) + 'พัดลม');
    if (misterTarget) actions.push(target(misterTarget) + 'เครื่องพ่นเพิ่มความชื้น');
    return actions.length ? actions.join(' · ') : '-';
  }

  function dayKey(ms) {
    return new Date(ms).toLocaleDateString('en-CA', { timeZone: TZ });
  }

  // เวลาเต็ม เช่น "1 ต.ค. 2569 14:33:59" — ใช้ใน title / ตอนต้องการความแม่นยำ
  function fullTime(iso) {
    try {
      return new Date(iso).toLocaleString('th-TH', {
        timeZone: TZ, day: 'numeric', month: 'short', year: 'numeric',
        hour: '2-digit', minute: '2-digit', second: '2-digit',
      });
    } catch (e) { return String(iso); }
  }

  // เวลาแบบสั้นในตาราง: วันนี้แสดงแค่ "14:33:59" วันอื่นแสดง "30 ก.ย. 14:33:59"
  function shortTime(iso, nowMs) {
    try {
      var ms = new Date(iso).getTime();
      if (dayKey(ms) === dayKey(nowMs)) {
        return new Date(ms).toLocaleTimeString('th-TH', { timeZone: TZ, hour: '2-digit', minute: '2-digit', second: '2-digit' });
      }
      return new Date(ms).toLocaleString('th-TH', { timeZone: TZ, day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', second: '2-digit' });
    } catch (e) { return String(iso); }
  }

  function duration(seconds) {
    if (seconds < 60) return seconds + ' วินาที';
    if (seconds < 3600) return Math.floor(seconds / 60) + ' นาที';
    if (seconds < 172800) return Math.floor(seconds / 3600) + ' ชั่วโมง';
    return Math.floor(seconds / 86400) + ' วัน';
  }

  // "เมื่อสักครู่" / "5 นาทีที่แล้ว"
  function relativeTime(iso, nowMs) {
    var seconds = Math.max(0, Math.round((nowMs - new Date(iso).getTime()) / 1000));
    if (seconds < 10) return 'เมื่อสักครู่';
    return duration(seconds) + 'ที่แล้ว';
  }

  // แบบสั้นสำหรับพื้นที่แคบ (ป้ายสถานะบน navbar มือถือ): "เมื่อสักครู่" / "33 วิ" / "5 นาที" / "2 ชม." / "3 วัน"
  function relativeTimeShort(iso, nowMs) {
    var seconds = Math.max(0, Math.round((nowMs - new Date(iso).getTime()) / 1000));
    if (seconds < 10) return 'เมื่อสักครู่';
    if (seconds < 60) return seconds + ' วิ';
    if (seconds < 3600) return Math.floor(seconds / 60) + ' นาที';
    if (seconds < 172800) return Math.floor(seconds / 3600) + ' ชม.';
    return Math.floor(seconds / 86400) + ' วัน';
  }

  /* ── เกจช่วงปกติ ──────────────────────────────────────────────────
     สเกลของแต่ละค่า (ซ้ายสุด–ขวาสุดของแถบ) ตั้งให้ช่วงปกติอยู่กลางๆ และเห็นว่าห่างจากขอบแค่ไหน */
  var GAUGE_SCALE = { co2: [0, 2000], temperature: [15, 40], humidity: [50, 100] };

  function pct(scale, v) {
    var p = ((v - scale[0]) / (scale[1] - scale[0])) * 100;
    return Math.min(100, Math.max(0, Math.round(p * 10) / 10));
  }

  // { zoneLeft, zoneWidth } = แถบช่วงปกติ, pos = ตำแหน่งตัวชี้ค่าปัจจุบัน (null = ไม่มีค่า) — หน่วย % ของความกว้าง
  function gauge(metric, v, th) {
    var scale = GAUGE_SCALE[baseMetric(metric)] || [0, 100];
    var zoneLeft = th ? pct(scale, th.normalMin) : 0;
    var zoneRight = th ? pct(scale, th.normalMax) : 0;
    var hasValue = v !== null && v !== undefined && !isNaN(v);
    return { zoneLeft: zoneLeft, zoneWidth: zoneRight - zoneLeft, pos: hasValue ? pct(scale, Number(v)) : null };
  }

  // "ปกติไม่เกิน 1000 ppm" / "ช่วงที่กำหนด 80–95 %"
  function normalRange(th, unit) {
    if (!th) return '';
    if (!th.normalMin) return 'ไม่เกิน ' + th.normalMax + ' ' + unit;
    return 'ช่วงปกติ ' + th.normalMin + '–' + th.normalMax + ' ' + unit;
  }

  /* ── ป้ายสรุปสถานะโรงเรือน (ประโยคเดียวบนสุดของหน้า) ───────────────
     o = { hasData, stale, staleSeconds, values, status, co2DangerAt, mister }
     mister = { on, known, unreachable } จาก PlugView.brief()
     คืน { tone: 'ok' | 'warn' | 'alert', title, text, tempCond, humidCond, helpTopic }
     *หมายเหตุ: หน้าหลักสำหรับเกษตรกรจะแสดงแค่ว่าเป็นเหตุการณ์อะไร ไม่สั่งว่าให้ทำอะไร
      วิธีแก้อยู่ที่ /faq#<helpTopic> (ชาวบ้าน) และ /monitoring (ช่าง)* */
  // id ของข้อใน src/modules/dashboard/faq.js
  var HELP_TOPIC = {
    offline: 'offline',
    tooWet: 'spray-stuck',
    tooDry: 'too-dry',
    air: 'hot-or-stuffy',
    missing: 'old-data',
  };
  var DEVICE = { mister: 'เครื่องพ่นน้ำ' };
  var METRIC_NAME = { co2: 'CO₂', temperature: 'อุณหภูมิ', humidity: 'ความชื้น' };
  var CLASSIFIED = ['normal', 'low', 'high'];

  // ["CO₂"] → "CO₂" · ["CO₂","อุณหภูมิ"] → "CO₂ และอุณหภูมิ" · 3 ค่า → "CO₂, อุณหภูมิ และความชื้น"
  function joinThai(items) {
    if (items.length <= 1) return items.join('');
    return items.slice(0, -1).join(', ') + ' และ' + items[items.length - 1];
  }

  function effectiveValues(values) {
    var v = values || {};
    var hasShtTemp = v.sht40Temperature !== null && v.sht40Temperature !== undefined && !isNaN(v.sht40Temperature);
    var hasShtHumid = v.sht40Humidity !== null && v.sht40Humidity !== undefined && !isNaN(v.sht40Humidity);
    return {
      temperature: hasShtTemp ? v.sht40Temperature : v.temperature,
      humidity: hasShtHumid ? v.sht40Humidity : v.humidity,
      co2: v.co2,
    };
  }

  // มีหลายปัญหาพร้อมกันให้พาไปเรื่องที่รอไม่ได้ก่อน: น้ำแฉะ → สั่งปลั๊กไม่ได้ → แห้ง → ร้อน/เย็น/อับ → ค่าหาย
  function helpTopicFor(p) {
    if (p.humidity === 'high') return HELP_TOPIC.tooWet;
    if (!p.plugKnown) return HELP_TOPIC.offline;
    if (p.humidity === 'low') return HELP_TOPIC.tooDry;
    if (p.co2 === 'high' || p.temperature === 'high' || p.temperature === 'low') return HELP_TOPIC.air;
    return p.hasMissing ? HELP_TOPIC.missing : '';
  }

  function summary(o) {
    var effVal = effectiveValues(o.values);
    var tCond = tempCondition(effVal.temperature, o.stale || !o.hasData);
    var hCond = humidityCondition(effVal.humidity, o.stale || !o.hasData);

    if (o.connected === false) {
      return {
        tone: 'warn',
        title: 'หน้าเว็บขาดการเชื่อมต่อ',
        text: o.hasData ? 'แสดงข้อมูลล่าสุดที่ได้รับ' : 'ยังไม่มีข้อมูลจากโรงเรือน',
        tempCond: tCond,
        humidCond: hCond,
        helpTopic: '',   // เน็ตหลุดอยู่ กดลิงก์ไปก็เปิดหน้าไม่ขึ้น
      };
    }
    if (!o.hasData) {
      return {
        tone: 'alert',
        title: 'ยังไม่มีข้อมูลจากโรงเรือน',
        text: 'รอรับข้อมูลจากระบบ',
        tempCond: tCond,
        humidCond: hCond,
        helpTopic: HELP_TOPIC.offline,
      };
    }
    if (o.stale) {
      return {
        tone: 'alert',
        title: 'ขาดการติดต่อจากโรงเรือน ' + duration(o.staleSeconds),
        text: 'ตัวเลขด้านล่างเป็นค่าเก่าล่าสุดที่ได้รับ',
        tempCond: tCond,
        humidCond: hCond,
        helpTopic: HELP_TOPIC.offline,
      };
    }

    var s = o.status || {};
    var sht = o.sht40Status || {};
    var effTemp = (sht.temperature && sht.temperature !== 'unknown') ? sht.temperature : s.temperature;
    var effHumidity = (sht.humidity && sht.humidity !== 'unknown') ? sht.humidity : s.humidity;
    var problems = [];
    var actions = [];
    var tone = 'ok';
    var co2Danger = s.co2 === 'high' && o.values && o.values.co2 >= o.co2DangerAt;

    if (s.co2 === 'high') {
      problems.push(co2Danger ? 'CO₂ สูงระดับแจ้งเตือน' : 'CO₂ สูงกว่าเกณฑ์');
      if (co2Danger) tone = 'alert';
    }
    if (effTemp === 'high') { problems.push('ร้อนเกินไป'); }
    if (effTemp === 'low') { problems.push('เย็นเกินไป'); }
    if (effHumidity === 'low') { problems.push(hCond.label || 'อากาศแห้ง'); }
    if (effHumidity === 'high') { problems.push('ชื้นเกินไป'); }

    ['mister'].forEach(function (key) {
      var p = o[key] || {};
      if (p.unreachable) {
        actions.push('ติดต่อปลั๊ก' + DEVICE[key] + 'ไม่ได้');
        if (tone === 'ok') tone = 'warn';
      } else if (!p.known) {
        actions.push('ไม่ทราบสถานะปลั๊ก' + DEVICE[key]);
        if (tone === 'ok') tone = 'warn';
      } else {
        actions.push('ปลั๊ก' + DEVICE[key] + (p.on ? 'เปิดอยู่' : 'ปิดอยู่'));
      }
    });

    // ระบุชื่อค่าที่ขาดให้ชัด (เช่น SCD40 ไม่ส่งค่า → ขาดแค่ CO₂) แทนข้อความกว้างๆ ว่า "ข้อมูลไม่ครบ"
    var effStatus = { co2: s.co2, temperature: effTemp, humidity: effHumidity };
    var missing = Object.keys(METRIC_NAME).filter(function (key) {
      return CLASSIFIED.indexOf(effStatus[key]) === -1;
    }).map(function (key) { return METRIC_NAME[key]; });
    if (missing.length) {
      problems.push('ยังไม่ได้รับค่า ' + joinThai(missing));
    }

    var helpTopic = helpTopicFor({
      co2: s.co2,
      temperature: effTemp,
      humidity: effHumidity,
      plugKnown: !!(o.mister && o.mister.known),
      hasMissing: missing.length > 0,
    });

    if (problems.length === 0) {
      return {
        tone: tone,
        title: 'สภาพโรงเรือนเหมาะกับเห็ด (' + tCond.label + ' · ' + hCond.label + ')',
        text: actions.join(' · '),
        tempCond: tCond,
        humidCond: hCond,
        helpTopic: helpTopic,
      };
    }

    if (tone === 'ok') tone = 'warn';
    return {
      tone: tone,
      title: problems.join(' · '),
      text: actions.join(' · '),
      tempCond: tCond,
      humidCond: hCond,
      helpTopic: helpTopic,
    };
  }

  return {
    SITUATION: SITUATION,
    REASON: REASON,
    TARGET: TARGET,
    STATUS: STATUS,
    HELP_TOPIC: HELP_TOPIC,
    tempCondition: tempCondition,
    humidityCondition: humidityCondition,
    mistDensity: mistDensity,
    thermometerLevel: thermometerLevel,
    effectiveValues: effectiveValues,
    metricStatus: metricStatus,
    connection: connection,
    value: value,
    situation: situation,
    reasons: reasons,
    target: target,
    actionSummary: actionSummary,
    fullTime: fullTime,
    shortTime: shortTime,
    duration: duration,
    relativeTime: relativeTime,
    relativeTimeShort: relativeTimeShort,
    gauge: gauge,
    normalRange: normalRange,
    summary: summary,
  };
});
