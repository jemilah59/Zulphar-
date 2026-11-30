/* Zulphar - Memorise mode, part 3: juz exam */
(function () {
  var API = 'https://api.alquran.cloud/v1/';
  var QC = 'zulphar-quran-v1';
  var EDS3 = 'quran-uthmani,en.sahih,en.transliteration';
  var EDS2 = 'quran-uthmani,en.sahih';
  var token = 0;

  var st = document.createElement('style');
  st.textContent =
    '.opt{display:block;width:100%;text-align:right;font-family:"Amiri","Noto Naskh Arabic","Traditional Arabic",serif;font-size:1.5rem;line-height:2;padding:10px 14px;margin:8px 0;border:2px solid var(--edge);border-radius:14px;background:var(--card);color:var(--ink);cursor:pointer}' +
    '.opt.en{text-align:left;font-family:inherit;font-size:1.1rem;line-height:1.4;font-weight:700}' +
    '.opt.good{border-color:var(--green);background:rgba(63,138,98,.28)}' +
    '.opt.bad{border-color:#b3261e;background:rgba(179,38,30,.16)}' +
    '.jgrid{display:grid;grid-template-columns:1fr 1fr;gap:12px}' +
    '.jgrid .btn{min-height:76px}' +
    '.jgrid small{font-weight:400;color:var(--muted)}';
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
  function getC(url) {
    var op = window.caches ? caches.open(QC) : Promise.resolve(null);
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
    return getC(API + 'surah/' + n + '/editions/' + EDS3).catch(function () {
      return getC(API + 'surah/' + n + '/editions/' + EDS2);
    });
  }
  function cut(text, prefix) {
    if (prefix && text.indexOf(prefix) === 0) return text.slice(prefix.length).trim();
    return text;
  }
  function fail(box) {
    box.innerHTML = '<div class="card"><p>Could not load the exam. Please check your internet and try again. ' +
      'A juz you have opened before works without internet.</p>' +
      '<a class="btn" href="#/memorise/exam">All juz</a></div>';
  }

  /* ---- the ayahs of one juz ---- */
  function makeItems(juz, list, bis) {
    var cum = [0];
    list.forEach(function (s) { cum.push(cum[cum.length - 1] + s.numberOfAyahs); });
    return juz.ayahs.map(function (a) {
      var sn = a.surah ? a.surah.number : 0;
      if (!sn) { for (var i = 1; i < cum.length; i++) { if (a.number <= cum[i]) { sn = i; break; } } }
      var text = a.text;
      if (a.numberInSurah === 1 && sn !== 1 && sn !== 9) text = cut(text, bis);
      return { s: sn, k: a.numberInSurah, text: text, name: list[sn - 1].englishName };
    });
  }

  /* ---- make the questions ---- */
  function others(count, ok) {
    var idx = [];
    for (var k = 0; k < count; k++) if (ok(k)) idx.push(k);
    return shuffle(idx);
  }
  function finishQ(title, shown, correct, wrong, ref, en) {
    var seen = {}, opts = [correct];
    seen[correct] = 1;
    wrong.forEach(function (w) { if (!seen[w] && opts.length < 4) { seen[w] = 1; opts.push(w); } });
    if (opts.length < 2) return null;
    shuffle(opts);
    return { title: title, shown: shown, opts: opts, answer: opts.indexOf(correct), ref: ref, en: en };
  }
  function buildExam(items, count) {
    var n = items.length, pool = [], p, names = [];
    items.forEach(function (it) { if (names.indexOf(it.name) < 0) names.push(it.name); });
    for (p = 0; p < n; p++) {
      if (p < n - 1 && items[p + 1].s === items[p].s) pool.push({ t: 1, p: p });
      if (items[p].text.split(' ').length >= 4) pool.push({ t: 2, p: p });
      pool.push({ t: 3, p: p });
    }
    shuffle(pool);
    var out = [];
    for (var x = 0; x < pool.length && out.length < count; x++) {
      var q = null, c = pool[x], it = items[c.p], words, h;
      if (c.t === 1) {
        var nx = items[c.p + 1];
        q = finishQ('Which ayah comes next?', it.text, nx.text,
          others(n, function (k) { return k !== c.p && k !== c.p + 1; }).slice(0, 3).map(function (k) { return items[k].text; }),
          nx.name + ' ' + nx.k, false);
      } else if (c.t === 2) {
        words = it.text.split(' '); h = Math.ceil(words.length / 2);
        q = finishQ('Complete the ayah', words.slice(0, h).join(' ') + ' ...', words.slice(h).join(' '),
          others(n, function (k) { return k !== c.p && items[k].text.split(' ').length >= 4; }).slice(0, 3).map(function (k) {
            var w = items[k].text.split(' ');
            return w.slice(Math.ceil(w.length / 2)).join(' ');
          }), it.name + ' ' + it.k, false);
      } else {
        q = finishQ('Which surah is this ayah from?', it.text, it.name,
          shuffle(names.filter(function (m) { return m !== it.name; })).slice(0, 3), it.name + ' ' + it.k, true);
      }
      if (q) out.push(q);
    }
    return out;
  }

  /* ---- list of 30 juz ---- */
  function showList(box) {
    $('title').textContent = 'Juz exam';
    var ex = load('memexams', {}), html = '';
    for (var j = 1; j <= 30; j++) {
      html += '<a class="btn" href="#/memorise/exam/' + j + '">Juz ' + j +
        '<small>' + (ex[j] ? 'Best: ' + ex[j].best + '%' : 'Not taken') + '</small></a>';
    }
    box.innerHTML = '<div class="card"><h2>Juz exam</h2>' +
      '<p>Take the exam when you have memorised a whole juz. You get up to 20 questions from across the juz. Pass mark: 80%.</p>' +
      '<p class="qnote">The exam checks that you recognise the ayahs. It cannot hear your recitation, so please also recite to a teacher.</p></div>' +
      '<div class="jgrid">' + html + '</div>' +
      '<div class="qnav"><a class="btn" href="#/memorise">Back to Memorise</a></div>';
  }

  /* ---- one juz: intro and exam ---- */
  function showJuz(box, j, t) {
    box.innerHTML = '<p class="muted">Loading the juz. This can take a moment the first time...</p>';
    Promise.all([getC(API + 'juz/' + j + '/quran-uthmani'), getC(API + 'surah'), loadSurah(1)]).then(function (r) {
      if (t !== token) return;
      var fa = null;
      r[2].data.forEach(function (d) { if (d.edition.identifier === 'quran-uthmani') fa = d; });
      var bis = fa ? fa.ayahs[0].text.trim() : '';
      var items = makeItems(r[0].data, r[1].data, bis);
      var mem = load('mem', {}), have = 0;
      items.forEach(function (it) { if ((mem[it.s] || []).indexOf(it.k) > -1) have++; });
      $('title').textContent = 'Juz ' + j + ' exam';
      var done = have === items.length;
      box.innerHTML = '<div class="card"><h2>Juz ' + j + ' exam</h2>' +
        '<p class="mbig">' + have + ' of ' + items.length + ' ayahs marked as memorised</p>' +
        (done ? '<p>Mashaa Allah, you have marked this whole juz. Ready?</p>'
              : '<p>The exam is meant for when the whole juz is memorised. You can still try it now. Mark ayahs in Memorise to track your progress.</p>') +
        '<button class="btn main" id="xstart">Start the exam</button></div>' +
        '<div class="qnav"><a class="btn" href="#/memorise/exam">All juz</a></div>';
      document.getElementById('xstart').onclick = function () { play(box, j, items); };
    }).catch(function () { if (t === token) fail(box); });
  }

  function play(box, j, items) {
    var qs = buildExam(items, 20), idx = 0, right = 0, missed = [], done = false;
    if (!qs.length) { fail(box); return; }
    function ask() {
      var q = qs[idx];
      done = false;
      box.innerHTML =
        '<div class="card"><div class="muted">Juz ' + j + ' - question ' + (idx + 1) + ' of ' + qs.length + '</div>' +
        '<p class="mbig">' + esc(q.title) + '</p>' +
        '<p class="aya" lang="ar" dir="rtl">' + esc(q.shown) + '</p></div>' +
        q.opts.map(function (o, i) {
          return '<button class="opt' + (q.en ? ' en' : '') + '" data-i="' + i + '"' +
            (q.en ? '' : ' lang="ar" dir="rtl"') + '>' + esc(o) + '</button>';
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
          else { missed.push(q.ref); document.getElementById('fb').textContent = 'Not quite. The right answer is highlighted.'; }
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
      var ex = load('memexams', {});
      if (!ex[j] || pct > ex[j].best) ex[j] = { best: pct, date: ymd(new Date()) };
      save('memexams', ex);
      logDay();
      var uniq = [];
      missed.forEach(function (m) { if (uniq.indexOf(m) < 0) uniq.push(m); });
      box.innerHTML =
        '<div class="card"><h2>' + (pass ? 'Alhamdulillah, you passed!' : 'Keep going, you are learning') + '</h2>' +
        '<p class="mbig">' + right + ' out of ' + qs.length + ' (' + pct + '%)</p>' +
        '<p>The pass mark is 80%. Your best score for Juz ' + j + ': ' + ex[j].best + '%.</p>' +
        (uniq.length ? '<p>Practise these again: ' + esc(uniq.join(', ')) + '</p>' : '<p>You got every question right.</p>') +
        '<p class="qnote">This exam checks that you recognise the ayahs. It does not hear your recitation, so please also recite to a teacher.</p></div>' +
        '<div class="qnav"><button class="btn" id="again">Try again</button>' +
        '<a class="btn" href="#/memorise/exam">All juz</a></div>';
      document.getElementById('again').onclick = function () { play(box, j, items); };
      window.scrollTo(0, 0);
    }
    ask();
  }

  /* ---- add an "Juz exam" card to the Memorise home page ---- */
  function check() {
    var rem = document.getElementById('mrem');
    if (!rem || rem.getAttribute('data-x')) return;
    if (!/^#\/memorise\/?$/.test(location.hash || '')) return;
    rem.setAttribute('data-x', '1');
    var card = rem.closest('.card');
    var div = document.createElement('div');
    div.className = 'card';
    div.innerHTML = '<h2>Juz exam</h2><p>Finished a whole juz? Test yourself with a longer exam.</p>' +
      '<a class="btn main" href="#/memorise/exam">Go to the juz exam</a>';
    card.parentNode.insertBefore(div, card.nextSibling);
  }

  function route() {
    var box = document.getElementById('mxroot');
    if (!box) return;
    token++;
    var m = (location.hash || '').match(/^#\/memorise\/exam\/(\d+)$/);
    if (m && +m[1] >= 1 && +m[1] <= 30) showJuz(box, +m[1], token); else showList(box);
  }
  function holder() { return '<div id="mxroot"></div>'; }
  pages['memorise/exam'] = { title: 'Juz exam', html: holder };
  for (var i = 1; i <= 30; i++) pages['memorise/exam/' + i] = { title: 'Juz exam', html: holder };

  window.addEventListener('hashchange', route);
  new MutationObserver(check).observe(document.getElementById('app'), { childList: true, subtree: true });
  var r = (location.hash || '').replace(/^#\/?/, '');
  if (r.indexOf('memorise/exam') === 0) render();
  route();
  check();
})();
