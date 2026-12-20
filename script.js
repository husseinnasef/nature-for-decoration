(function () {
  'use strict';

  var RM = document.documentElement.getAttribute('data-motion') === 'off';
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
    var ptr = { on: false, x: -9999, y: -9999 };
    function onMove(e) {
      var r = canvas.getBoundingClientRect();
      var cx, cy;
      if (e.touches && e.touches[0]) { cx = e.touches[0].clientX; cy = e.touches[0].clientY; }
      else { cx = e.clientX; cy = e.clientY; }
      ptr.x = cx - r.left; ptr.y = cy - r.top;
      ptr.on = ptr.x > -60 && ptr.y > -60 && ptr.x < r.width + 60 && ptr.y < r.height + 60;
    }
    function onLeave() { ptr.on = false; ptr.x = -9999; ptr.y = -9999; }
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('touchmove', onMove, { passive: true });
    window.addEventListener('pointerleave', onLeave, { passive: true });
    window.addEventListener('touchend', onLeave, { passive: true });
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
        if (ptr.on) {
          var dx = p.x - ptr.x, dy = p.y - ptr.y, d2 = dx * dx + dy * dy;
          if (d2 < 17000) {
            var dd = Math.sqrt(d2) || 1, ff = (1 - dd / 130) * 3.4;
            p.x += (dx / dd) * ff * dt; p.y += (dy / dd) * ff * dt; p.rot += ff * 0.012 * dt;
          }
        }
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

/* ================= V3: THEME + LANGUAGE + PLANT LIBRARY ================= */
(function(){
  var root=document.documentElement;

  /* ---------- theme ---------- */
  var themeBtn=document.getElementById('themeBtn');
  function setTheme(t){
    if(t==='dark'){root.setAttribute('data-theme','dark');themeBtn.setAttribute('aria-pressed','true');themeBtn.setAttribute('aria-label','الوضع النهاري');}
    else{root.removeAttribute('data-theme');themeBtn.setAttribute('aria-pressed','false');themeBtn.setAttribute('aria-label','الوضع الليلي');}
    try{localStorage.setItem('nd-theme',t);}catch(e){}
  }
  if(themeBtn){
    themeBtn.addEventListener('click',function(){
      setTheme(root.getAttribute('data-theme')==='dark'?'light':'dark');
    });
  }

  /* ---------- plant data ---------- */
  var ICON={
    sun:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><circle cx="12" cy="12" r="3.6"/><path d="M12 2.8v2M12 19.2v2M2.8 12h2M19.2 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M18.4 5.6L17 7M7 17l-1.4 1.4"/></svg>',
    drop:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><path d="M12 3.2c3.4 4 5.4 6.6 5.4 9.3A5.4 5.4 0 0 1 12 18a5.4 5.4 0 0 1-5.4-5.5C6.6 9.8 8.6 7.2 12 3.2Z"/></svg>'
  };

  var PLANTS=[
    {c:'herb',ar:'إكليل الجبل',en:'Rosemary',lat:'Salvia rosmarinus',
     shapeAr:'أوراق إبرية على ساق خشبي، ريحته بتطلع بمجرد اللمس.',shapeEn:'Needle-like leaves on a woody stem, scented as soon as you touch it.',
     lightAr:'شمس كاملة، ٦ ساعات أو أكتر.',lightEn:'Full sun, 6 hours or more.',
     waterAr:'تربة جيدة التصريف، وسيبها تنشف بين الريات.',waterEn:'Well-drained soil; let it dry between waterings.',
     tipAr:'الري الزيادة هو أكتر سبب لموته — مش العطش.',tipEn:'Overwatering is the most common cause of death, not drought.',
     src:{n:'NC State Extension',u:'https://plants.ces.ncsu.edu/plants/salvia-rosmarinus/'}},
    {c:'herb',ar:'النعناع',en:'Mint',lat:'Mentha',
     shapeAr:'أوراق مسننة بريحة نعناع واضحة، وبينتشر بسرعة.',shapeEn:'Serrated leaves with a clear mint scent that spreads fast.',
     lightAr:'شمس أو نصف ظل.',lightEn:'Sun or partial shade.',
     waterAr:'تربة رطبة على طول.',waterEn:'Keep the soil moist.',
     tipAr:'ازرعه في أصيص لوحده أو أصيص مدفون — بيمد جذوره وبياخد المكان.',tipEn:'Grow it in its own pot, or sink a pot in the ground — it spreads and takes over.',
     src:{n:'RHS',u:'https://www.rhs.org.uk/herbs/mint/grow-your-own'}},
    {c:'herb',ar:'الريحان',en:'Basil',lat:'Ocimum basilicum',
     shapeAr:'أوراق ناعمة عريضة، أخضر فاتح أو بنفسجي.',shapeEn:'Soft broad leaves, light green or purple.',
     lightAr:"شمس مباشرة، ٦ ساعات أو أكتر في مكان دافي.",lightEn:"Full sun (at least 6 hours of direct light) in a warm spot.",
     waterAr:"خلّي التربة رطبة من غير ما تغرق، واستخدم خليط زراعة كويس التصريف.",waterEn:"Keep the soil moist without soaking it; use a free-draining potting mix.",
     tipAr:"اقرط القمم وبراعم الزهور عشان النبات يتفرّع ويطلع ورق أكتر.",tipEn:"Pinch out the stem tips and flower buds to encourage branching and leafy growth.",
     src:{n:'NC State Extension',u:'https://plants.ces.ncsu.edu/plants/ocimum-basilicum/'}},
    {c:'herb',ar:'اللافندر',en:'Lavender',lat:'Lavandula angustifolia',
     shapeAr:'سنابل بنفسجية فوق أوراق رمادية رفيعة.',shapeEn:'Purple spikes above narrow grey leaves.',
     lightAr:'شمس كاملة ٦ ساعات.',lightEn:'Full sun, 6 hours.',
     waterAr:'مية قليلة وتربة جيدة التصريف.',waterEn:'Little water, well-drained soil.',
     tipAr:'التصريف أهم من أي حاجة — الشتا الرطب والتربة الثقيلة بيقتلوه.',tipEn:'Drainage matters most — a wet winter in heavy soil kills it.',
     src:{n:'NC State Extension',u:'https://plants.ces.ncsu.edu/plants/lavandula-angustifolia/'}},
    {c:'shade',ar:'زاميا',en:'ZZ plant',lat:'Zamioculcas zamiifolia',
     shapeAr:'سيقان رأسية بأوراق لامعة غامقة.',shapeEn:'Upright stems with glossy dark leaves.',
     lightAr:'ظل جزئي لظل عميق، من غير شمس مباشرة.',lightEn:'Partial to deep shade, no direct sun.',
     waterAr:'سيب التربة تنشف تمامًا قبل الري.',waterEn:'Let the soil dry fully before watering.',
     tipAr:'بيتحمل الإهمال أكتر من الاهتمام — الري الزيادة بتعفّن ريزوماته.',tipEn:'It handles neglect better than care — overwatering rots its rhizomes.',
     src:{n:'NC State Extension',u:'https://plants.ces.ncsu.edu/plants/zamioculcas-zamiifolia/'}},
    {c:'shade',ar:'بوتس',en:'Pothos',lat:'Epipremnum aureum',
     shapeAr:'أوراق قلبية على سواقي متدلية طويلة.',shapeEn:'Heart-shaped leaves on long trailing vines.',
     lightAr:'ضوء غير مباشر ساطع، وبيعيش في الإضاءة الضعيفة.',lightEn:'Bright indirect light, and survives low light.',
     waterAr:'سيب سطح التربة ينشف بين الريات.',waterEn:'Let the top of the soil dry between waterings.',
     tipAr:'بيتكاثر بعقلة في كوب مية — مناسب للأرفف والأصص المعلّقة.',tipEn:'Propagates from a cutting in a glass of water — good on shelves and hanging pots.',
     src:{n:'NC State Extension',u:'https://plants.ces.ncsu.edu/plants/epipremnum-aureum/'}},
    {c:'shade',ar:'سانسيفيريا (جلد النمر)',en:'Snake plant',lat:'Dracaena trifasciata',
     shapeAr:'أوراق رأسية صلبة بحواف صفرا.',shapeEn:'Stiff upright leaves edged in yellow.',
     lightAr:'شمس جزئية ٢ إلى ٦ ساعات، وبيتحمل الإضاءة الضعيفة جدًا.',lightEn:'Partial sun 2 to 6 hours, and tolerates very low light.',
     waterAr:'سيب التربة تنشف بين الريات، وفي الشتا قلّل جدًا.',waterEn:'Let the soil dry between waterings, and cut right back in winter.',
     tipAr:'اسمه العلمي اتغيّر من Sansevieria لـ Dracaena — نفس النبات.',tipEn:'Its scientific name changed from Sansevieria to Dracaena — same plant.',
     src:{n:'NC State Extension',u:'https://plants.ces.ncsu.edu/plants/sansevieria-trifasciata/'}},
    {c:'shade',ar:'دراسينا',en:'Dracaena',lat:'Dracaena reflexa var. angustifolia',
     shapeAr:'ساق رفيع وأوراق طويلة مدببة بحواف حمرا.',shapeEn:'A slim stem with long pointed leaves edged in red.',
     lightAr:"ضوء غير مباشر أو ظل خفيف.",lightEn:"Indirect light or light shade.",
     waterAr:"استخدم خليط أصص كويس التصريف، وسيب سطح التربة ينشف بين الريات.",waterEn:"Use a free-draining potting mix and let the surface dry between waterings.",
     tipAr:"تجنّب إن الأصيص يفضل واقف في المية.",tipEn:"Do not leave the pot standing in water.",
     src:{n:'NC State Extension',u:'https://plants.ces.ncsu.edu/plants/dracaena-reflexa-var-angustifolia/'}},
    {c:'shade',ar:'سباثيفيلم (زنبق السلام)',en:'Peace lily',lat:'Spathiphyllum wallisii',
     shapeAr:'أوراق غامقة عريضة وزهرة بيضا فوق ساق رفيعة.',shapeEn:'Broad dark leaves with a white spathe on a slim stem.',
     lightAr:"ضوء غير مباشر ومن غير شمس مباشرة.",lightEn:"Indirect light, away from direct sun.",
     waterAr:"خلّي التربة رطبة مش مشبّعة، في خليط كويس التصريف.",waterEn:"Keep the mix moist but not saturated; use a free-draining potting mix.",
     tipAr:"الجزء الأبيض اللي حوالين الزهرة اسمه القِنابة.",tipEn:"The white structure around the tiny flowers is called a spathe.",
     src:{n:'NC State Extension',u:'https://plants.ces.ncsu.edu/plants/spathiphyllum/'}},
    {c:'shade',ar:'كلوروفيتوم (نبات العنكبوت)',en:'Spider plant',lat:'Chlorophytum comosum',
     shapeAr:'أوراق رفيعة مخططة بتتدلى من الأصيص.',shapeEn:'Narrow striped leaves arching out of the pot.',
     lightAr:'إضاءة متوسطة، ومن غير شمس مباشرة.',lightEn:'Medium light, no direct sun.',
     waterAr:'تربة رطبة ورطوبة هوا متوسطة.',waterEn:'Moist soil and medium humidity.',
     tipAr:'بيطلّع نباتات صغيرة على أفرع — تفصلها وتزرعها لوحدها.',tipEn:'Sends out baby plants on runners you can separate and pot up.',
     src:{n:'NC State Extension',u:'https://plants.ces.ncsu.edu/plants/chlorophytum-comosum/'}},
    {c:'shade',ar:'نخل أريكا',en:'Areca palm',lat:'Dypsis lutescens',
     shapeAr:'سعف ريشي كثيف على سوق متعددة.',shapeEn:'Dense feathery fronds on clustered stems.',
     lightAr:'مكان بضوء غير مباشر ساطع.',lightEn:'A bright spot with indirect light.',
     waterAr:'تربة رطبة بس مش غرقانة، ورطوبة هوا عالية.',waterEn:'Moist but not soggy soil, and high humidity.',
     tipAr:'أطراف السعف بتحرق في الهوا الجاف — باعد بينه وبين التكييف.',tipEn:'Frond tips burn in dry air — keep it away from the AC.',
     src:{n:'NC State Extension',u:'https://plants.ces.ncsu.edu/plants/dypsis-lutescens/'}},
    {c:'shade',ar:'فيكس مطاطي',en:'Rubber plant',lat:'Ficus elastica',
     shapeAr:'أوراق كبيرة سميكة لامعة، أخضر غامق أو مخططة.',shapeEn:'Large thick glossy leaves, dark green or variegated.',
     lightAr:"ضوء غير مباشر ساطع أو ظل جزئي.",lightEn:"Bright indirect light or partial shade.",
     waterAr:"سيب التربة تنشف شوية بين الريات، واستخدم خليط أصص كويس التصريف.",waterEn:"Allow the mix to dry somewhat between waterings; use a free-draining potting mix.",
     tipAr:"احميه من شمس بعد الضهر المباشرة.",tipEn:"Protect it from direct afternoon sun.",
     src:{n:'NC State Extension',u:'https://plants.ces.ncsu.edu/plants/ficus-elastica/'}},
    {c:'season',ar:'بيتونيا',en:'Petunia',lat:'Petunia × hybrida',
     shapeAr:'زهور متصلة على نبات صغير متفرّع.',shapeEn:'Continuous flowers on a small branching plant.',
     lightAr:"شمس كاملة، ٦ ساعات مباشرة أو أكتر.",lightEn:"Full sun, at least 6 hours of direct light.",
     waterAr:"ري حسب جفاف التربة، وخليط كويس التصريف.",waterEn:"Water as needed when the mix begins to dry; use a free-draining mix.",
     tipAr:"الأنواع المتدلية مناسبة للأصص المعلّقة.",tipEn:"Trailing varieties suit hanging baskets.",
     src:{n:'NC State Extension',u:'https://plants.ces.ncsu.edu/plants/petunia-x-hybrida/'}},
    {c:'season',ar:'جرونيا (جيرانيوم)',en:'Geranium',lat:'Pelargonium',
     shapeAr:'عناقيد زهور حمرا أو بمبي فوق أوراق مستديرة.',shapeEn:'Clusters of red or pink flowers over rounded leaves.',
     lightAr:'شمس كاملة ٦ ساعات.',lightEn:'Full sun, 6 hours.',
     waterAr:'معتدل، وسيب التربة تنشف شوية بين الريات.',waterEn:'Moderate; let the soil dry a little between waterings.',
     tipAr:'شيل الزهور الذابلة عشان تفضل بتزهر طول الموسم.',tipEn:'Deadhead spent flowers to keep it blooming all season.',
     src:{n:'NC State Extension',u:'https://plants.ces.ncsu.edu/plants/pelargonium/'}},
    {c:'season',ar:'ماري جولد',en:'Marigold',lat:'Tagetes',
     shapeAr:'زهور برتقالي أو أصفر مدوّرة ومزدحمة.',shapeEn:'Round dense orange or yellow flowers.',
     lightAr:"شمس كاملة.",lightEn:"Full sun.",
     waterAr:"اسقِ حسب رطوبة التربة، واستخدم خليط كويس التصريف.",waterEn:"Check the soil before watering and use a free-draining mix.",
     tipAr:"تحمّل الجفاف بيختلف حسب النوع والصنف.",tipEn:"Drought tolerance varies by species and cultivar.",
     src:{n:'NC State Extension',u:'https://plants.ces.ncsu.edu/plants/tagetes/'}},
    {c:'season',ar:'بانسي',en:'Pansy',lat:'Viola × wittrockiana',
     shapeAr:'زهور صغيرة بألوان مختلطة.',shapeEn:'Small flowers in mixed colours.',
     lightAr:'شمس إلى نصف ظل.',lightEn:'Full sun to part shade.',
     waterAr:'تربة رطبة باستمرار وتصريف كويس.',waterEn:'Consistently moist, well-drained soil.',
     tipAr:'نبات بارد: بيتزرع في الخريف وبيزهر للربيع.',tipEn:'A cool-season plant: set out in autumn and it flowers to spring.',
     src:{n:'NC State Extension',u:'https://plants.ces.ncsu.edu/plants/viola-x-wittrockiana/'}},
    {c:'season',ar:'الجهنمية',en:'Bougainvillea',lat:'Bougainvillea glabra',
     shapeAr:'أفرع متسلقة مغطاة بأوراق ملوّنة بدل الزهر.',shapeEn:'Climbing branches covered in coloured bracts instead of petals.',
     lightAr:"شمس كاملة، ٦ ساعات مباشرة أو أكتر.",lightEn:"Full sun, at least 6 hours of direct light.",
     waterAr:"تربة رملية أو طميية كويسة التصريف؛ بتتحمل الجفاف.",waterEn:"Use well-drained sandy or loamy soil; it tolerates dry conditions.",
     tipAr:"ممكن توجّهها على تعريشة؛ خلي بالك من الأشواك.",tipEn:"Train it on a trellis and watch for thorns.",
     src:{n:'NC State Extension',u:'https://plants.ces.ncsu.edu/plants/bougainvillea/'}},
    {c:'season',ar:'ياسمين',en:'Jasmine',lat:'Jasminum sambac',
     shapeAr:'شجيرة صغيرة بأوراق لامعة وزهور بيضا عطرية.',shapeEn:'A small shrub with glossy leaves and fragrant white flowers.',
     lightAr:"شمس كاملة أو ضوء ساطع.",lightEn:"Full sun or bright light.",
     waterAr:"خلّي التربة رطبة مع تصريف كويس.",waterEn:"Keep the soil moist but well drained.",
     tipAr:"اختار مكان منوّر لو هتزرعه في أصيص.",tipEn:"Choose a bright spot if growing it in a container.",
     src:{n:'NC State Extension',u:'https://plants.ces.ncsu.edu/plants/jasminum/'}},
    {c:'succ',ar:'ألوفيرا (الصبار)',en:'Aloe vera',lat:'Aloe vera',
     shapeAr:'أوراق سميكة مسننة مليانة جل.',shapeEn:'Thick toothed leaves full of gel.',
     lightAr:"شمس كاملة أو ظل جزئي.",lightEn:"Full sun or partial shade.",
     waterAr:"سيب التربة تنشف تمامًا بين الريات، واستخدم خليط عصاريات سريع التصريف.",waterEn:"Let the mix dry completely between waterings; use a fast-draining succulent mix.",
     tipAr:"اختار أصيص بفتحات تصريف، وقلّل الري في الشتا.",tipEn:"Choose a pot with drainage holes and water less in winter.",
     src:{n:'NC State Extension',u:'https://plants.ces.ncsu.edu/plants/aloe-vera/'}},
    {c:'succ',ar:'إيشيفيريا',en:'Echeveria',lat:'Echeveria',
     shapeAr:'أوراق مرتّبة في شكل وردة.',shapeEn:'Leaves arranged in a rosette like a rose.',
     lightAr:'شمس كاملة ٦ ساعات.',lightEn:'Full sun, 6 hours.',
     waterAr:'لما التربة تنشف تمامًا.',waterEn:'When the soil is fully dry.',
     tipAr:'بيتحمل الشمس المباشرة، وبيعيش في أصيص صغير.',tipEn:'Takes direct sun, and does well in a small pot.',
     src:{n:'NC State Extension',u:'https://plants.ces.ncsu.edu/plants/echeveria/'}},
    {c:'succ',ar:'سيدوم',en:'Sedum',lat:'Sedum',
     shapeAr:'أوراق صغيرة مدوّرة على ساق زاحف.',shapeEn:'Small rounded leaves on a creeping stem.',
     lightAr:"برّه: شمس كاملة أو جزئية لمعظم الأنواع.",lightEn:"Outdoors: full to partial sun for most species.",
     waterAr:"استخدم تربة خشنة كويسة التصريف وقلّل الري.",waterEn:"Use a coarse, free-draining mix and water sparingly.",
     tipAr:"جوه البيت، اختار شباك بيدخل ضوء مباشر.",tipEn:"Indoors, choose a window that gets direct light.",
     src:{n:'NC State Extension',u:'https://plants.ces.ncsu.edu/plants/sedum/'}},
    {c:'succ',ar:'نبات اليشم',en:'Jade',lat:'Crassula ovata',
     shapeAr:'أوراق سميكة مستديرة على ساق خشبي.',shapeEn:'Thick round leaves on a woody stem.',
     lightAr:"مكان منوّر جنب الشباك، مع ظل بعد الضهر لو الشمس قوية.",lightEn:"A bright spot by a window, with some afternoon shade.",
     waterAr:"اسقِ باعتدال بعد ما التربة تنشف، واستخدم خليط كويس التصريف.",waterEn:"Water moderately once the soil is dry; use a free-draining potting mix.",
     tipAr:"قلّل الري في الخريف والشتا.",tipEn:"Water less from autumn to late winter.",
     src:{n:'NC State Extension',u:'https://plants.ces.ncsu.edu/plants/crassula-ovata/'}},
    {c:'succ',ar:'بورتولاكا (رجلة الزهور)',en:'Portulaca',lat:'Portulaca grandiflora',
     shapeAr:'ساق زاحف وأوراق عصيرية وزهور ملوّنة.',shapeEn:'A creeping stem, fleshy leaves and bright flowers.',
     lightAr:"شمس كاملة.",lightEn:"Full sun.",
     waterAr:"تربة رملية أو حصوية سريعة التصريف؛ بتتحمل الجفاف.",waterEn:"Use fast-draining sandy or rocky soil; it tolerates drought.",
     tipAr:"ممكن تزرعها في أصيص معلّق عشان السيقان تتدلّى.",tipEn:"Try it in a hanging pot where the trailing stems can spill over the edge.",
     src:{n:'NC State Extension',u:'https://plants.ces.ncsu.edu/plants/portulaca-grandiflora/'}}
  ];
  window.__ND_PLANTS=PLANTS;
})();

(function(){
  var root=document.documentElement;
  var PLANTS=window.__ND_PLANTS||[];
  var langBtn=document.getElementById('langBtn');
  var langLbl=document.getElementById('langLbl');
  var themeBtn=document.getElementById('themeBtn');
  var grid=document.getElementById('plGrid');
  var curLang=(function(){try{return localStorage.getItem('nd-lang')==='en'?'en':'ar';}catch(e){return 'ar';}})();
  var curCat='all';

  var SUN='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="3.6"/><path d="M12 2.8v2M12 19.2v2M2.8 12h2M19.2 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M18.4 5.6L17 7M7 17l-1.4 1.4"/></svg>';
  var DROP='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.2c3.4 4 5.4 6.6 5.4 9.3A5.4 5.4 0 0 1 12 18a5.4 5.4 0 0 1-5.4-5.5C6.6 9.8 8.6 7.2 12 3.2Z"/></svg>';

  var photoNames = {"rosemary": "Salvia rosmarinus", "mint": "Mentha spicata", "basil": "Ocimum basilicum", "lavender": "Lavandula angustifolia", "zz-plant": "Zamioculcas zamiifolia", "pothos": "Epipremnum aureum", "snake-plant": "Dracaena trifasciata", "dracaena": "Dracaena reflexa var. angustifolia", "peace-lily": "Spathiphyllum wallisii", "spider-plant": "Chlorophytum comosum", "areca-palm": "Dypsis lutescens", "rubber-plant": "Ficus elastica", "petunia": "Petunia × atkinsiana", "geranium": "Pelargonium × hortorum", "marigold": "Tagetes erecta", "pansy": "Viola × wittrockiana", "bougainvillea": "Bougainvillea glabra", "jasmine": "Jasminum sambac", "aloe-vera": "Aloe vera", "echeveria": "Echeveria lilacina", "sedum": "Sedum acre", "jade": "Crassula ovata", "portulaca": "Portulaca grandiflora"};
  function renderPlants(){
    if(!grid) return;
    var en=curLang==='en';
    var list=PLANTS.filter(function(p){return curCat==='all'||p.c===curCat;});
    grid.innerHTML=list.map(function(p,i){
      var slug = p.en.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
      var nm = en ? p.en : p.ar;
      return '<article class="pl-card" style="animation-delay:'+(i*40)+'ms">'
        +'<figure class="pl-card__img"><img src="plant-'+slug+'.webp?v=8" alt="'+nm+' ('+photoNames[slug]+')" loading="lazy" decoding="async" width="720" height="900"></figure>'
        +'<div class="pl-card__b">'
        +'<div class="pl-card__title"><h3>'+nm+'</h3><bdi lang="la" class="pl-card__lat">'+photoNames[slug]+'</bdi></div>'
        +'<p class="pl-card__shape">'+(en?p.shapeEn:p.shapeAr)+'</p>'
        +'<p class="pl-card__row">'+SUN+'<span>'+(en?p.lightEn:p.lightAr)+'</span></p>'
        +'<p class="pl-card__row">'+DROP+'<span>'+(en?p.waterEn:p.waterAr)+'</span></p>'
        +'<p class="pl-card__tip">'+(en?p.tipEn:p.tipAr)+'</p>'
        +'<a class="pl-card__src" href="'+p.src.u+'" target="_blank" rel="noopener noreferrer">'+(en?'Source: ':'المصدر: ')+p.src.n+'</a>'
        +(slug==='basil'?'<a class="pl-card__src" href="https://www.rhs.org.uk/herbs/basil/grow-your-own" target="_blank" rel="noopener noreferrer">RHS</a>':'')
        +'</div></article>';
    }).join('');
  }

  function applyLang(lang){
    var en=lang==='en';
    root.setAttribute('dir', en?'ltr':'rtl');
    root.setAttribute('lang', en?'en':'ar');
    document.querySelectorAll('[data-en]').forEach(function(el){
      if(!el.hasAttribute('data-ar-html')) el.setAttribute('data-ar-html', el.innerHTML);
      var v=el.getAttribute('data-en');
      if(en){ if(v.indexOf('<')>-1) el.innerHTML=v; else el.textContent=v; }
      else { el.innerHTML=el.getAttribute('data-ar-html'); }
    });
    document.querySelectorAll('[data-en-ph]').forEach(function(el){
      if(!el.hasAttribute('data-ar-ph')) el.setAttribute('data-ar-ph', el.getAttribute('placeholder')||'');
      el.setAttribute('placeholder', en?el.getAttribute('data-en-ph'):el.getAttribute('data-ar-ph'));
    });
    document.querySelectorAll('[data-en-aria]').forEach(function(el){
      if(!el.hasAttribute('data-ar-aria')) el.setAttribute('data-ar-aria', el.getAttribute('aria-label')||'');
      el.setAttribute('aria-label', en?el.getAttribute('data-en-aria'):el.getAttribute('data-ar-aria'));
    });
    if(window.__ndSplit) setTimeout(window.__ndSplit, 0);
    if(langLbl) langLbl.textContent = en?'AR':'EN';
    if(langBtn){
      langBtn.setAttribute('aria-label', en?'التبديل إلى العربية':'Switch to English');
      langBtn.setAttribute('aria-pressed', en?'true':'false');
    }
    if(themeBtn){
      var dark=root.getAttribute('data-theme')==='dark';
      themeBtn.setAttribute('aria-label', en?(dark?'Light mode':'Dark mode'):(dark?'الوضع النهاري':'الوضع الليلي'));
    }
    document.title = en
      ? 'Nature for Natural Decoration | Green walls, artificial grass and balcony design in Alexandria'
      : 'نيتشر للديكور الطبيعي | جرين وول ونجيل صناعى وديكور بلكونات في الإسكندرية';
    renderPlants();
    try{localStorage.setItem('nd-lang',lang);}catch(e){}
  }

  if(langBtn){
    langBtn.addEventListener('click',function(){
      curLang = curLang==='en'?'ar':'en';
      applyLang(curLang);
    });
  }
  document.querySelectorAll('.pl-tab').forEach(function(tab){
    tab.addEventListener('click',function(){
      curCat=tab.getAttribute('data-cat')||'all';
      document.querySelectorAll('.pl-tab').forEach(function(t){
        var on=t===tab;
        t.classList.toggle('is-on',on);
        t.setAttribute('aria-selected',on?'true':'false');
      });
      renderPlants();
    });
  });

  renderPlants();
  if(curLang==='en') applyLang('en');
})();


/* ==================================================================
   V4 — counters, footer menu trigger, tilt, motion guards
   ================================================================== */
(function () {
  var RM = document.documentElement.getAttribute('data-motion') === 'off';


  /* ---------- V5: text reveal ---------- */
  function splitHeads() {
    var heads = [].slice.call(document.querySelectorAll('.shead__t, .feat__t, .why__t, .where__t, .hero__t'));
    heads.forEach(function (el) {
      el.removeAttribute('data-split');
      el.querySelectorAll('.tw').forEach(function (w) { w.replaceWith(document.createTextNode(w.textContent)); });
      el.normalize();
      var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
      var nodes = [], n;
      while ((n = walker.nextNode())) { if (n.nodeValue && n.nodeValue.trim()) nodes.push(n); }
      nodes.forEach(function (node) {
        var frag = document.createDocumentFragment();
        node.nodeValue.split(/(\s+)/).forEach(function (part) {
          if (!part) return;
          if (!part.trim()) { frag.appendChild(document.createTextNode(part)); return; }
          var sp = document.createElement('span');
          sp.className = 'tw';
          sp.textContent = part;
          frag.appendChild(sp);
        });
        node.parentNode.replaceChild(frag, node);
      });
      var ws = el.querySelectorAll('.tw');
      for (var i = 0; i < ws.length; i++) ws[i].style.transitionDelay = (Math.min(i, 16) * 42) + 'ms';
      if (el.getBoundingClientRect().top < window.innerHeight * 0.9) el.classList.add('is-in');
    });
  }
  window.__ndSplit = splitHeads;
  if (!RM) {
    splitHeads();
    if ('IntersectionObserver' in window) {
      var hio = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); hio.unobserve(e.target); } });
      }, { threshold: 0.25 });
      [].slice.call(document.querySelectorAll('.shead__t, .feat__t, .why__t, .where__t, .hero__t')).forEach(function (h) { hio.observe(h); });
    } else {
      [].slice.call(document.querySelectorAll('.tw')).forEach(function (w) { w.style.opacity = 1; w.style.transform = 'none'; });
    }
  } else {
    document.documentElement.classList.add('no-js');
  }

  /* ---------- V5: sticky scroll reveal (process) ---------- */
  (function () {
    var steps = [].slice.call(document.querySelectorAll('#steps .step'));
    var imgs = [].slice.call(document.querySelectorAll('.proc__stick .pimg'));
    if (!steps.length || !imgs.length) return;
    function setActive(i) {
      for (var k = 0; k < imgs.length; k++) imgs[k].classList.toggle('is-on', k === Math.min(i, imgs.length - 1));
      for (var j = 0; j < steps.length; j++) steps[j].classList.toggle('is-active', j === i);
    }
    setActive(0);
    if ('IntersectionObserver' in window) {
      var sio = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (e.isIntersecting) setActive(steps.indexOf(e.target));
        });
      }, { rootMargin: '-45% 0px -45% 0px', threshold: 0 });
      steps.forEach(function (s) { sio.observe(s); });
    }
  })();

  /* ---------- V5: magnetic buttons + card spotlight ---------- */
  if (!RM && window.matchMedia('(hover:hover) and (pointer:fine)').matches) {
    [].slice.call(document.querySelectorAll('.btn, .hdr__cta, .fab')).forEach(function (el) {
      el.classList.add('mg');
      el.addEventListener('pointermove', function (ev) {
        var r = el.getBoundingClientRect();
        var dx = (ev.clientX - (r.left + r.width / 2)) * 0.22;
        var dy = (ev.clientY - (r.top + r.height / 2)) * 0.3;
        el.classList.add('is-live');
        el.style.transform = 'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px)';
      });
      el.addEventListener('pointerleave', function () {
        el.classList.remove('is-live');
        el.style.transform = '';
      });
    });

    [].slice.call(document.querySelectorAll('.mind__c, .pl-card')).forEach(function (card) {
      card.addEventListener('pointermove', function (ev) {
        var r = card.getBoundingClientRect();
        card.style.setProperty('--cx', ((ev.clientX - r.left) / r.width * 100).toFixed(1) + '%');
        card.style.setProperty('--cy', ((ev.clientY - r.top) / r.height * 100).toFixed(1) + '%');
      });
    });
  }

  /* Section-local background glow, painted below all of its content. */
  if (!RM && window.matchMedia('(hover:hover) and (pointer:fine)').matches) {
    var main = document.getElementById('main'), activePane, hovered = false;
    var sx = 0, sy = 0, pending = false;
    var queuePaint = function () {
      if (!pending) {pending = true; requestAnimationFrame(paint);}
    };
    var paint = function () {
      pending = false;
      var front = hovered && document.elementFromPoint(sx, sy);
      var host = front && front.closest('#main > section:not(.band)');
      if (!main || !host || host.parentElement !== main) {
        if (activePane) activePane.classList.remove('is-lit');
        activePane = null; return;
      }
      var pane = host.querySelector(':scope > .ambient-pane');
      if (!pane) {
        pane = document.createElement('div'); pane.className = 'ambient-pane';
        pane.setAttribute('aria-hidden','true');
        host.classList.add('ambient-host'); host.prepend(pane);
      }
      if (activePane && activePane !== pane) activePane.classList.remove('is-lit');
      activePane = pane;
      var bounds = host.getBoundingClientRect();
      pane.style.setProperty('--mx', (sx - bounds.left) + 'px');
      pane.style.setProperty('--my', (sy - bounds.top) + 'px');
      pane.classList.add('is-lit');
    };
    document.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'touch') return;
      hovered = true; sx = e.clientX; sy = e.clientY; queuePaint();
    }, {passive:true});
    document.documentElement.addEventListener('pointerleave', function () {hovered = false; queuePaint();});
    window.addEventListener('blur', function () {hovered = false; queuePaint();});
    window.addEventListener('scroll', queuePaint, {passive:true});
  }

  document.querySelectorAll('.motion-switch').forEach(function (button) {
    button.addEventListener('click', function () {
      try {
        if (RM) localStorage.removeItem('nd-motion-paused');
        else localStorage.setItem('nd-motion-paused','1');
        location.reload();
      } catch (e) { window.location.search = RM ? '' : '?motion=off'; }
    });
  });

  /* footer menu trigger reuses the header drawer */
  var ftMenu = document.getElementById('ftMenu');
  var burger = document.getElementById('burger');
  if (ftMenu && burger) {
    ftMenu.addEventListener('click', function () { burger.click(); });
  }

  /* animated counters */
  var counters = [].slice.call(document.querySelectorAll('.count'));
  function runCounter(el) {
    var to = parseFloat(el.getAttribute('data-to')) || 0;
    if (RM) { el.textContent = to; return; }
    var t0 = 0, dur = 1400;
    function step(ts) {
      if (!t0) t0 = ts;
      var k = Math.min(1, (ts - t0) / dur);
      var e = 1 - Math.pow(1 - k, 3);
      el.textContent = Math.round(to * e);
      if (k < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  if ('IntersectionObserver' in window) {
    var cio = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) { runCounter(e.target); cio.unobserve(e.target); }
      });
    }, { threshold: 0.6 });
    counters.forEach(function (c) { cio.observe(c); });
  } else {
    counters.forEach(runCounter);
  }

  /* subtle pointer tilt on the mind cards (desktop, non-reduced-motion) */
  if (!RM && window.matchMedia('(hover:hover) and (pointer:fine)').matches) {
    [].slice.call(document.querySelectorAll('.mind__c')).forEach(function (card) {
      card.addEventListener('pointermove', function (ev) {
        var r = card.getBoundingClientRect();
        var px = (ev.clientX - r.left) / r.width - 0.5;
        var py = (ev.clientY - r.top) / r.height - 0.5;
        card.style.transform = 'translateY(-5px) rotateX(' + (-py * 4).toFixed(2) + 'deg) rotateY(' + (px * 4).toFixed(2) + 'deg)';
      });
      card.addEventListener('pointerleave', function () { card.style.transform = ''; });
    });
  }
})();
