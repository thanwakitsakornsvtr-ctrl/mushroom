/* 24-Hour Sensor History Chart (Chart.js wrapper) */
(function (root) {
  'use strict';

  function pointEffective(p) {
    var hasShtT = p.sht40Temperature !== null && p.sht40Temperature !== undefined && !isNaN(p.sht40Temperature);
    var hasShtH = p.sht40Humidity !== null && p.sht40Humidity !== undefined && !isNaN(p.sht40Humidity);
    return {
      temperature: hasShtT ? p.sht40Temperature : p.temperature,
      humidity: hasShtH ? p.sht40Humidity : p.humidity,
      co2: p.co2
    };
  }

  function formatChartTime(iso) {
    try {
      return new Date(iso).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' });
    } catch (e) {
      return iso;
    }
  }

  function avgBucket(prev, next, count) {
    return count === 0 || prev === null || prev === undefined
      ? next
      : Math.round(((prev * count + next) / (count + 1)) * 10) / 10;
  }

  function makeGradient(ctx, rgb) {
    var grad = ctx.createLinearGradient(0, 0, 0, 320);
    grad.addColorStop(0, 'rgba(' + rgb + ', 0.20)');
    grad.addColorStop(1, 'rgba(' + rgb + ', 0.01)');
    return grad;
  }

  function makeDataset(label, data, color, grad, hidden) {
    return {
      label: label,
      data: data,
      borderColor: color,
      backgroundColor: grad,
      fill: true,
      hidden: !!hidden,
      tension: 0.25,
      pointRadius: 0,
      pointHoverRadius: 5,
      pointHoverBackgroundColor: color,
      borderWidth: 2
    };
  }

  function create(opts) {
    var canvas = document.getElementById(opts.canvasId);
    var notice = document.getElementById('chart-notice');
    function showNotice(text, fail) {
      if (!notice) return;
      notice.textContent = text;
      notice.classList.toggle('chart-notice--fail', !!fail);
      notice.hidden = !text;
    }
    if (!canvas) return null;
    if (typeof Chart === 'undefined') {
      // โหลดไลบรารีกราฟไม่ขึ้น (เน็ตหลุด/ถูกบล็อก) — บอกผู้ใช้ และปิดแท็บที่ใช้ไม่ได้
      showNotice('โหลดกราฟไม่สำเร็จ ลองรีเฟรชหน้านี้ — ดูตัวเลขย้อนหลังได้จากตาราง "ประวัติล่าสุด" ด้านล่าง', true);
      canvas.style.display = 'none';
      Array.prototype.forEach.call(document.querySelectorAll('[data-chart-metric]'), function (tab) { tab.disabled = true; });
      var rangeFail = document.getElementById('chart-range');
      if (rangeFail) rangeFail.textContent = '';
      return null;
    }
    var ctx = canvas.getContext('2d');

    var css = getComputedStyle(document.documentElement);
    function token(name) { return css.getPropertyValue(name).trim(); }

    var cCo2 = token('--color-metric-co2');
    var cTemp = token('--color-metric-temp');
    var cHumid = token('--color-metric-humid');
    var cText = token('--color-text');
    var cMuted = token('--color-text-muted');
    var cFaint = token('--color-text-faint');
    var cSurface = token('--color-surface');
    var cBorder = token('--color-border');
    var fontNum = token('--font-number');
    var fontBody = token('--font-body');

    var bucketMs = (opts.bucketSeconds || 300) * 1000;
    var maxChartPoints = Math.ceil(24 * 3600 * 1000 / bucketMs);
    var bucketKeys = [];
    var bucketCounts = [];

    function bucketOf(iso) { return Math.floor(new Date(iso).getTime() / bucketMs); }

    var series = opts.series || [];
    series.forEach(function (p) {
      bucketKeys.push(bucketOf(p.t));
      bucketCounts.push(p.n || 1);
    });

    var METRICS = [
      { key: 'temperature', unit: '°C',  axis: 'อุณหภูมิ (°C)',          name: 'อุณหภูมิ',        digits: 1 },
      { key: 'humidity',    unit: '%',   axis: 'ความชื้นสัมพัทธ์ (%)',   name: 'ความชื้นสัมพัทธ์', digits: 1 },
      { key: 'co2',         unit: 'ppm', axis: 'อากาศ CO₂ (ppm)',        name: 'อากาศ CO₂',        digits: 0 }
    ];
    var activeIndex = 0;
    var thresholds = opts.thresholds || {};

    /* แถบ "ช่วงที่เหมาะสม" / "เพดาน" จางๆ ในกราฟ — วาดใต้เส้นข้อมูล
       - อุณหภูมิ, ความชื้น: พื้นเขียวบาง + เส้นประขอบบน/ล่าง
       - CO₂: มีแต่เพดาน — เหนือเส้นเป็นพื้นแดงบาง + เส้นประสีเตือน
       ป้ายข้อความเลือกตำแหน่งที่ "ไม่ชนเส้นข้อมูล" (ลองหลายตำแหน่งก่อน) */
    function hasData(arr) {
      return arr.some(function (v) { return v !== null && v !== undefined && !isNaN(v); });
    }

    function labelFits(c, box) {
      var ds = c.data.datasets[activeIndex];
      var xs = c.scales.x, ys = c.scales.y, area = c.chartArea;
      if (box.top < area.top || box.bottom > area.bottom || box.left < area.left || box.right > area.right) return false;
      var pad = 4;
      var prevX = null, prevY = null;
      for (var i = 0; i < ds.data.length; i++) {
        var v = ds.data[i];
        if (v === null || v === undefined || isNaN(v)) { prevX = null; continue; }
        var px = xs.getPixelForValue(i), py = ys.getPixelForValue(v);
        if (px >= box.left - pad && px <= box.right + pad && py >= box.top - pad && py <= box.bottom + pad) return false;
        if (prevX !== null && px >= box.left - pad && prevX <= box.right + pad) {   // เส้นที่พาดผ่านระหว่างจุด
          var lo = Math.min(py, prevY), hi = Math.max(py, prevY);
          if (hi >= box.top - pad && lo <= box.bottom + pad && (lo < box.top || hi > box.bottom)) return false;
        }
        prevX = px; prevY = py;
      }
      return true;
    }

    function drawLabel(c, text, color, lines) {
      // lines: [{ y, sides: ['above','below'] }] — ลองไล่ตามลำดับ ถ้าชนหมดใช้ป้ายพื้นทึบแทน
      var g = c.ctx, area = c.chartArea, h = 14, w = g.measureText(text).width, m = 8;
      var anchors = [
        { x: area.right - m - w, align: 'right' },
        { x: area.left + m, align: 'left' },
        { x: area.left + (area.width - w) / 2, align: 'center' }
      ];
      var tries = [];
      lines.forEach(function (ln) {
        ln.sides.forEach(function (side) {
          anchors.forEach(function (a) {
            var top = side === 'above' ? ln.y - 4 - h : ln.y + 4;
            tries.push({ left: a.x, right: a.x + w, top: top, bottom: top + h });
          });
        });
      });
      var pick = null;
      for (var i = 0; i < tries.length; i++) { if (labelFits(c, tries[i])) { pick = tries[i]; break; } }
      var solid = false;
      if (!pick) {
        solid = true;
        pick = tries.filter(function (t) { return t.top >= area.top && t.bottom <= area.bottom; })[0] || tries[0];
      }
      g.save();
      if (solid) {
        g.fillStyle = 'rgba(255, 253, 249, 0.92)';
        g.fillRect(pick.left - 4, pick.top - 1, w + 8, h + 2);
      }
      g.fillStyle = color;
      g.textAlign = 'left';
      g.textBaseline = 'top';
      g.fillText(text, pick.left, pick.top);
      g.restore();
    }

    var normalBand = {
      id: 'normalBand',
      beforeDatasetsDraw: function (c) {
        var m = METRICS[activeIndex];
        var t = thresholds[m.key];
        if (!t || !hasData(c.data.datasets[activeIndex].data)) return;   // ยังไม่มีข้อมูล = ไม่วาดแถบให้ดูเหมือนกราฟจริง
        var y = c.scales.y, area = c.chartArea, g = c.ctx;
        g.save();
        g.font = '600 12px ' + fontNum;
        if (m.key === 'co2') {
          var ceil = y.getPixelForValue(t.normalMax);
          if (ceil > area.bottom) { g.restore(); return; }
          var top = Math.max(ceil, area.top);
          g.fillStyle = 'rgba(194, 54, 43, 0.07)';
          g.fillRect(area.left, area.top, area.width, top - area.top);
          if (ceil >= area.top) {
            g.strokeStyle = 'rgba(194, 54, 43, 0.5)';
            g.lineWidth = 1;
            g.setLineDash([5, 4]);
            g.beginPath();
            g.moveTo(area.left, Math.round(ceil) + 0.5);
            g.lineTo(area.right, Math.round(ceil) + 0.5);
            g.stroke();
            g.setLineDash([]);
          }
          // ป้ายวาดบน canvas ตัดบรรทัดเองไม่ได้ — จอแคบ (มือถือ) ใช้ข้อความสั้น คำอธิบายเต็มยังอยู่ใน #chart-range เหนือกราฟ
          var ceilText = 'เพดาน ' + t.normalMax.toLocaleString('en-US') + ' ' + m.unit;
          var ceilLong = ceilText + ' · เกินแล้วอากาศอับ ควรระบายอากาศ';
          drawLabel(c, g.measureText(ceilLong).width <= area.width - 16 ? ceilLong : ceilText, 'rgba(138, 42, 16, 0.9)',
            [{ y: Math.max(ceil, area.top), sides: ['below', 'above'] }]);
        } else {
          var topPx = y.getPixelForValue(t.normalMax);
          var botPx = y.getPixelForValue(t.normalMin);
          var bandTop = Math.max(topPx, area.top), bandBot = Math.min(botPx, area.bottom);
          if (bandBot <= bandTop) { g.restore(); return; }
          g.fillStyle = 'rgba(46, 125, 82, 0.08)';
          g.fillRect(area.left, bandTop, area.width, bandBot - bandTop);
          g.strokeStyle = 'rgba(46, 125, 82, 0.4)';
          g.lineWidth = 1;
          g.setLineDash([5, 4]);
          g.beginPath();
          if (topPx >= area.top) { g.moveTo(area.left, Math.round(topPx) + 0.5); g.lineTo(area.right, Math.round(topPx) + 0.5); }
          if (botPx <= area.bottom) { g.moveTo(area.left, Math.round(botPx) + 0.5); g.lineTo(area.right, Math.round(botPx) + 0.5); }
          g.stroke();
          g.setLineDash([]);
          drawLabel(c, 'เหมาะสม ' + t.normalMin + '–' + t.normalMax + ' ' + m.unit, 'rgba(31, 94, 60, 0.9)',
            [{ y: bandTop, sides: ['above', 'below'] }, { y: bandBot, sides: ['below', 'above'] }]);
        }
        g.restore();
      }
    };

    var chart = new Chart(ctx, {
      type: 'line',
      data: {
        labels: series.map(function (p) { return formatChartTime(p.t); }),
        datasets: [
          makeDataset('อุณหภูมิ', series.map(function (p) { return pointEffective(p).temperature; }), cTemp, makeGradient(ctx, token('--color-metric-temp-rgb')), false),
          makeDataset('ความชื้นสัมพัทธ์', series.map(function (p) { return pointEffective(p).humidity; }), cHumid, makeGradient(ctx, token('--color-metric-humid-rgb')), true),
          makeDataset('อากาศ CO₂', series.map(function (p) { return pointEffective(p).co2; }), cCo2, makeGradient(ctx, token('--color-metric-co2-rgb')), true)
        ]
      },
      plugins: [normalBand],
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: cSurface,
            titleColor: cText,
            bodyColor: cMuted,
            borderColor: cBorder,
            borderWidth: 1,
            padding: 12,
            cornerRadius: 8,
            titleFont: { family: fontBody, weight: '600', size: 12 },
            bodyFont: { family: fontNum, size: 13 },
            callbacks: {
              title: function (items) { return items[0].label; },
              label: function (item) {
                var m = METRICS[activeIndex];
                return ' ' + item.dataset.label + ': ' + item.formattedValue + ' ' + m.unit;
              }
            }
          }
        },
        scales: {
          x: {
            ticks: { maxTicksLimit: 6, autoSkipPadding: 10, color: cFaint, font: { family: fontNum, size: 12 }, maxRotation: 0 },
            grid: { color: cBorder, drawBorder: false },
            border: { display: false }
          },
          y: {
            position: 'left',
            title: { display: true, text: METRICS[0].axis, color: cFaint, font: { size: 12, family: fontNum } },
            ticks: { color: cFaint, font: { family: fontNum, size: 12 } },
            grid: { color: cBorder, drawBorder: false },
            border: { display: false }
          }
        },
        animation: false,
        normalized: true
      }
    });

    function addReading(reading) {
      var key = bucketOf(reading.createdAt);
      var last = bucketKeys.length - 1;
      var sets = chart.data.datasets;
      var eff = pointEffective(reading);
      var values = [eff.temperature, eff.humidity, eff.co2].map(function (v) { return Math.round(Number(v) * 10) / 10; });

      if (last >= 0 && bucketKeys[last] === key) {
        var n = bucketCounts[last];
        for (var i = 0; i < 3; i++) sets[i].data[last] = avgBucket(sets[i].data[last], values[i], n);
        bucketCounts[last] = n + 1;
        return;
      }

      bucketKeys.push(key);
      bucketCounts.push(1);
      chart.data.labels.push(formatChartTime(new Date(key * bucketMs).toISOString()));
      for (var j = 0; j < 3; j++) sets[j].data.push(values[j]);

      while (bucketKeys.length > maxChartPoints) {
        bucketKeys.shift();
        bucketCounts.shift();
        chart.data.labels.shift();
        sets.forEach(function (ds) { ds.data.shift(); });
      }
    }

    /* ── แท็บเลือกค่า: แสดงทีละค่า ─────────────────────────────── */
    var tabs = Array.prototype.slice.call(document.querySelectorAll('[data-chart-metric]'));
    var panel = document.getElementById('chart-panel');
    var rangeEl = document.getElementById('chart-range');

    function updateRange() {
      var m = METRICS[activeIndex];
      var vals = chart.data.datasets[activeIndex].data.filter(function (v) { return v !== null && v !== undefined && !isNaN(v); });
      if (!vals.length) {
        if (rangeEl) rangeEl.textContent = '';
        showNotice('ยังไม่มีข้อมูลย้อนหลัง 24 ชั่วโมง — กราฟจะแสดงเมื่อโรงเรือนส่งค่าเข้ามา', false);
        return;
      }
      showNotice('', false);
      var lo = Math.min.apply(null, vals), hi = Math.max.apply(null, vals);
      var t = thresholds[m.key];
      if (!rangeEl) return;
      var ideal = !t ? '' : (m.key === 'co2'
        ? ' · เพดาน ' + t.normalMax.toLocaleString('en-US') + ' ' + m.unit + ' (เกินแล้วอากาศอับ ก้านเห็ดยาว หมวกเล็ก)'
        : ' · ช่วงเหมาะสม ' + t.normalMin + '–' + t.normalMax + ' ' + m.unit);
      rangeEl.textContent = m.name + ' 24 ชม. ต่ำสุด ' + lo.toFixed(m.digits) + ' · สูงสุด ' + hi.toFixed(m.digits) + ' ' + m.unit + ideal;
    }

    function fitAxisToBand(index) {
      var t = thresholds[METRICS[index].key];
      var y = chart.options.scales.y;
      if (t && METRICS[index].key === 'co2') {
        delete y.suggestedMin;
        y.suggestedMax = t.normalMax * 1.15;
      } else if (t) {
        var pad = (t.normalMax - t.normalMin) * 0.15;
        y.suggestedMin = t.normalMin - pad;
        y.suggestedMax = t.normalMax + pad;
      } else {
        delete y.suggestedMin;
        delete y.suggestedMax;
      }
    }

    function setMetric(index, focusTab) {
      activeIndex = index;
      fitAxisToBand(index);
      chart.data.datasets.forEach(function (ds, i) { ds.hidden = i !== index; });
      chart.options.scales.y.title.text = METRICS[index].axis;
      chart.update('none');
      tabs.forEach(function (tab, i) {
        var on = i === index;
        tab.setAttribute('aria-selected', on ? 'true' : 'false');
        tab.tabIndex = on ? 0 : -1;
      });
      if (focusTab && tabs[index]) tabs[index].focus();
      if (panel && tabs[index]) panel.setAttribute('aria-labelledby', tabs[index].id);
      canvas.setAttribute('aria-label', 'กราฟ' + METRICS[index].name + 'ย้อนหลัง 24 ชั่วโมง');
      updateRange();
    }

    tabs.forEach(function (tab, i) {
      tab.addEventListener('click', function () { setMetric(i, false); });
      tab.addEventListener('keydown', function (e) {
        var next = null;
        if (e.key === 'ArrowRight') next = (i + 1) % tabs.length;
        else if (e.key === 'ArrowLeft') next = (i - 1 + tabs.length) % tabs.length;
        else if (e.key === 'Home') next = 0;
        else if (e.key === 'End') next = tabs.length - 1;
        if (next === null) return;
        e.preventDefault();
        setMetric(next, true);
      });
    });
    fitAxisToBand(activeIndex);
    chart.update('none');
    updateRange();

    return {
      addReading: function (reading) { addReading(reading); updateRange(); },
      update: function () { chart.update('none'); },
      resize: function () { chart.resize(); }
    };
  }

  root.DashboardChart = { create: create };
})(window);
