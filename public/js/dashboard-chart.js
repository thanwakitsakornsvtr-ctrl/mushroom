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

  function makeDataset(label, data, color, grad, yAxisID) {
    return {
      label: label,
      data: data,
      borderColor: color,
      backgroundColor: grad,
      fill: true,
      yAxisID: yAxisID,
      tension: 0.25,
      pointRadius: 0,
      pointHoverRadius: 5,
      pointHoverBackgroundColor: color,
      borderWidth: 2
    };
  }

  function create(opts) {
    var canvas = document.getElementById(opts.canvasId);
    if (!canvas || typeof Chart === 'undefined') return null;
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

    var chart = new Chart(ctx, {
      type: 'line',
      data: {
        labels: series.map(function (p) { return formatChartTime(p.t); }),
        datasets: [
          makeDataset('อุณหภูมิ (°C)', series.map(function (p) { return pointEffective(p).temperature; }), cTemp, makeGradient(ctx, token('--color-metric-temp-rgb')), 'yTemp'),
          makeDataset('ความชื้นสัมพัทธ์ (%)', series.map(function (p) { return pointEffective(p).humidity; }), cHumid, makeGradient(ctx, token('--color-metric-humid-rgb')), 'yTemp'),
          makeDataset('อากาศ CO₂ (ppm)', series.map(function (p) { return pointEffective(p).co2; }), cCo2, makeGradient(ctx, token('--color-metric-co2-rgb')), 'yCo2')
        ]
      },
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
            cornerRadius: 12,
            titleFont: { family: fontBody, weight: '600', size: 12 },
            bodyFont: { family: fontNum, size: 13 },
            callbacks: {
              title: function (items) { return items[0].label; }
            }
          }
        },
        scales: {
          x: {
            ticks: { maxTicksLimit: 6, color: cFaint, font: { family: fontNum, size: 12 }, maxRotation: 0 },
            grid: { color: cBorder, drawBorder: false },
            border: { display: false }
          },
          yCo2: {
            position: 'right',
            title: { display: true, text: 'CO₂ (ppm)', color: cFaint, font: { size: 12, family: fontNum } },
            ticks: { color: cFaint, font: { family: fontNum, size: 12 } },
            grid: { drawOnChartArea: false, drawBorder: false },
            border: { display: false }
          },
          yTemp: {
            position: 'left',
            title: { display: true, text: '°C / %', color: cFaint, font: { size: 12, family: fontNum } },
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

    return {
      addReading: addReading,
      update: function () { chart.update('none'); },
      resize: function () { chart.resize(); }
    };
  }

  root.DashboardChart = { create: create };
})(window);
