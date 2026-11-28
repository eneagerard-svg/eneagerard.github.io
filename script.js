(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- menu ---------- */
  var burger = document.querySelector('.burger');
  var menu = document.getElementById('menu');
  if (burger) burger.addEventListener('click', function () {
    var open = menu.classList.toggle('open');
    burger.setAttribute('aria-expanded', open);
  });
  function closeDD() {
    document.querySelectorAll('.dd.open').forEach(function (x) { x.classList.remove('open'); x.firstElementChild.setAttribute('aria-expanded', 'false'); });
  }
  document.querySelectorAll('.dd-btn').forEach(function (b) {
    b.addEventListener('click', function (e) {
      e.stopPropagation();
      var dd = b.parentElement, was = dd.classList.contains('open');
      closeDD();
      if (!was) { dd.classList.add('open'); b.setAttribute('aria-expanded', 'true'); }
    });
  });
  document.addEventListener('click', closeDD);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeDD(); });

  /* ---------- scroll progress ---------- */
  var bar = document.createElement('div');
  bar.id = 'progress';
  document.body.appendChild(bar);
  function onScroll() {
    var h = document.documentElement;
    var max = h.scrollHeight - h.clientHeight;
    bar.style.width = (max > 0 ? (h.scrollTop / max) * 100 : 0) + '%';
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- reveal ---------- */
  var els = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !reduce) {
    document.documentElement.classList.add('js-reveal');
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { threshold: 0.12 });
    els.forEach(function (el) { io.observe(el); });
  }

  /* ---------- cursor spotlight on cards ---------- */
  document.addEventListener('pointermove', function (e) {
    var c = e.target.closest && e.target.closest('.card');
    if (!c) return;
    var r = c.getBoundingClientRect();
    c.style.setProperty('--mx', (e.clientX - r.left) + 'px');
    c.style.setProperty('--my', (e.clientY - r.top) + 'px');
  });

  /* ---------- counters ---------- */
  document.querySelectorAll('[data-count]').forEach(function (el) {
    var target = +el.dataset.count;
    if (reduce || !('IntersectionObserver' in window)) { el.textContent = target; return; }
    var o = new IntersectionObserver(function (en) {
      if (!en[0].isIntersecting) return;
      o.disconnect();
      var t0 = performance.now(), dur = 1400;
      (function tick(t) {
        var p = Math.min((t - t0) / dur, 1), e = 1 - Math.pow(1 - p, 3);
        el.textContent = Math.round(target * e);
        if (p < 1) requestAnimationFrame(tick);
      })(t0);
    }, { threshold: 0.6 });
    o.observe(el);
  });

  /* ---------- typewriter ---------- */
  var typed = document.getElementById('typed');
  if (typed && !reduce) {
    var phrases = ['trade & the climate.', 'firm relocation.', 'environmental regulation.', 'emissions paradoxes.', 'pollution havens.'];
    var pi = 0, ci = phrases[0].length, del = true;
    (function loop() {
      var full = phrases[pi], delay;
      if (del) {
        ci--; delay = 28;
        if (ci <= 0) { del = false; pi = (pi + 1) % phrases.length; delay = 350; }
      } else {
        ci++; delay = 65;
        if (ci >= phrases[pi].length) { del = true; delay = 2000; }
      }
      typed.textContent = phrases[pi].slice(0, Math.max(ci, 0)) || '​';
      setTimeout(loop, delay);
    })();
    // first phrase stays for a moment, then starts deleting
  }

  /* ---------- globe ---------- */
  var canvas = document.getElementById('globe');
  if (!canvas) return;
  var ctx = canvas.getContext('2d');
  var W, H, R, dpr;
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    var r = canvas.getBoundingClientRect();
    W = r.width; H = r.height;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    R = Math.min(W, H) * 0.43;
  }
  resize();
  window.addEventListener('resize', resize);

  function vec(lat, lon) {
    lat *= Math.PI / 180; lon *= Math.PI / 180;
    return [Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon)];
  }
  var cities = [
    { n: 'Bordeaux', v: vec(44.84, -0.58), home: true, dx: -76, dy: 6 },
    { n: 'New York', v: vec(40.71, -74.0), dx: 10, dy: -8 },
    { n: 'Rome', v: vec(41.9, 12.5), dx: 12, dy: 4 },
    { n: 'Athens', v: vec(37.98, 23.73), dx: 10, dy: 16 },
    { n: 'Groningen', v: vec(53.22, 6.57), dx: 10, dy: -8 },
    { n: 'Castellón', v: vec(39.99, -0.04), dx: -78, dy: 20 }
  ];
  var N = 1500, pts = [], ga = Math.PI * (3 - Math.sqrt(5));
  for (var i = 0; i < N; i++) {
    var y = 1 - (i / (N - 1)) * 2, rr = Math.sqrt(1 - y * y), th = ga * i;
    pts.push([Math.cos(th) * rr, y, Math.sin(th) * rr]);
  }
  var tilt = 0.38, angle = -0.2;
  function rot(v) {
    var ca = Math.cos(angle), sa = Math.sin(angle);
    var x1 = v[0] * ca + v[2] * sa, z1 = -v[0] * sa + v[2] * ca, y1 = v[1];
    var ct = Math.cos(tilt), st = Math.sin(tilt);
    return [x1, y1 * ct - z1 * st, y1 * st + z1 * ct];
  }
  function proj(r, s) { return [W / 2 + r[0] * R * s, H / 2 - r[1] * R * s]; }
  function slerp(A, B, s, h) {
    var d = Math.max(-1, Math.min(1, A[0] * B[0] + A[1] * B[1] + A[2] * B[2]));
    var om = Math.acos(d), so = Math.sin(om);
    var k1 = Math.sin((1 - s) * om) / so, k2 = Math.sin(s * om) / so;
    var lift = 1 + h * Math.sin(Math.PI * s);
    return [(A[0] * k1 + B[0] * k2) * lift, (A[1] * k1 + B[1] * k2) * lift, (A[2] * k1 + B[2] * k2) * lift];
  }
  var home = cities[0];
  var arcs = cities.slice(1).map(function (c, i) {
    var d = Math.acos(Math.max(-1, Math.min(1, home.v[0] * c.v[0] + home.v[1] * c.v[1] + home.v[2] * c.v[2])));
    return { to: c, h: 0.1 + 0.32 * d / Math.PI, off: i * 0.19 };
  });

  var visible = true, last = performance.now();
  function draw(now) {
    var dt = Math.min(now - last, 50); last = now;
    if (!reduce) angle += dt * 0.00011;
    ctx.clearRect(0, 0, W, H);

    // atmosphere
    var g = ctx.createRadialGradient(W / 2, H / 2, R * 0.6, W / 2, H / 2, R * 1.15);
    g.addColorStop(0, 'rgba(46,230,197,0.0)');
    g.addColorStop(0.8, 'rgba(46,230,197,0.10)');
    g.addColorStop(1, 'rgba(91,140,255,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(W / 2, H / 2, R * 1.15, 0, 6.2832); ctx.fill();
    var g2 = ctx.createRadialGradient(W / 2 - R * 0.3, H / 2 - R * 0.35, R * 0.1, W / 2, H / 2, R);
    g2.addColorStop(0, 'rgba(40,90,140,0.35)'); g2.addColorStop(1, 'rgba(8,16,36,0.55)');
    ctx.fillStyle = g2; ctx.beginPath(); ctx.arc(W / 2, H / 2, R, 0, 6.2832); ctx.fill();
    ctx.strokeStyle = 'rgba(46,230,197,0.35)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(W / 2, H / 2, R, 0, 6.2832); ctx.stroke();

    // dots
    for (var i = 0; i < N; i++) {
      var r = rot(pts[i]);
      if (r[2] > 0) {
        var p = proj(r, 1);
        ctx.fillStyle = 'rgba(120,235,215,' + (0.12 + 0.6 * r[2]) + ')';
        ctx.fillRect(p[0] - 0.8, p[1] - 0.8, 1.6, 1.6);
      }
    }

    // arcs + particles
    var t = now * 0.00022;
    arcs.forEach(function (a) {
      var steps = 48, prev = null;
      ctx.lineWidth = 1.3;
      for (var k = 0; k <= steps; k++) {
        var s = k / steps, r = rot(slerp(home.v, a.to.v, s, a.h));
        var vis = r[2] > -0.02;
        var p = proj(r, 1);
        if (prev && vis && prev.vis) {
          ctx.strokeStyle = 'rgba(255,194,71,' + (0.18 + 0.4 * Math.sin(Math.PI * s)) + ')';
          ctx.beginPath(); ctx.moveTo(prev.p[0], prev.p[1]); ctx.lineTo(p[0], p[1]); ctx.stroke();
        }
        prev = { p: p, vis: vis };
      }
      // moving packet (trade flow)
      for (var q = 0; q < 2; q++) {
        var s2 = (t + a.off + q * 0.5) % 1, r2 = rot(slerp(home.v, a.to.v, s2, a.h));
        if (r2[2] > 0) {
          var p2 = proj(r2, 1);
          var gg = ctx.createRadialGradient(p2[0], p2[1], 0, p2[0], p2[1], 9);
          gg.addColorStop(0, 'rgba(255,230,160,1)'); gg.addColorStop(1, 'rgba(255,194,71,0)');
          ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(p2[0], p2[1], 9, 0, 6.2832); ctx.fill();
        }
      }
    });

    // cities
    ctx.font = '600 12px Inter, sans-serif';
    cities.forEach(function (c) {
      var r = rot(c.v);
      if (r[2] <= 0.02) return;
      var p = proj(r, 1), col = c.home ? '46,230,197' : '255,194,71';
      var pulse = (now * 0.0012 + (c.home ? 0 : 1.3)) % 2;
      ctx.strokeStyle = 'rgba(' + col + ',' + (0.55 * (1 - pulse / 2)) + ')';
      ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(p[0], p[1], 4 + pulse * 9, 0, 6.2832); ctx.stroke();
      ctx.fillStyle = 'rgb(' + col + ')'; ctx.shadowColor = 'rgb(' + col + ')'; ctx.shadowBlur = 12;
      ctx.beginPath(); ctx.arc(p[0], p[1], c.home ? 5 : 3.8, 0, 6.2832); ctx.fill();
      ctx.shadowBlur = 0;
      if (r[2] > 0.25) {
        ctx.fillStyle = 'rgba(235,242,255,' + Math.min(1, (r[2] - 0.2) * 2) + ')';
        ctx.fillText(c.n, p[0] + c.dx, p[1] + c.dy);
      }
    });
  }
  function frame(now) {
    if (visible) draw(now);
    if (!reduce) requestAnimationFrame(frame);
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (e) { visible = e[0].isIntersecting; }).observe(canvas);
  }
  if (reduce) draw(performance.now()); else requestAnimationFrame(frame);
})();
