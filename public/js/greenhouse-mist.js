/* HTML5 Canvas 3D Volumetric Mist, Micro-Droplets & Interactive Depth Engine */
(function (root) {
  'use strict';

  var W = 800;
  var H = 450;

  function paletteFor(level) {
    if (level === 'good') return { rgb: '215, 252, 236', drop: '235, 255, 245' };
    if (level === 'too_wet') return { rgb: '190, 228, 255', drop: '220, 242, 255' };
    if (level === 'dry' || level === 'too_dry') return { rgb: '252, 220, 192', drop: '255, 236, 215' };
    return { rgb: '235, 232, 225', drop: '245, 242, 238' };
  }

  function bindParallax(sceneEl, bgEl) {
    if (!sceneEl || !bgEl) return;
    sceneEl.addEventListener('pointermove', function (e) {
      var rect = sceneEl.getBoundingClientRect();
      var nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      var ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      bgEl.style.transform = 'scale(1.04) translate3d(' + (-nx * 7).toFixed(1) + 'px, ' + (-ny * 4).toFixed(1) + 'px, 0)';
    });
    sceneEl.addEventListener('pointerleave', function () {
      bgEl.style.transform = 'scale(1.02) translate3d(0, 0, 0)';
    });
  }

  function createParticles() {
    var puffs = [];
    for (var i = 0; i < 22; i++) {
      puffs.push({
        x: 70 + Math.random() * 660,
        y: 100 + Math.random() * 310,
        r: 75 + Math.random() * 95,
        vx: (Math.random() - 0.5) * 0.28,
        vy: -0.05 - Math.random() * 0.14,
        phase: Math.random() * Math.PI * 2
      });
    }
    var droplets = [];
    for (var j = 0; j < 48; j++) {
      droplets.push({
        x: 120 + Math.random() * 560,
        y: 45 + Math.random() * 380,
        r: 1.2 + Math.random() * 2.2,
        vy: 0.28 + Math.random() * 0.55,
        vx: (Math.random() - 0.5) * 0.22
      });
    }
    return { puffs: puffs, droplets: droplets };
  }

  function drawPuffs(ctx, puffs, pal, baseAlpha, tick) {
    for (var i = 0; i < puffs.length; i++) {
      var p = puffs[i];
      p.x += p.vx + Math.sin(tick + p.phase) * 0.16;
      p.y += p.vy;
      if (p.y < 70) { p.y = 420; p.x = 100 + Math.random() * 600; }
      if (p.x < 50) p.x = 750;
      if (p.x > 750) p.x = 50;

      var pulse = 0.85 + 0.15 * Math.sin(tick * 1.4 + p.phase);
      var alpha = baseAlpha * 0.28 * pulse;
      var g = ctx.createRadialGradient(p.x, p.y, 6, p.x, p.y, p.r);
      g.addColorStop(0, 'rgba(' + pal.rgb + ', ' + alpha.toFixed(3) + ')');
      g.addColorStop(0.55, 'rgba(' + pal.rgb + ', ' + (alpha * 0.48).toFixed(3) + ')');
      g.addColorStop(1, 'rgba(' + pal.rgb + ', 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawDroplets(ctx, droplets, pal, baseAlpha, misting, tick) {
    var activeDrops = misting ? droplets.length : Math.floor(droplets.length * baseAlpha);
    ctx.fillStyle = 'rgba(' + pal.drop + ', ' + Math.min(0.82, baseAlpha * 0.78).toFixed(3) + ')';
    for (var k = 0; k < activeDrops; k++) {
      var d = droplets[k];
      d.y += d.vy * (misting ? 2.1 : 0.85);
      d.x += d.vx + Math.cos(tick + k) * 0.14;
      if (d.y > 435) {
        d.y = 42;
        d.x = misting
          ? (k % 2 === 0 ? 378 : 424) + (Math.random() - 0.5) * 110
          : 120 + Math.random() * 560;
      }
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function init(opts) {
    var canvas = opts.canvas;
    if (!canvas || !canvas.getContext) return;

    bindParallax(opts.sceneEl, opts.bgEl);
    if (root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    var ctx = canvas.getContext('2d');
    canvas.width = W;
    canvas.height = H;

    var particles = createParticles();
    var tick = 0;

    function frame() {
      if (!document.hidden) {
        tick += 0.015;
        ctx.clearRect(0, 0, W, H);
        var state = opts.getState();
        var pal = paletteFor(state.level);
        var baseAlpha = Math.min(0.90, Math.max(0.08, state.opacity));
        drawPuffs(ctx, particles.puffs, pal, baseAlpha, tick);
        drawDroplets(ctx, particles.droplets, pal, baseAlpha, state.misting, tick);
      }
      requestAnimationFrame(frame);
    }

    requestAnimationFrame(frame);
  }

  root.GreenhouseMist = { init: init };
})(window);
