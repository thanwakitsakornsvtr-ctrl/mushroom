(function () {
  'use strict';

  /* ── Constants ──────────────────────────────────────────────────── */
  /* คำแปล/รูปแบบเวลาใช้ร่วมกับ SSR อยู่ใน /js/labels.js */
  var Labels = window.Labels;

  /* ── Parse Initial SSR Data ─────────────────────────────────────── */
  var initialData = { latest: null, chartSeries: [], chartBucketSeconds: 300, stats: null, thresholds: {}, deviceId: null };
  try {
    var el = document.getElementById('initial-data');
    if (el) {
      var rawInitialData = (el.content && el.content.textContent)
        || el.textContent
        || el.innerHTML
        || '';
      if (rawInitialData.trim()) {
        initialData = JSON.parse(rawInitialData);
      }
    }
  } catch (e) {
    console.error('[Dashboard] Failed to parse initial data:', e);
  }

  var thresholds = initialData.thresholds || {};

  /* เวลาฝั่ง server (ชดเชย clock ของเครื่องที่เปิด dashboard ไม่ตรงกับ server) */
  var clockOffset = initialData.serverNow ? initialData.serverNow - Date.now() : 0;
  function serverNow() { return Date.now() + clockOffset; }

  var tableRows = initialData.tableRows || 5;
  var plugStaleSeconds = initialData.plugStaleSeconds || 90;
  var deviceOfflineSeconds = initialData.deviceOfflineSeconds || 60;
  var latestReading = initialData.latest || null;
  var lastReadingAt = latestReading ? latestReading.createdAt : null;
  var streamConnected = true;
  var eventSource = null;
  var co2DangerAt = initialData.co2DangerAt || 1500;
  var plugsByDevice = {};
  (initialData.plugs || []).forEach(function (p) { plugsByDevice[p.device] = p; });

  /* ── DOM References ─────────────────────────────────────────────── */
  var connectionDot   = document.getElementById('connection-dot');
  var connectionLabel = document.getElementById('connection-label');
  var navLastUpdated  = document.getElementById('nav-last-updated');
  var readingLastUpdated = document.getElementById('reading-last-updated');
  var historyTableBody = document.getElementById('history-table-body');
  var summaryEl       = document.getElementById('status-summary');
  var esp32Card       = document.getElementById('esp32-health-item');

  /* ── Utilities ──────────────────────────────────────────────────── */
  function formatThaiTime(iso) { return Labels.fullTime(iso); }

  function timeCell(iso) {
    var td = document.createElement('td');
    td.textContent = Labels.shortTime(iso, serverNow());
    td.title = Labels.fullTime(iso);
    return td;
  }

  /* ── Connection State ───────────────────────────────────────────── */
  function setConnectionState(online) {
    connectionDot.classList.toggle('status-dot--online', online && streamConnected);
    connectionDot.classList.toggle('status-dot--offline', !online || !streamConnected);
    connectionLabel.textContent = Labels.connection({ hasData: !!latestReading, online: online, connected: streamConnected });
  }

  /* "x นาทีที่แล้ว" ต้องนับใหม่เรื่อยๆ — เรียกจาก refreshLiveness ทุก 5 วิ */
  function renderLastUpdated() {
    [navLastUpdated, readingLastUpdated].forEach(function (element) {
      if (!element) return;
      element.textContent = lastReadingAt ? Labels.relativeTime(lastReadingAt, serverNow()) : 'ยังไม่มีข้อมูล';
      if (lastReadingAt) {
        element.title = formatThaiTime(lastReadingAt);
        if (element.tagName === 'TIME') element.dateTime = lastReadingAt;
      } else {
        element.removeAttribute('title');
        element.removeAttribute('datetime');
      }
    });
  }

  /* ESP32 เงียบเกิน deviceOfflineSeconds — การ์ดเป็นสีเทา ป้ายเป็น "ข้อมูลเก่า" และขึ้นแถบเตือน
     กันคนเข้าใจผิดว่าตัวเลขค้างเป็นค่าปัจจุบัน */
  function applyStale(stale) {
    document.querySelectorAll('.stat-card').forEach(function (card) {
      var hasValue = card.dataset.hasValue === 'true';
      var isStale = stale && hasValue;
      card.classList.toggle('stat-card--stale', isStale);
      var status = isStale || !hasValue ? 'unknown' : (card.dataset.status || 'unknown');
      var rawVal = card.dataset.rawValue !== undefined && card.dataset.rawValue !== '' ? Number(card.dataset.rawValue) : null;
      var metric = card.dataset.thresholdMetric || card.dataset.metric;

      var badgeColor = status;
      if (!isStale && hasValue && rawVal !== null) {
        if (metric === 'temperature') badgeColor = Labels.tempCondition(rawVal, false, true).badge;
        else if (metric === 'humidity') badgeColor = Labels.humidityCondition(rawVal, false, true).badge;
      }

      var marker = card.querySelector('[data-role="marker"]');
      if (marker) {
        marker.className = 'gauge__marker gauge__marker--' + badgeColor;
        marker.hidden = stale || !hasValue;
      }
      var badge = card.querySelector('[data-role="status"]');
      if (!badge) return;
      badge.className = 'status-badge status-badge--' + badgeColor;
      badge.textContent = Labels.metricStatus(metric, status, stale, hasValue, rawVal);
    });
  }

  /* ── ป้ายสรุปสถานะบนสุด (ประโยคมาจาก Labels.summary — ตัวเดียวกับ SSR) ── */
  function renderSummary(online) {
    if (!summaryEl) return;
    var now = serverNow();
    var sum = Labels.summary({
      hasData: !!latestReading,
      connected: streamConnected,
      stale: !online,
      staleSeconds: lastReadingAt ? Math.max(0, Math.round((now - new Date(lastReadingAt).getTime()) / 1000)) : 0,
      values: latestReading || {},
      status: latestReading ? latestReading.status : {},
      sht40Status: latestReading ? latestReading.sht40Status : null,
      co2DangerAt: co2DangerAt,
      mister: window.PlugView.brief(plugsByDevice.mister, now, plugStaleSeconds)
    });
    var cls = 'summary summary--' + sum.tone;
    if (summaryEl.className !== cls) summaryEl.className = cls;
    var title = summaryEl.querySelector('[data-role="title"]');
    var text = summaryEl.querySelector('[data-role="text"]');
    /* ตั้งเฉพาะตอนข้อความเปลี่ยน — กัน screen reader อ่านซ้ำทุก 5 วิ */
    if (title && title.textContent !== sum.title) title.textContent = sum.title;
    if (text && text.textContent !== sum.text) text.textContent = sum.text;

    var tempCondEl = summaryEl.querySelector('[data-role="temp-condition"]');
    if (tempCondEl && sum.tempCond) {
      tempCondEl.className = 'status-badge status-badge--' + sum.tempCond.badge;
      if (tempCondEl.textContent !== sum.tempCond.label) tempCondEl.textContent = sum.tempCond.label;
    }
    var humidCondEl = summaryEl.querySelector('[data-role="humidity-condition"]');
    if (humidCondEl && sum.humidCond) {
      humidCondEl.className = 'status-badge status-badge--' + sum.humidCond.badge;
      if (humidCondEl.textContent !== sum.humidCond.label) humidCondEl.textContent = sum.humidCond.label;
    }
  }

  /* ── โมเดล 2D โรงเรือนเห็ด (Scene Graph + Canvas Mist Engine) & ปรอทวัดอุณหภูมิ ── */
  var ghPanel = document.getElementById('greenhouse-2d');
  var mistCanvas = document.getElementById('gh-mist-canvas');
  var mistState = {
    opacity: 0.45,
    level: 'good',
    misting: false,
    stale: true
  };

  function renderGreenhouseModel(stale) {
    if (!ghPanel) return;
    var eff = Labels.effectiveValues(latestReading);
    var hasH = eff.humidity !== null && eff.humidity !== undefined && !isNaN(eff.humidity);
    var hasT = eff.temperature !== null && eff.temperature !== undefined && !isNaN(eff.temperature);

    var mist = Labels.mistDensity(eff.humidity, stale, hasH);
    var therm = Labels.thermometerLevel(eff.temperature, stale, hasT);

    var now = serverNow();
    var misterBrief = window.PlugView ? window.PlugView.brief(plugsByDevice.mister, now, plugStaleSeconds) : { known: false, on: false };
    var isMisting = Boolean(misterBrief.known && misterBrief.on && !stale);

    mistState.opacity = mist.opacity;
    mistState.level = mist.level;
    mistState.misting = isMisting;
    mistState.stale = stale;

    var scene = ghPanel.querySelector('[data-role="gh-scene"]');
    if (scene) {
      scene.className = 'gh-scene gh-scene--' + mist.level
        + ' gh-temp-tint--' + therm.zone
        + (isMisting ? ' is-misting' : '');
      scene.style.setProperty('--mist-opacity', String(mist.opacity));
    }

    var hudEl = ghPanel.querySelector('[data-role="gh-humidity-hud"]');
    if (hudEl) {
      hudEl.className = 'gh-floating-humidity gh-floating-humidity--' + mist.badge;
    }
    var hValEl = ghPanel.querySelector('[data-role="gh-humidity-value"]');
    if (hValEl) hValEl.textContent = hasH ? Labels.value('humidity', eff.humidity) : '—';
    var hBadgeEl = ghPanel.querySelector('[data-role="gh-humidity-badge"]');
    if (hBadgeEl) {
      hBadgeEl.className = 'status-badge status-badge--' + mist.badge;
      hBadgeEl.textContent = mist.label;
    }

    var nozzlePill = ghPanel.querySelector('[data-role="gh-nozzle-pill"]');
    if (nozzlePill) {
      nozzlePill.classList.toggle('gh-equip-pill--active', isMisting);
    }
    var nozzleText = ghPanel.querySelector('[data-role="gh-nozzle-text"]');
    if (nozzleText) {
      nozzleText.textContent = isMisting ? 'หัวพ่นหมอก: กำลังพ่นน้ำ' : 'หัวพ่นหมอก: ปิดพัก';
    }
    var sensorLed = ghPanel.querySelector('[data-role="gh-sensor-led"]');
    if (sensorLed) {
      sensorLed.setAttribute('fill', stale ? '#EF4444' : '#10B981');
    }

    var thermoEl = ghPanel.querySelector('[data-role="gh-thermo"]');
    if (thermoEl) {
      thermoEl.className = 'gh-thermo gh-thermo--' + therm.zone;
    }
    var tValEl = ghPanel.querySelector('[data-role="gh-temp-value"]');
    if (tValEl) tValEl.textContent = hasT ? Labels.value('temperature', eff.temperature) : '—';
    var tBadgeEl = ghPanel.querySelector('[data-role="gh-temp-badge"]');
    if (tBadgeEl) {
      tBadgeEl.className = 'status-badge status-badge--' + therm.badge;
      tBadgeEl.textContent = therm.label;
    }
    var fillEl = ghPanel.querySelector('[data-role="gh-thermo-fill"]');
    if (fillEl) {
      fillEl.style.height = therm.fillPct + '%';
    }
    var pointerEl = ghPanel.querySelector('[data-role="gh-thermo-pointer"]');
    if (pointerEl) {
      pointerEl.style.bottom = therm.fillPct + '%';
    }
  }

  /* ── HTML5 Canvas 3D Volumetric Mist (delegated to /js/greenhouse-mist.js) ── */
  function initMistCanvasEngine() {
    if (!window.GreenhouseMist || !mistCanvas) return;
    window.GreenhouseMist.init({
      canvas: mistCanvas,
      sceneEl: ghPanel ? ghPanel.querySelector('[data-role="gh-scene"]') : null,
      bgEl: ghPanel ? ghPanel.querySelector('[data-role="gh-parallax-bg"]') : null,
      getState: function () { return mistState; }
    });
  }

  /* ── Stat Card Update ───────────────────────────────────────────── */
  function updateStatCard(metric, value, status) {
    var card = document.querySelector('.stat-card[data-metric="' + metric + '"]');
    if (!card) return;

    var hasValue = value !== null && value !== undefined && !isNaN(value);
    var thresholdKey = card.dataset.thresholdMetric || metric;

    /* badge — applyStale() เป็นคนวาดจาก data-status และ data-raw-value (ให้ "ข้อมูลเก่า" ทับได้) */
    card.dataset.status = status || 'unknown';
    card.dataset.rawValue = hasValue ? String(value) : '';
    card.dataset.hasValue = hasValue ? 'true' : 'false';

    /* hero value — ตั้งค่าตรงๆ ไม่ทำ animation นับเลข (มือถือสเปคต่ำกระตุก) */
    var valueEl = card.querySelector('[data-role="value"]');
    if (valueEl) valueEl.textContent = hasValue ? Labels.value(metric, value) : '—';

    /* ตัวชี้บนเกจ (ถ้ามี) */
    var marker = card.querySelector('[data-role="marker"]');
    if (marker) {
      var g = Labels.gauge(thresholdKey, hasValue ? value : null, thresholds[thresholdKey]);
      marker.hidden = g.pos === null;
      if (g.pos !== null) marker.style.left = g.pos + '%';
    }
  }

  /* ── Min/Max 24 ชม. (ค่าตั้งต้นจาก SSR แล้วขยายตามค่าสด) ─────────── */
  var st = initialData.stats || {};
  var minMax = {
    co2:              { min: st.minCo2,              max: st.maxCo2 },
    temperature:      { min: st.minTemperature,      max: st.maxTemperature },
    humidity:         { min: st.minHumidity,         max: st.maxHumidity },
    sht40Temperature: { min: st.minSht40Temperature, max: st.maxSht40Temperature },
    sht40Humidity:    { min: st.minSht40Humidity,    max: st.maxSht40Humidity }
  };

  function renderMinMax(card, metric) {
    var minEl = card.querySelector('[data-role="min"]');
    var maxEl = card.querySelector('[data-role="max"]');
    if (minEl) minEl.textContent = Labels.value(metric, minMax[metric].min);
    if (maxEl) maxEl.textContent = Labels.value(metric, minMax[metric].max);
  }

  function initMinMax() {
    Object.keys(minMax).forEach(function (metric) {
      var card = document.querySelector('.stat-card[data-metric="' + metric + '"]');
      if (card) renderMinMax(card, metric);
    });
  }

  /* ── History Table ──────────────────────────────────────────────── */
  function prependHistoryRow(reading) {
    if (!historyTableBody) return;
    var emptyRow = historyTableBody.querySelector('.empty-row');
    if (emptyRow) emptyRow.parentElement.remove();

    var eff = Labels.effectiveValues(reading);
    var s40 = reading.sht40Status || {};
    var effTempSt = (s40.temperature && s40.temperature !== 'unknown') ? s40.temperature : reading.status.temperature;
    var effHumSt = (s40.humidity && s40.humidity !== 'unknown') ? s40.humidity : reading.status.humidity;

    var tr = document.createElement('tr');
    tr.className = 'row-new';
    tr.appendChild(timeCell(reading.createdAt));

    [
      { metric: 'temperature', val: eff.temperature, status: effTempSt },
      { metric: 'humidity', val: eff.humidity, status: effHumSt },
      { metric: 'co2', val: reading.co2, status: reading.status.co2 }
    ].forEach(function (item) {
      var td = document.createElement('td');
      td.className = 'status-' + (item.status || 'unknown');
      td.textContent = Labels.value(item.metric, item.val);
      tr.appendChild(td);
    });
    historyTableBody.prepend(tr);

    while (historyTableBody.rows.length > tableRows) {
      historyTableBody.deleteRow(historyTableBody.rows.length - 1);
    }
  }

  /* ── Apply incoming SSE reading ─────────────────────────────────── */
  /* แท็บถูกซ่อน (สลับแอป/ล็อกจอ) ไม่ต้องวาดหน้าจอ เก็บค่าล่าสุดไว้แล้ววาดทีเดียวตอนกลับมา — ประหยัด
     CPU/แบตมือถือ ส่วนข้อมูลกราฟยังสะสมต่อ */
  var pendingReading = null;

  function applyReading(reading) {
    latestReading = reading;
    lastReadingAt = reading.createdAt;
    addChartReading(reading);
    if (document.hidden) {
      pendingReading = reading;
      return;
    }
    renderReading(reading);
  }

  function renderReading(reading) {
    var eff = Labels.effectiveValues(reading);
    var s40 = reading.sht40Status || {};
    var effTempSt = (s40.temperature && s40.temperature !== 'unknown') ? s40.temperature : reading.status.temperature;
    var effHumSt = (s40.humidity && s40.humidity !== 'unknown') ? s40.humidity : reading.status.humidity;

    updateStatCard('temperature', eff.temperature, effTempSt);
    updateStatCard('humidity',    eff.humidity,    effHumSt);
    updateStatCard('co2',         reading.co2,     reading.status.co2);
    prependHistoryRow(reading);
    if (chart) chart.update();
    refreshLiveness();
  }

  document.addEventListener('visibilitychange', function () {
    if (document.hidden || !pendingReading) return;
    var r = pendingReading;
    pendingReading = null;
    renderReading(r);
    refreshLiveness();
  });

  /* ── Chart.js (delegated to /js/dashboard-chart.js) ────────────── */
  var chart = null;

  function addChartReading(reading) {
    if (chart) chart.addReading(reading);
  }

  /* ── Actuator cards ────────────────────────────────────────────── */
  /* ── Plug status cards (กฎการแสดงผลอยู่ใน /js/plug-view.js ใช้ร่วมกับ SSR) ── */
  function renderPlugCard(device) {
    var plug = plugsByDevice[device];
    var card = document.querySelector('.actuator-card[data-device="' + device + '"]');
    if (!plug || !card || !window.PlugView) return;
    var v = window.PlugView.describe(plug, serverNow(), plugStaleSeconds);
    if (!streamConnected) {
      v = { online: false, badge: 'unknown', text: 'ยังไม่ได้รับสถานะใหม่', meta: 'ข้อมูลล่าสุดที่ได้รับ · ' + v.meta, error: null };
    }

    var dot = card.querySelector('[data-role="dot"]');
    if (dot) {
      dot.classList.toggle('status-dot--online', v.online);
      dot.classList.toggle('status-dot--offline', !v.online);
    }
    var badge = card.querySelector('[data-role="state"]');
    if (badge) {
      badge.className = 'status-badge status-badge--' + v.badge;
      badge.textContent = v.text;
    }
    var meta = card.querySelector('[data-role="updated"]');
    if (meta) meta.textContent = v.meta;
    var err = card.querySelector('[data-role="error"]');
    if (err) {
      err.hidden = !v.error;
      err.textContent = v.error || '';
    }
  }

  function applyPlug(plug) {
    plugsByDevice[plug.device] = plug;
    renderPlugCard(plug.device);
    renderSummary(isDeviceOnline());
  }

  function isDeviceOnline() {
    if (!lastReadingAt) return false;
    return serverNow() - new Date(lastReadingAt).getTime() <= deviceOfflineSeconds * 1000;
  }

  /* ประเมินใหม่เป็นระยะ — ถ้า ESP32 เงียบไป หน้าจอต้องเปลี่ยนเป็นออฟไลน์/ไม่ทราบสถานะเอง
     ไม่ใช่ค้างค่าสุดท้ายไว้ */
  function refreshLiveness() {
    Object.keys(plugsByDevice).forEach(renderPlugCard);
    var online = isDeviceOnline();
    var isStale = !online || !streamConnected;
    setConnectionState(online);
    applyStale(isStale);
    renderGreenhouseModel(isStale);
    renderSummary(online);
    renderLastUpdated();
    renderEsp32Card(online);
  }

  /* ── การ์ดกล่องควบคุม ESP32 (ดูจากว่ายังส่งค่าเซนเซอร์มาอยู่ไหม) ──── */
  function renderEsp32Card(online) {
    if (!esp32Card) return;
    var dot = esp32Card.querySelector('[data-role="dot"]');
    if (dot) {
      dot.classList.toggle('status-dot--online', online && streamConnected);
      dot.classList.toggle('status-dot--offline', !online || !streamConnected);
    }
    var badge = esp32Card.querySelector('[data-role="state"]');
    if (badge) {
      badge.className = 'status-badge status-badge--' + (online && streamConnected ? 'normal' : 'unknown');
      badge.textContent = !latestReading ? 'ไม่มีข้อมูล' : (online && streamConnected ? 'ออนไลน์' : 'ขาดการติดต่อ');
    }
    var meta = esp32Card.querySelector('[data-role="meta"]');
    if (meta) meta.textContent = lastReadingAt ? 'อัปเดต ' + Labels.relativeTime(lastReadingAt, serverNow()) : 'ยังไม่เคยได้รับข้อมูล';
    if (latestReading && latestReading.deviceId) esp32Card.title = latestReading.deviceId;
  }

  /* ── Decision log ──────────────────────────────────────────────── */
  function prependDecisionRow(d) {
    var body = document.getElementById('decision-log-body');
    if (!body) return;
    var emptyRow = body.querySelector('.empty-row');
    if (emptyRow) emptyRow.remove();

    var tr = document.createElement('tr');
    tr.className = 'row-new';
    tr.appendChild(timeCell(d.ts));

    var situation = document.createElement('td');
    situation.className = 'cell-wrap';
    situation.textContent = Labels.situation(d.situation);
    situation.title = d.situation || '';
    tr.appendChild(situation);

    var action = document.createElement('td');
    action.className = 'cell-wrap';
    [
      { label: 'เครื่องพ่นน้ำ', value: d.targets.mister }
    ].forEach(function (item) {
      var chip = document.createElement('span');
      chip.className = 'target target--' + item.value;
      chip.textContent = Labels.target(item.value) + item.label;
      action.appendChild(chip);
      action.appendChild(document.createTextNode(' '));
    });
    action.title = 'เครื่องพ่นน้ำ: ' + Labels.target(d.targets.mister);
    tr.appendChild(action);

    var reasons = document.createElement('td');
    reasons.className = 'cell-wrap';
    reasons.textContent = Labels.reasons(d.reasons);
    reasons.title = (d.reasons || []).join(', ');
    tr.appendChild(reasons);
    body.prepend(tr);
    while (body.rows.length > tableRows) body.deleteRow(body.rows.length - 1);
  }

  /* ── SSE ────────────────────────────────────────────────────────── */
  function connectEvents() {
    if (eventSource) eventSource.close();
    if (navigator.onLine === false) {
      streamConnected = false;
      refreshLiveness();
      return;
    }
    var source = new EventSource('/api/sensors/events');
    eventSource = source;
    source.addEventListener('reading', function (event) {
      try {
        var reading = JSON.parse(event.data);
        applyReading(reading);
      } catch (e) {
        console.error('[Dashboard] SSE parse error:', e);
      }
    });
    source.addEventListener('plug', function (event) {
      try { applyPlug(JSON.parse(event.data)); } catch (e) { console.error('[Dashboard] SSE plug parse error:', e); }
    });
    source.addEventListener('control', function (event) {
      try { prependDecisionRow(JSON.parse(event.data)); } catch (e) { console.error('[Dashboard] SSE control parse error:', e); }
    });
    source.onopen = function () {
      streamConnected = true;
      refreshLiveness();
      // รับค่าล่าสุดอีกครั้ง เผื่อมีข้อมูลส่งมาตอนหน้าเว็บขาดการเชื่อมต่อ
      fetch('/api/sensors/latest', { cache: 'no-store', signal: AbortSignal.timeout(8000) })
        .then(function (response) { return response.ok ? response.json() : null; })
        .then(function (reading) {
          if (reading && (!latestReading || reading.id > latestReading.id)) applyReading(reading);
        })
        .catch(function () { /* คงข้อมูลเดิมไว้ และรอข้อมูลจากช่องทางสด */ });
      fetch('/api/system/plugs', { cache: 'no-store', signal: AbortSignal.timeout(8000) })
        .then(function (response) { return response.ok ? response.json() : null; })
        .then(function (data) {
          if (!data) return;
          data.plugs.forEach(function (plug) {
            var current = plugsByDevice[plug.device];
            if (!current || !current.reportedAt || (plug.reportedAt && plug.reportedAt >= current.reportedAt)) applyPlug(plug);
          });
        })
        .catch(function () { /* คงสถานะล่าสุดที่ได้รับไว้ */ });
    };
    source.onerror = function () {
      streamConnected = false;
      refreshLiveness();
    };
  }

  /* ── Init ───────────────────────────────────────────────────────── */
  /* Init 24h min/max from SSR stats */
  initMinMax();

  /* Build chart */
  chart = window.DashboardChart ? window.DashboardChart.create({
    canvasId: 'history-chart',
    series: initialData.chartSeries || [],
    bucketSeconds: initialData.chartBucketSeconds || 300
  }) : null;

  /* Set connection state + re-evaluate staleness periodically */
  refreshLiveness();
  initMistCanvasEngine();
  setInterval(refreshLiveness, 5000);

  /* Connect SSE */
  connectEvents();
  window.addEventListener('offline', function () {
    streamConnected = false;
    if (eventSource) eventSource.close();
    refreshLiveness();
  });
  window.addEventListener('online', connectEvents);

  /* ── Resize Chart.js เมื่อผู้ใช้เปิดพาเนลกราฟ 24 ชั่วโมง ──────── */
  var chartDetails = document.getElementById('chart-details');
  if (chartDetails) {
    chartDetails.addEventListener('panel:opened', function () {
      if (chart) chart.resize();
    });
  }

})();
