(function () {
  'use strict';

  var RM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* ---------- year ---------- */
  var yr = $('#yr');
  if (yr) yr.textContent = new Date().getFullYear();

  /* ---------- reveal ---------- */
  var rvs = $$('.rv');
  if ('IntersectionObserver' in window && !RM) {
    var ro = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); ro.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    rvs.forEach(function (el) { ro.observe(el); });
  } else {
    rvs.forEach(function (el) { el.classList.add('in'); });
  }

  /* ---------- header / progress / active nav ---------- */
  var hdr = $('#hdr'), bar = $('#progressBar');
  var links = $$('.nav a');
  var secs = links.map(function (a) { return $(a.getAttribute('href')); }).filter(Boolean);
  var ticking = false;

  function onScroll() {
    var y = window.pageYOffset || document.documentElement.scrollTop;
    if (hdr) hdr.classList.toggle('is-solid', y > 48);
    if (bar) {
      var h = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.transform = 'scaleX(' + (h > 0 ? Math.min(1, y / h) : 0) + ')';
    }
    ticking = false;
  }
  function req() { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }
  window.addEventListener('scroll', req, { passive: true });
  onScroll();

  if ('IntersectionObserver' in window && secs.length) {
    var so = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        links.forEach(function (a) {
          a.classList.toggle('is-on', a.getAttribute('href') === '#' + e.target.id);
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    secs.forEach(function (s) { so.observe(s); });
  }

  /* ---------- drawer ---------- */
  var burger = $('#burger'), drawer = $('#drawer');
  function setDrawer(open) {
    if (!drawer || !burger) return;
    drawer.classList.toggle('is-open', open);
    drawer.setAttribute('aria-hidden', open ? 'false' : 'true');
    burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    burger.setAttribute('aria-label', open ? 'إغلاق القائمة' : 'فتح القائمة');
    document.body.classList.toggle('lock', open);
  }
  if (burger) burger.addEventListener('click', function () {
    setDrawer(!drawer.classList.contains('is-open'));
  });
  if (drawer) $$('a', drawer).forEach(function (a) {
    a.addEventListener('click', function () { setDrawer(false); });
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && drawer && drawer.classList.contains('is-open')) setDrawer(false);
  });
  window.addEventListener('resize', function () {
    if (window.innerWidth > 860 && drawer && drawer.classList.contains('is-open')) setDrawer(false);
  });

  /* ---------- services accordion ---------- */
  var idx = $('#idx');
  if (idx) {
    $$('.idx__btn', idx).forEach(function (btn) {
      btn.addEventListener('click', function () {
        var row = btn.closest('.idx__row');
        var open = row.classList.contains('is-open');
        $$('.idx__row', idx).forEach(function (r) {
          r.classList.remove('is-open');
          $('.idx__btn', r).setAttribute('aria-expanded', 'false');
        });
        if (!open) {
          row.classList.add('is-open');
          btn.setAttribute('aria-expanded', 'true');
        }
      });
    });
  }

  /* ---------- process: number roll + growing line ---------- */
  var steps = $('#steps');
  if (steps) {
    $$('.step__n', steps).forEach(function (n) {
      var t = n.textContent.trim();
      n.innerHTML = '<span>' + t + '</span>';
    });
    function stepScroll() {
      var r = steps.getBoundingClientRect();
      var vh = window.innerHeight;
      var p = (vh * 0.72 - r.top) / Math.max(1, r.height);
      steps.style.setProperty('--p', Math.max(0, Math.min(1, p)).toFixed(3));
    }
    window.addEventListener('scroll', stepScroll, { passive: true });
    window.addEventListener('resize', stepScroll);
    stepScroll();
  }

  /* ---------- parallax ---------- */
  var pxEls = $$('[data-parallax]');
  if (pxEls.length && !RM) {
    var pxTick = false;
    function pxRun() {
      var vh = window.innerHeight;
      pxEls.forEach(function (el) {
        var r = el.getBoundingClientRect();
        if (r.bottom < -200 || r.top > vh + 200) return;
        var mid = r.top + r.height / 2 - vh / 2;
        var off = (mid / vh) * parseFloat(el.getAttribute('data-parallax'));
        el.style.transform = 'translate3d(0,' + off.toFixed(2) + 'px,0)';
      });
      pxTick = false;
    }
    function pxReq() { if (!pxTick) { pxTick = true; requestAnimationFrame(pxRun); } }
    window.addEventListener('scroll', pxReq, { passive: true });
    window.addEventListener('resize', pxReq);
    pxRun();
  }

  /* ---------- leaves ---------- */
  function Leaves(canvas, opts) {
    if (!canvas || !canvas.getContext) return null;
    var ctx = canvas.getContext('2d');
    var w = 0, h = 0, dpr = 1, parts = [], raf = 0, alive = false, last = 0;
    var o = opts || {};
    var edge = !!o.edge;
    var palette = ['rgba(154,208,174,', 'rgba(120,186,146,', 'rgba(78,158,110,', 'rgba(196,231,208,'];

    function size() {
      var r = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      w = Math.max(1, r.width); h = Math.max(1, r.height);
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      build();
    }
    function build() {
      var area = w * h;
      var n = Math.round(Math.min(o.max || 30, Math.max(o.min || 8, area / (o.per || 38000))));
      parts = [];
      for (var i = 0; i < n; i++) parts.push(make(true));
    }
    function rnd(a, b) { return a + Math.random() * (b - a); }
    function make(init) {
      var x;
      if (edge) {
        x = Math.random() < 0.5 ? rnd(0, w * 0.14) : rnd(w * 0.86, w);
      } else {
        x = rnd(-20, w + 20);
      }
      var depth = rnd(0.35, 1);
      return {
        x: x,
        y: init ? rnd(-h * 0.2, h) : rnd(-h * 0.25, -20),
        s: rnd(5, 12) * depth + 3,
        rot: rnd(0, Math.PI * 2),
        vr: rnd(-0.006, 0.006),
        vy: rnd(0.16, 0.52) * depth,
        amp: rnd(0.25, 1.1),
        ph: rnd(0, Math.PI * 2),
        a: rnd(0.18, 0.5) * (0.55 + depth * 0.45),
        col: palette[Math.floor(Math.random() * palette.length)]
      };
    }
    function drawLeaf(p) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.scale(1, 0.62);
      ctx.beginPath();
      ctx.moveTo(0, -p.s);
      ctx.bezierCurveTo(p.s * 0.78, -p.s * 0.52, p.s * 0.5, p.s * 0.66, 0, p.s);
      ctx.bezierCurveTo(-p.s * 0.5, p.s * 0.66, -p.s * 0.78, -p.s * 0.52, 0, -p.s);
      ctx.fillStyle = p.col + p.a.toFixed(3) + ')';
      ctx.fill();
      ctx.restore();
    }
    function frame(t) {
      if (!alive) return;
      var dt = Math.min(2.4, (t - last) / 16.67 || 1);
      last = t;
      ctx.clearRect(0, 0, w, h);
      for (var i = 0; i < parts.length; i++) {
        var p = parts[i];
        p.y += p.vy * dt;
        p.x += (Math.sin(t * 0.00042 + p.ph) * p.amp + 0.14) * dt;
        p.rot += p.vr * dt;
        if (p.y > h + 30 || p.x < -60 || p.x > w + 60) {
          parts[i] = make(false);
          if (edge) parts[i].x = Math.random() < 0.5 ? rnd(0, w * 0.14) : rnd(w * 0.86, w);
        }
        drawLeaf(p);
      }
      raf = requestAnimationFrame(frame);
    }
    function start() { if (alive) return; alive = true; last = performance.now(); raf = requestAnimationFrame(frame); }
    function stop() { alive = false; cancelAnimationFrame(raf); }
    size();
    if (!RM) {
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (es) {
          es.forEach(function (e) { e.isIntersecting ? start() : stop(); });
        }, { threshold: 0 }).observe(canvas);
      } else { start(); }
      document.addEventListener('visibilitychange', function () {
        document.hidden ? stop() : (canvas.getBoundingClientRect().top < window.innerHeight ? start() : null);
      });
    } else {
      // static, single pass
      for (var i = 0; i < parts.length; i++) drawLeaf(parts[i]);
    }
    var rt;
    window.addEventListener('resize', function () {
      clearTimeout(rt);
      rt = setTimeout(function () { size(); if (RM) { ctx.clearRect(0, 0, w, h); for (var i = 0; i < parts.length; i++) drawLeaf(parts[i]); } }, 200);
    });
    return { start: start, stop: stop };
  }
  Leaves($('#heroLeaves'), { max: 32, min: 10, per: 34000 });
  Leaves($('#bandLeaves'), { max: 14, min: 5, per: 70000, edge: true });

  /* ---------- lightbox ---------- */
  var lb = $('#lb'), lbImg = $('#lbImg'), lbCap = $('#lbCap'), lbCount = $('#lbCount');
  var gbtns = $$('.gal__i');
  var items = gbtns.map(function (b) {
    var img = $('img', b), cap = $('.gal__cap b', b), sub = $('.gal__cap i', b);
    return {
      src: img.currentSrc || img.src,
      alt: img.alt || '',
      cap: (cap ? cap.textContent : '') + (sub ? ' — ' + sub.textContent : '')
    };
  });
  var cur = 0, lastFocus = null;

  function show(i) {
    if (!items.length) return;
    cur = (i + items.length) % items.length;
    lbImg.src = items[cur].src;
    lbImg.alt = items[cur].alt;
    lbCap.textContent = items[cur].cap;
    lbCount.textContent = (cur + 1) + ' / ' + items.length;
    var nx = items[(cur + 1) % items.length], pv = items[(cur - 1 + items.length) % items.length];
    [nx, pv].forEach(function (it) { var im = new Image(); im.src = it.src; });
  }
  function openLb(i) {
    if (!lb) return;
    lastFocus = document.activeElement;
    lb.hidden = false;
    show(i);
    requestAnimationFrame(function () { lb.classList.add('is-on'); });
    document.body.classList.add('lock');
    var x = $('#lbX'); if (x) x.focus();
  }
  function closeLb() {
    if (!lb) return;
    lb.classList.remove('is-on');
    document.body.classList.remove('lock');
    setTimeout(function () { lb.hidden = true; lbImg.removeAttribute('src'); }, 380);
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  gbtns.forEach(function (b, i) {
    b.addEventListener('click', function () { openLb(i); });
  });
  if (lb) {
    $('#lbX').addEventListener('click', closeLb);
    $('#lbNext').addEventListener('click', function () { show(cur + 1); });
    $('#lbPrev').addEventListener('click', function () { show(cur - 1); });
    lb.addEventListener('click', function (e) { if (e.target === lb) closeLb(); });
    document.addEventListener('keydown', function (e) {
      if (lb.hidden) return;
      if (e.key === 'Escape') closeLb();
      else if (e.key === 'ArrowLeft') { e.preventDefault(); show(cur + 1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); show(cur - 1); }
      else if (e.key === 'Tab') {
        var f = $$('button', lb).filter(function (b) { return b.offsetParent !== null; });
        if (!f.length) return;
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
    var tx = 0, ty = 0;
    lb.addEventListener('touchstart', function (e) {
      tx = e.changedTouches[0].clientX; ty = e.changedTouches[0].clientY;
    }, { passive: true });
    lb.addEventListener('touchend', function (e) {
      var dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty;
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy)) show(dx > 0 ? cur - 1 : cur + 1);
    }, { passive: true });
  }

  /* ---------- request form -> whatsapp ---------- */
  var form = $('#req');
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var type = $('#reqType').value;
      var size = ($('#reqSize').value || '').trim();
      var area = ($('#reqArea').value || '').trim();
      var lines = ['أهلًا نيتشر، عايز معاينة للمكان.', 'نوع المكان: ' + type];
      if (size) lines.push('المساحة تقريبًا: ' + size);
      if (area) lines.push('الحي: ' + area);
      var url = 'https://wa.me/201148460438?text=' + encodeURIComponent(lines.join('\n'));
      window.open(url, '_blank', 'noopener');
    });
  }
})();
