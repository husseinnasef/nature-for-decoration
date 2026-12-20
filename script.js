/* Nature For Natural Decoration — interactions */

(function () {
  'use strict';

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- falling leaves ---------- */
  (function leaves() {
    if (reduce) return;
    var canvas = document.getElementById('leaves');
    if (!canvas) return;
    var ctx = canvas.getContext('2d');
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = 0, h = 0;
    var items = [];
    var greens = ['#6FA84B', '#4F8B3B', '#8CBE63', '#3C6B45', '#A8CC7A'];

    // leaf path (normalised 0..1)
    var leaf = new Path2D('M0.5 0C0.78 0.16 0.98 0.42 0.98 0.64C0.98 0.85 0.76 1 0.5 1C0.24 1 0.02 0.85 0.02 0.64C0.02 0.42 0.22 0.16 0.5 0Z');
    var rib = new Path2D('M0.5 0.06L0.5 0.95');

    function make(seedY) {
      var size = 9 + Math.random() * 15;
      return {
        x: Math.random(),
        y: seedY === undefined ? Math.random() : seedY,
        s: size,
        vy: (12 + Math.random() * 24) / (window.innerHeight || 800),
        amp: 12 + Math.random() * 26,
        ph: Math.random() * Math.PI * 2,
        phs: 0.4 + Math.random() * 0.7,
        rot: Math.random() * Math.PI * 2,
        rotv: (Math.random() - 0.5) * 0.9,
        c: greens[(Math.random() * greens.length) | 0],
        a: 0.24 + Math.random() * 0.3
      };
    }

    function resize() {
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var target = Math.max(7, Math.min(20, Math.round(w / 78)));
      items = [];
      for (var i = 0; i < target; i++) items.push(make());
    }

    function draw(dt, t) {
      ctx.clearRect(0, 0, w, h);
      for (var i = 0; i < items.length; i++) {
        var p = items[i];
        p.y += p.vy * dt;
        p.ph += p.phs * dt;
        p.rot += p.rotv * dt;
        if (p.y > 1.08) { items[i] = make(-0.1); continue; }

        var x = p.x * w + Math.sin(p.ph) * p.amp;
        var y = p.y * h;

        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(p.rot);
        ctx.scale(p.s, p.s);
        ctx.globalAlpha = p.a;
        ctx.fillStyle = p.c;
        ctx.fill(leaf);
        ctx.globalAlpha = p.a * 0.45;
        ctx.strokeStyle = '#123A20';
        ctx.lineWidth = 0.03;
        ctx.stroke(rib);
        ctx.restore();
      }
    }

    var last = 0, raf = 0, running = true;
    function loop(ts) {
      if (!running) return;
      var dt = Math.min((ts - last) / 1000 || 0.016, 0.05);
      last = ts;
      draw(dt, ts / 1000);
      raf = requestAnimationFrame(loop);
    }

    resize();
    raf = requestAnimationFrame(function (ts) { last = ts; loop(ts); });

    var rt;
    window.addEventListener('resize', function () {
      clearTimeout(rt);
      rt = setTimeout(resize, 200);
    });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        running = false;
        cancelAnimationFrame(raf);
      } else if (!running) {
        running = true;
        last = performance.now();
        raf = requestAnimationFrame(loop);
      }
    });
  })();

  /* ---------- header state ---------- */
  var header = document.getElementById('header');
  function onScroll() {
    if (!header) return;
    header.classList.toggle('is-stuck', window.scrollY > 24);
  }
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- mobile nav ---------- */
  var toggle = document.getElementById('navToggle');
  var nav = document.getElementById('nav');
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var open = document.body.classList.toggle('nav-open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    nav.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') {
        document.body.classList.remove('nav-open');
        toggle.setAttribute('aria-expanded', 'false');
      }
    });
  }

  /* ---------- reveal on scroll ---------- */
  var reveals = Array.prototype.slice.call(document.querySelectorAll('.reveal'));
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          var el = en.target;
          var siblings = Array.prototype.slice.call(el.parentElement.children).filter(function (c) {
            return c.classList && c.classList.contains('reveal');
          });
          var i = siblings.indexOf(el);
          el.style.transitionDelay = (i > 0 ? Math.min(i, 5) * 70 : 0) + 'ms';
          el.classList.add('in');
          io.unobserve(el);
        }
      });
    }, { threshold: 0.14, rootMargin: '0px 0px -8% 0px' });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('in'); });
  }

  /* ---------- gallery lightbox ---------- */
  var lb = document.getElementById('lightbox');
  var lbImg = document.getElementById('lbImg');
  var lbCap = document.getElementById('lbCap');
  var lbClose = document.getElementById('lbClose');

  function closeLb() {
    if (!lb) return;
    lb.hidden = true;
    document.body.style.overflow = '';
  }

  Array.prototype.forEach.call(document.querySelectorAll('.shot'), function (btn) {
    btn.addEventListener('click', function () {
      lbImg.src = btn.getAttribute('data-src');
      lbImg.alt = btn.querySelector('img') ? btn.querySelector('img').alt : '';
      lbCap.textContent = btn.getAttribute('data-cap') || '';
      lb.hidden = false;
      document.body.style.overflow = 'hidden';
      lbClose.focus();
    });
  });
  if (lbClose) lbClose.addEventListener('click', closeLb);
  if (lb) lb.addEventListener('click', function (e) { if (e.target === lb) closeLb(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeLb(); });

  /* ---------- year ---------- */
  var y = document.getElementById('year');
  if (y) y.textContent = String(new Date().getFullYear());
})();
