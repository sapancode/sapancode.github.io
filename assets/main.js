(function () {
  var root = document.documentElement;

  // Language: saved choice > browser language
  function setLang(l) {
    root.lang = l;
    try { localStorage.setItem('lang', l); } catch (e) {}
    document.querySelectorAll('img[data-shot]').forEach(function (im) {
      im.src = 'assets/' + l + '/shot' + im.dataset.shot + '.jpg';
    });
  }
  var saved; try { saved = localStorage.getItem('lang'); } catch (e) {}
  setLang(saved || ((navigator.language || '').toLowerCase().indexOf('tr') === 0 ? 'tr' : 'en'));
  document.getElementById('lang').addEventListener('click', function () {
    setLang(root.lang === 'en' ? 'tr' : 'en');
  });

  // Game accordion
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
  });

  // YouTube: load only on click
  document.querySelectorAll('.video').forEach(function (v) {
    v.querySelector('.play').addEventListener('click', function () {
      v.innerHTML = '<iframe src="https://www.youtube-nocookie.com/embed/' + v.dataset.id +
        '?autoplay=1&rel=0" title="Rootlight trailer" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>';
    });
  });

  // Screenshot lightbox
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

  document.getElementById('y').textContent = new Date().getFullYear();
})();
