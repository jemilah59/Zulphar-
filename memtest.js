/* Zulphar - Memorise mode, part 2: surah test */
(function () {
  var API = 'https://api.alquran.cloud/v1/';
  var QC = 'zulphar-quran-v1';
  var EDS3 = 'quran-uthmani,en.sahih,en.transliteration';
  var EDS2 = 'quran-uthmani,en.sahih';
  var token = 0;

  var st = document.createElement('style');
  st.textContent =
    '.opt{display:block;width:100%;text-align:right;font-family:"Amiri","Noto Naskh Arabic","Traditional Arabic",serif;font-size:1.5rem;line-height:2;padding:10px 14px;margin:8px 0;border:2px solid var(--edge);border-radius:14px;background:var(--card);color:var(--ink);cursor:pointer}' +
    '.opt.good{border-color:var(--green);background:rgba(63,138,98,.28)}' +
    '.opt.bad{border-color:#b3261e;background:rgba(179,38,30,.16)}';
  document.head.appendChild(st);

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function load(k, def) { try { var v = JSON.parse(localStorage.getItem(k)); return v === null ? def : v; } catch (e) { return def; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function pad2(x) { return ('0' + x).slice(-2); }
  function ymd(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function logDay() {
    var d = load('memdays', []), t = ymd(new Date());
    if (d.indexOf(t) < 0) { d.push(t); save('memdays', d.slice(-500)); }
  }
  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1)), x = a[i];
      a[i] = a[j]; a[j] = x;
    }
    return a;
  }

  /* ---- data ---- */
  function getC(url, cname) {
    var op = window.caches ? caches.open(cname) : Promise.resolve(null);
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
  function loadSurah(n) {
    return getC(API + 'surah/' + n + '/editions/' + EDS3, QC).catch(function () {
      return getC(API + 'surah/' + n + '/editions/' + EDS2, QC);
    });
  }
  function pick(data, id) {
    for (var i = 0; i < data.length; i++) if (data[i].edition.identifier === id) return data[i];
    return null;
  }
  function cut(text, prefix) {
    if (prefix && text.indexOf(prefix) === 0) return text.slice(prefix.length).trim();
    return text;
  }
  function fail(box) {
    box.innerHTML = '<div class="card"><p>Could not load the test. Please check your internet and try again. ' +
      'A surah you have opened before works without internet.</p></div>';
  }

  /* ---- make the questions ---- */
  function buildQuestions(texts) {
    var total = texts.length, pool = [], i;
    for (i = 0; i < total - 1; i++) pool.push({ t: 1, i: i });
    for (i = 0; i < total; i++) if (texts[i].split(' ').length >= 4) pool.push({ t: 2, i: i });
    shuffle(pool);
    var out = [];
    for (var p = 0; p < pool.length && out.length < 10; p++) {
      var q = pool[p].t === 1 ? nextQ(texts, pool[p].i) : completeQ(texts, pool[p].i);
      if (q) out.push(q);
    }
    return out;
  }
  function others(count, ok) {
    var idx = [];
    for (var k = 0; k < count; k++) if (ok(k)) idx.push(k);
    return shuffle(idx);
  }
  function finishQ(title, shown, correct, wrong, ayah) {
    var seen = {}, opts = [correct];
    seen[correct] = 1;
    wrong.forEach(function (w) { if (!seen[w] && opts.length < 4) { seen[w] = 1; opts.push(w); } });
    if (opts.length < 2) return null;
    shuffle(opts);
    return { title: title, shown: shown, opts: opts, answer: opts.indexOf(correct), ayah: ayah };
  }
  function nextQ(texts, i) {
    var wrong = others(texts.length, function (k) { return k !== i && k !== i + 1; }).slice(0, 3)
      .map(function (k) { return texts[k]; });
    return finishQ('Which ayah comes next?', texts[i], texts[i + 1], wrong, i + 2);
  }
  function completeQ(texts, i) {
    var words = texts[i].split(' '), h = Math.ceil(words.length / 2);
    var correct = words.slice(h).join(' ');
    var wrong = others(texts.length, function (k) { return k !== i && texts[k].split(' ').length >= 4; }).slice(0, 3)
      .map(function (k) { var w = texts[k].split(' '); return w.slice(Math.ceil(w.length / 2)).join(' '); });
    return finishQ('Complete the ayah', words.slice(0, h).join(' ') + ' ...', correct, wrong, i + 1);
  }

  /* ---- run the test ---- */
  function runTest(box, n, t) {
    box.innerHTML = '<p class="muted">Loading...</p>';
    var jobs = [loadSurah(n)];
    if (n !== 1 && n !== 9) jobs.push(loadSurah(1));
    Promise.all(jobs).then(function (r) {
      if (t !== token) return;
      var ar = pick(r[0].data, 'quran-uthmani');
      var fa = r[1] ? pick(r[1].data, 'quran-uthmani') : null;
      var bis = fa ? fa.ayahs[0].text.trim() : '';
      var texts = ar.ayahs.map(function (a, i) { return i === 0 ? cut(a.text, bis) : a.text; });
      $('title').textContent = 'Test: ' + ar.englishName;
      play(box, n, ar, texts);
    }).catch(function () { if (t === token) fail(box); });
  }

  function play(box, n, ar, texts) {
    var qs = buildQuestions(texts), idx = 0, right = 0, missed = [], done = false;
    if (!qs.length) {
      box.innerHTML = '<div class="card"><p>This surah is too short for a test. Keep practising it!</p>' +
        '<a class="btn" href="#/memorise/' + n + '">Back to practice</a></div>';
      return;
    }
    function ask() {
      var q = qs[idx];
      done = false;
      box.innerHTML =
        '<div class="card"><div class="muted">' + esc(ar.englishName) + ' - question ' + (idx + 1) + ' of ' + qs.length + '</div>' +
        '<p class="mbig">' + esc(q.title) + '</p>' +
        '<p class="aya" lang="ar" dir="rtl">' + esc(q.shown) + '</p></div>' +
        q.opts.map(function (o, i) {
          return '<button class="opt" data-i="' + i + '" lang="ar" dir="rtl">' + esc(o) + '</button>';
        }).join('') +
        '<p class="mbig" id="fb"></p><button class="tog" id="qnext" hidden></button>';
      var btns = box.querySelectorAll('.opt');
      for (var b = 0; b < btns.length; b++) {
        btns[b].onclick = function () {
          if (done) return;
          done = true;
          var chosen = parseInt(this.getAttribute('data-i'), 10);
          for (var k = 0; k < btns.length; k++) {
            if (k === q.answer) btns[k].classList.add('good');
            else if (k === chosen) btns[k].classList.add('bad');
          }
          if (chosen === q.answer) { right++; document.getElementById('fb').textContent = 'Correct. Alhamdulillah!'; }
          else { missed.push(q.ayah); document.getElementById('fb').textContent = 'Not quite. The right answer is highlighted.'; }
          var nx = document.getElementById('qnext');
          nx.textContent = idx < qs.length - 1 ? 'Next question' : 'See my result';
          nx.hidden = false;
          nx.onclick = function () { idx++; if (idx < qs.length) ask(); else result(); };
        };
      }
      window.scrollTo(0, 0);
    }
    function result() {
      var pct = Math.round(right / qs.length * 100), pass = pct >= 80;
      var tests = load('memtests', {});
      if (!tests[n] || pct > tests[n].best) tests[n] = { best: pct, date: ymd(new Date()) };
      save('memtests', tests);
      logDay();
      var uniq = [];
      missed.sort(function (a, b) { return a - b; }).forEach(function (a) { if (uniq.indexOf(a) < 0) uniq.push(a); });
      box.innerHTML =
        '<div class="card"><h2>' + (pass ? 'Alhamdulillah, you passed!' : 'Keep going, you are learning') + '</h2>' +
        '<p class="mbig">' + right + ' out of ' + qs.length + ' (' + pct + '%)</p>' +
        '<p>The pass mark is 80%. Your best score for this surah: ' + tests[n].best + '%.</p>' +
        (uniq.length ? '<p>Practise these ayahs again: ' + uniq.join(', ') + '</p>' : '<p>You got every question right.</p>') +
        '<p class="qnote">This test checks that you recognise the ayahs. It does not hear your recitation, so please also recite to a teacher.</p></div>' +
        '<div class="qnav"><button class="btn" id="again">Try again</button>' +
        '<a class="btn" href="#/memorise/' + n + '">Back to practice</a></div>';
      document.getElementById('again').onclick = function () { play(box, n, ar, texts); };
      window.scrollTo(0, 0);
    }
    ask();
  }

  /* ---- add a "Surah test" card to each practice page ---- */
  function check() {
    var mall = document.getElementById('mall');
    if (!mall || mall.getAttribute('data-t')) return;
    var m = (location.hash || '').match(/^#\/memorise\/(\d+)$/);
    if (!m) return;
    mall.setAttribute('data-t', '1');
    var n = parseInt(m[1], 10), best = load('memtests', {})[n];
    var card = mall.closest('.card');
    var div = document.createElement('div');
    div.className = 'card';
    div.innerHTML = '<h2>Surah test</h2>' +
      '<p>Test yourself when you have finished this surah. You get up to 10 questions. Pass mark: 80%.</p>' +
      (best ? '<p class="mtag">Best score: ' + best.best + '%</p>' : '') +
      '<a class="btn main" href="#/memorise/' + n + '/test">Take the surah test</a>';
    card.parentNode.insertBefore(div, card.nextSibling);
  }

  function route() {
    var box = document.getElementById('mtroot');
    if (!box) return;
    token++;
    var m = (location.hash || '').match(/^#\/memorise\/(\d+)\/test$/);
    if (m) runTest(box, parseInt(m[1], 10), token);
  }
  function holder() { return '<div id="mtroot"></div>'; }
  for (var i = 1; i <= 114; i++) pages['memorise/' + i + '/test'] = { title: 'Surah test', html: holder };

  window.addEventListener('hashchange', route);
  new MutationObserver(check).observe(document.getElementById('app'), { childList: true, subtree: true });
  var r = (location.hash || '').replace(/^#\/?/, '');
  if (/^memorise\/\d+\/test$/.test(r)) render();
  route();
  check();
})();
