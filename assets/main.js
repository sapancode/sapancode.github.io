(function () {
  var root = document.documentElement;
  var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var C = window.CRITTERS || {};
  function store(k, v) {
    try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) {}
    return null;
  }

  // ---------------------------------------------------------------- language
  function setLang(l) {
    root.lang = l;
    store('lang', l);
    document.querySelectorAll('img[data-shot]').forEach(function (im) {
      im.src = 'assets/' + l + '/shot' + im.dataset.shot + '.jpg';
    });
    // The hero loop has its captions in the page's language.
    document.querySelectorAll('video[data-loop]').forEach(function (v) {
      if (v.dataset.lang === l) return;
      v.dataset.lang = l;
      v.poster = 'assets/' + l + '/loop.jpg';
      v.querySelector('source').src = 'assets/' + l + '/loop.mp4';
      v.load();
      if (!still) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
    });
    document.querySelectorAll('[data-critter]').forEach(function (b) {
      var c = C[b.dataset.critter];
      if (c && !b.classList.contains('hide-critter')) b.setAttribute('aria-label', c[l]);
    });
    if (found) showFound(false);
  }
  document.getElementById('lang').addEventListener('click', function () {
    setLang(root.lang === 'en' ? 'tr' : 'en');
  });

  // ---------------------------------------------------------------- game accordion
  document.querySelectorAll('.game-head[aria-controls]').forEach(function (btn) {
    var body = document.getElementById(btn.getAttribute('aria-controls'));
    var card = btn.closest('.game');
    function toggle(open) {
      btn.setAttribute('aria-expanded', open);
      body.hidden = !open;
      card.classList.toggle('open', open);
    }
    btn.addEventListener('click', function () { toggle(body.hidden); });
    if (location.hash === '#' + card.id) toggle(true);
    document.querySelectorAll('[data-open="' + card.id + '"]').forEach(function (a) {
      a.addEventListener('click', function () { toggle(true); });
    });
  });

  // ---------------------------------------------------------------- spores (whole page)
  // Soft glowing spores drift up over the whole page; the pointer nudges them aside and every
  // critter you tap puffs out a little cloud of them.
  var cv = document.getElementById('spores');
  var ctx = cv && cv.getContext && cv.getContext('2d');
  var motes = [], puffs = [], W = 0, H = 0, dpr = 1, mouse = { x: -999, y: -999 };
  function resize() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = window.innerWidth; H = window.innerHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function mote(anywhere) {
    return {
      x: Math.random() * W, y: anywhere ? Math.random() * H : H + 10,
      r: 1.5 + Math.random() * 3.5, vy: 0.15 + Math.random() * 0.35,
      ph: Math.random() * 6.28, sw: 0.3 + Math.random() * 0.6, a: 0.35 + Math.random() * 0.5
    };
  }
  function glow(x, y, r, a) {
    var g = ctx.createRadialGradient(x, y, 0, x, y, r * 3);
    g.addColorStop(0, 'rgba(255,250,210,' + a + ')');
    g.addColorStop(0.35, 'rgba(246,206,96,' + a * 0.7 + ')');
    g.addColorStop(1, 'rgba(246,206,96,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, r * 3, 0, 6.283); ctx.fill();
  }
  function frame(t) {
    ctx.clearRect(0, 0, W, H);
    for (var i = 0; i < motes.length; i++) {
      var m = motes[i];
      m.y -= m.vy; m.ph += 0.01;
      var x = m.x + Math.sin(m.ph) * 18 * m.sw;
      var dx = x - mouse.x, dy = m.y - mouse.y, d = dx * dx + dy * dy;
      if (d < 9000) { m.x += dx / Math.sqrt(d + 1) * 1.6; m.y += dy / Math.sqrt(d + 1) * 1.6; }
      if (m.y < -20) motes[i] = mote(false);
      glow(x, m.y, m.r, m.a * (0.75 + 0.25 * Math.sin(t / 700 + m.ph * 3)));
    }
    for (var k = puffs.length - 1; k >= 0; k--) {
      var p = puffs[k];
      p.x += p.vx; p.y += p.vy; p.vx *= 0.94; p.vy = p.vy * 0.94 - 0.03; p.life -= 0.018;
      if (p.life <= 0) { puffs.splice(k, 1); continue; }
      glow(p.x, p.y, p.r, p.life);
    }
    requestAnimationFrame(frame);
  }
  function puff(x, y, n) {
    if (!ctx || still) return;
    for (var i = 0; i < (n || 16); i++) {
      var a = Math.random() * 6.283, s = 1.5 + Math.random() * 3.5;
      puffs.push({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 1.5, r: 1.5 + Math.random() * 2.5, life: 1 });
    }
  }
  if (ctx && !still) {
    resize();
    window.addEventListener('resize', resize);
    var n = Math.round(Math.min(46, W * H / 26000));
    for (var i = 0; i < n; i++) motes.push(mote(true));
    window.addEventListener('pointermove', function (e) { mouse.x = e.clientX; mouse.y = e.clientY; });
    document.addEventListener('pointerleave', function () { mouse.x = mouse.y = -999; });
    requestAnimationFrame(frame);
  }

  // ---------------------------------------------------------------- speech bubble
  var bubble = null, bubbleTimer = 0;
  function hush() {
    clearTimeout(bubbleTimer);
    if (!bubble) return;
    var b = bubble;
    bubble = null;
    b.classList.add('out');
    setTimeout(function () { b.remove(); }, 200);
  }
  // A tap anywhere else (or Escape, or scrolling away) closes the bubble at once.
  document.addEventListener('pointerdown', function (e) {
    if (bubble && !e.target.closest('[data-critter]')) hush();
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') hush(); });
  window.addEventListener('scroll', function () { if (bubble) hush(); }, { passive: true });
  function say(el, title, text) {
    if (bubble) bubble.remove();
    clearTimeout(bubbleTimer);
    bubble = document.createElement('div');
    bubble.className = 'bubble';
    bubble.innerHTML = '<b></b><span></span>';
    bubble.firstChild.textContent = title;
    bubble.lastChild.textContent = text;
    document.body.appendChild(bubble);
    var r = el.getBoundingClientRect();
    var bw = bubble.offsetWidth, bh = bubble.offsetHeight;
    var cx = r.left + r.width / 2;
    var left = Math.max(10, Math.min(window.innerWidth - bw - 10, cx - bw / 2));
    var top = r.top - bh - 16;
    bubble.style.left = left + window.scrollX + 'px';
    bubble.style.top = Math.max(8, top) + window.scrollY + 'px';
    bubble.style.setProperty('--tail', Math.max(18, Math.min(bw - 18, cx - left)) + 'px');
    bubbleTimer = setTimeout(hush, 2400);
  }
  function hop(el) {
    el.classList.remove('hop'); void el.offsetWidth; el.classList.add('hop');
    var r = el.getBoundingClientRect();
    puff(r.left + r.width / 2, r.top + r.height * 0.4, 18);
  }
  document.addEventListener('animationend', function (e) {
    if (e.animationName === 'hop') {
      var b = e.target.closest('.hop');
      if (b) b.classList.remove('hop');
    }
  });
  function meet(el) {
    var c = C[el.dataset.critter];
    hop(el);
    if (c) say(el, c[root.lang], root.lang === 'tr' ? c.bt : c.be);
  }
  document.querySelectorAll('.peek').forEach(function (b) {
    b.addEventListener('click', function () { meet(b); });
  });

  // ---------------------------------------------------------------- the meadow
  // Every critter of the game walks by on the same ground at its own size; big visitors and
  // small crew mixed. Hover (or a tap) holds the parade still so you can meet one.
  var meadow = document.getElementById('meadow');
  if (meadow) {
    var big = [], small = [];
    Object.keys(C).forEach(function (id) { (C[id].v ? big : small).push(id); });
    var order = [];
    while (big.length || small.length) {
      if (big.length) order.push(big.shift());
      if (small.length) order.push(small.shift());
      if (small.length) order.push(small.shift());
    }
    var html = order.map(function (id) {
      var c = C[id], fly = /moth/.test(id);
      return '<button class="critter' + (fly ? ' fly' : '') + '" data-critter="' + id + '" style="height:' + c.h +
        'px"><img src="assets/critters/' + id + '.webp" alt="" width="' + c.w + '" height="' + c.h + '" decoding="async"></button>';
    }).join('');
    meadow.innerHTML = html + html.replace(/<button /g, '<button tabindex="-1" aria-hidden="true" ');
    var holdTimer = 0, wrap = meadow.parentNode;
    meadow.addEventListener('click', function (e) {
      var b = e.target.closest('.critter');
      if (!b) return;
      wrap.classList.add('hold');
      clearTimeout(holdTimer);
      holdTimer = setTimeout(function () { wrap.classList.remove('hold'); }, 2400);
      meet(b);
    });
  }

  // ---------------------------------------------------------------- hidden critters
  var hidden = document.querySelectorAll('.hide-critter');
  var found = [];
  try { found = JSON.parse(store('found') || '[]'); } catch (e) { found = []; }
  var chip = document.getElementById('found');
  function showFound(pop) {
    if (!found.length) return;
    var all = found.length >= hidden.length;
    chip.hidden = false;
    chip.classList.toggle('done', all);
    chip.textContent = all
      ? (root.lang === 'tr' ? 'Saklanan herkesi buldun! 🎉' : 'You found everyone hiding! 🎉')
      : (root.lang === 'tr' ? 'Saklanan dostlar: ' : 'Hidden friends: ') + found.length + ' / ' + hidden.length;
    if (pop) { chip.style.animation = 'none'; void chip.offsetWidth; chip.style.animation = ''; }
  }
  hidden.forEach(function (b) {
    var id = b.dataset.critter;
    if (found.indexOf(id) >= 0) b.classList.add('got');
    b.addEventListener('click', function () {
      var c = C[id];
      var fresh = found.indexOf(id) < 0;
      if (fresh) { found.push(id); store('found', JSON.stringify(found)); }
      b.classList.add('got');
      hop(b);
      var tr = root.lang === 'tr';
      var title = c ? c[root.lang] : '';
      var text = fresh
        ? (tr ? 'Beni buldun! ' : 'You found me! ') + found.length + ' / ' + hidden.length
        : (c ? (tr ? c.bt : c.be) : '');
      say(b, title, text);
      showFound(true);
      if (fresh) puff(b.getBoundingClientRect().left + 20, b.getBoundingClientRect().top + 10, 34);
    });
  });

  // ---------------------------------------------------------------- reveal on scroll
  var rev = document.querySelectorAll('.reveal');
  // Whatever is on screen at load shows at once; the rest rises in as it scrolls into view.
  rev.forEach(function (el) {
    var r = el.getBoundingClientRect();
    if (r.top < window.innerHeight && r.bottom > 0) {
      el.classList.add('seen', 'now');
    }
  });
  if ('IntersectionObserver' in window && !still) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('seen'); io.unobserve(e.target); } });
    }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
    rev.forEach(function (el) { io.observe(el); });
  } else {
    rev.forEach(function (el) { el.classList.add('seen'); });
  }

  // ---------------------------------------------------------------- trailer + screenshots
  document.querySelectorAll('.video').forEach(function (v) {
    v.querySelector('.play').addEventListener('click', function () {
      v.innerHTML = '<iframe src="https://www.youtube-nocookie.com/embed/' + v.dataset.id +
        '?autoplay=1&rel=0" title="Rootlight trailer" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>';
    });
  });
  document.querySelectorAll('.shots img').forEach(function (im) {
    im.addEventListener('click', function () {
      var d = document.createElement('div');
      d.className = 'lb';
      d.innerHTML = '<img alt="">';
      d.firstChild.src = im.src;
      d.addEventListener('click', function () { d.remove(); });
      document.addEventListener('keydown', function esc(e) {
        if (e.key === 'Escape') { d.remove(); document.removeEventListener('keydown', esc); }
      });
      document.body.appendChild(d);
    });
  });

  var saved = store('lang');
  setLang(saved || ((navigator.language || '').toLowerCase().indexOf('tr') === 0 ? 'tr' : 'en'));
  showFound(false);
  document.getElementById('y').textContent = new Date().getFullYear();
})();
