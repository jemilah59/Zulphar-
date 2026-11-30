/* Zulphar - shows Qur'an verses live from AlQuran Cloud, using only the reference (for example 2:285) */
(function () {
  var API = 'https://api.alquran.cloud/v1/';
  var CN = 'zulphar-verses-v1';
  var ED = 'quran-uthmani,en.sahih';

  var st = document.createElement('style');
  st.textContent = '.lv{margin:8px 0}.lv .src{font-size:.8rem;color:var(--muted)}';
  document.head.appendChild(st);

  function noop() {}
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function cut(text, prefix) {
    if (prefix && text.indexOf(prefix) === 0) return text.slice(prefix.length).trim();
    return text;
  }
  function getC(url) {
    var op = window.caches ? caches.open(CN) : Promise.resolve(null);
    return op.then(function (c) {
      var look = c ? c.match(url) : Promise.resolve(null);
      return look.then(function (m) {
        if (m) return m.json();
        return fetch(url).then(function (r) {
          if (!r.ok) throw new Error('bad');
          if (c) c.put(url, r.clone());
          return r.json();
        });
      });
    });
  }
  function ayah(s, a) {
    return getC(API + 'ayah/' + s + ':' + a + '/editions/' + ED).then(function (j) {
      var ar = '', en = '';
      j.data.forEach(function (d) {
        if (d.edition.identifier === 'quran-uthmani') ar = d.text;
        else if (d.edition.identifier === 'en.sahih') en = d.text;
      });
      return { ar: ar, en: en };
    });
  }

  function fill(el, m) {
    var s = +m[1], a = +m[2], b = m[3] ? +m[3] : a, jobs = [];
    for (var k = a; k <= b && k <= a + 9; k++) jobs.push(ayah(s, k));
    var pre = (a === 1 && s !== 1 && s !== 9) ? ayah(1, 1) : Promise.resolve(null);
    Promise.all([Promise.all(jobs), pre]).then(function (r) {
      var list = r[0], p = r[1];
      if (p) list[0] = { ar: cut(list[0].ar, p.ar.trim()), en: cut(list[0].en, p.en.trim()) };
      var box = document.createElement('div');
      box.className = 'lv';
      box.innerHTML = '<p class="aya" lang="ar" dir="rtl">' + esc(list.map(function (x) { return x.ar; }).join(' ')) + '</p>' +
        '<p class="stext">' + esc(list.map(function (x) { return x.en; }).join(' ')) + '</p>' +
        '<p class="src">Qur\'an ' + s + ':' + (b > a ? a + '-' + b : a) + '. Arabic: Tanzil. English: Saheeh International. Via AlQuran Cloud.</p>';
      el.insertAdjacentElement('afterend', box);
    }).catch(noop);
  }

  function scan() {
    var root = document.getElementById('sroot');
    if (!root) return;
    var els = root.querySelectorAll('.muted, .stext');
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (el.getAttribute('data-v')) continue;
      var m = el.textContent.trim().match(/^(?:Qur'an )?(\d+):(\d+)(?:-(\d+))?$/);
      if (m && +m[1] >= 1 && +m[1] <= 114) {
        el.setAttribute('data-v', '1');
        fill(el, m);
      }
    }
  }

  new MutationObserver(scan).observe(document.getElementById('app'), { childList: true, subtree: true });
  scan();
})();
