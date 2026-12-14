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

  var navDot = document.getElementById('connection-dot');
  var navLabel = document.getElementById('connection-label');
  var navUpdated = document.getElementById('nav-last-updated');
  var sensorBadge = document.querySelector('[data-role="mon-sensor-badge"]');
  var sensorMeta = document.querySelector('[data-role="mon-sensor-meta"]');
  var espBadge = document.querySelector('[data-role="mon-esp32-badge"]');

  if (typeof EventSource === 'undefined' || !window.labels) return;

  var es = new EventSource('/api/sensors/events');

  es.addEventListener('reading', function (ev) {
    try {
      var data = JSON.parse(ev.data);
      if (!data || !data.createdAt) return;
      var hasShtT = data.sht40Temperature !== null && data.sht40Temperature !== undefined;
      var hasShtH = data.sht40Humidity !== null && data.sht40Humidity !== undefined;

      if (navDot) {
        navDot.classList.remove('status-dot--offline');
        navDot.classList.add('status-dot--online');
      }
      if (navLabel) navLabel.textContent = 'ออนไลน์';
      if (navUpdated) navUpdated.textContent = window.labels.relativeTime(data.createdAt, Date.now());
      if (espBadge) {
        espBadge.className = 'status-badge status-badge--normal';
        espBadge.textContent = 'ออนไลน์ปกติ';
      }
      if (sensorBadge) {
        sensorBadge.className = 'status-badge status-badge--normal';
        sensorBadge.textContent = window.labels.relativeTime(data.createdAt, Date.now());
      }
      if (sensorMeta) {
        var hasCo2 = data.co2 !== null && data.co2 !== undefined;
        var tTxt = hasShtT ? window.labels.value('temperature', data.sht40Temperature) + ' °C' : '—';
        var hTxt = hasShtH ? window.labels.value('humidity', data.sht40Humidity) + ' %' : '—';
        var cTxt = hasCo2 ? window.labels.value('co2', data.co2) + ' ppm' : '—';
        sensorMeta.innerHTML = 'SHT40: <strong>' + tTxt + '</strong> / <strong>' + hTxt + '</strong> · CO₂: <strong>' + cTxt + '</strong>';
      }
    } catch (_) {
      // ignore malformed SSE payload
    }
  });

  es.onerror = function () {
    if (navDot) {
      navDot.classList.remove('status-dot--online');
      navDot.classList.add('status-dot--offline');
    }
    if (navLabel) navLabel.textContent = 'ขาดการเชื่อมต่อ';
  };
})();
