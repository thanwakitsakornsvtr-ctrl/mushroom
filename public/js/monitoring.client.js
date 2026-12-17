/* Live diagnostics updater for /monitoring (reuses /api/sensors/events SSE) */
(function () {
  var refreshBtn = document.getElementById('mon-refresh-btn');
  if (refreshBtn) {
    refreshBtn.addEventListener('click', function () {
      refreshBtn.disabled = true;
      refreshBtn.textContent = 'กำลังรีเฟรช…';
      window.location.reload();
    });
  }

  var sensorBadge = document.querySelector('[data-role="mon-sensor-badge"]');
  var sensorMeta = document.querySelector('[data-role="mon-sensor-meta"]');
  var espBadge = document.querySelector('[data-role="mon-esp32-badge"]');

  // labels.js ประกาศตัวเองเป็น window.Labels (L ตัวใหญ่) — เดิมเช็ก window.labels ทำให้หน้านี้ไม่เคยอัปเดตสด
  var Labels = window.Labels;
  if (typeof EventSource === 'undefined' || !Labels) return;
  if (window.NavStatus) window.NavStatus.useExternalFeed();

  var es = new EventSource('/api/sensors/events');

  es.addEventListener('reading', function (ev) {
    try {
      var data = JSON.parse(ev.data);
      if (!data || !data.createdAt) return;
      var hasShtT = data.sht40Temperature !== null && data.sht40Temperature !== undefined;
      var hasShtH = data.sht40Humidity !== null && data.sht40Humidity !== undefined;

      if (window.NavStatus) window.NavStatus.update({ lastReadingAt: data.createdAt, connected: true });
      if (espBadge) {
        espBadge.className = 'status-badge status-badge--normal';
        espBadge.textContent = 'ออนไลน์ปกติ';
      }
      if (sensorBadge) {
        sensorBadge.className = 'status-badge status-badge--normal';
        sensorBadge.textContent = Labels.relativeTime(data.createdAt, Date.now());
      }
      if (sensorMeta) {
        var hasCo2 = data.co2 !== null && data.co2 !== undefined;
        var tTxt = hasShtT ? Labels.value('temperature', data.sht40Temperature) + ' °C' : '—';
        var hTxt = hasShtH ? Labels.value('humidity', data.sht40Humidity) + ' %' : '—';
        var cTxt = hasCo2 ? Labels.value('co2', data.co2) + ' ppm' : '—';
        sensorMeta.innerHTML = 'SHT40: <strong>' + tTxt + '</strong> / <strong>' + hTxt + '</strong> · CO₂: <strong>' + cTxt + '</strong>';
      }
    } catch (_) {
      // ignore malformed SSE payload
    }
  });

  es.onopen = function () {
    if (window.NavStatus) window.NavStatus.update({ connected: true });
  };
  es.onerror = function () {
    if (window.NavStatus) window.NavStatus.update({ connected: false });
  };
})();
