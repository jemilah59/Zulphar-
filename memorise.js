/* Zulphar - Memorise mode, part 1: practice, progress, streak, daily reminder */
(function () {
  var API = 'https://api.alquran.cloud/v1/';
  var QC = 'zulphar-quran-v1';
  var AC = 'zulphar-audio-v1';
  var EDS3 = 'quran-uthmani,en.sahih,en.transliteration';
  var EDS2 = 'quran-uthmani,en.sahih';
  var token = 0;
  var audio = new Audio();

  var st = document.createElement('style');
  st.textContent =
    '.mbar{height:10px;background:var(--edge);border-radius:6px;overflow:hidden;margin-top:6px}' +
    '.mbar i{display:block;height:100%;background:var(--green)}' +
    '.hw{background:var(--edge);color:transparent;border-radius:6px;user-select:none}' +
    '.mrow{display:flex;gap:8px;flex-wrap:wrap}' +
    '.mrow .tog{flex:1;min-width:110px}' +
    '.minput{height:44px;border:2px solid var(--edge);border-radius:12px;background:var(--card);color:var(--ink);font:inherit;padding:0 10px}' +
    '.mtag{color:var(--green);font-weight:700;font-size:.85rem}' +
    '.mbig{font-size:1.15rem;font-weight:700}';
  document.head.appendChild(st);

  function noop() {}
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function load(k, def) { try { var v = JSON.parse(localStorage.getItem(k)); return v === null ? def : v; } catch (e) { return def; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  /* ---- progress, streak ---- */
  function knownList(n) { return load('mem', {})[n] || []; }
  function setKnown(n, arr) {
    var m = load('mem', {});
    if (arr.length) m[n] = arr; else delete m[n];
    save('mem', m);
  }
  function pad2(x) { return ('0' + x).slice(-2); }
  function ymd(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function dayNum(s) { var p = s.split('-'); return Math.round(new Date(+p[0], +p[1] - 1, +p[2], 12).getTime() / 86400000); }
  function logDay() {
    var d = load('memdays', []), t = ymd(new Date());
    if (d.indexOf(t) < 0) { d.push(t); save('memdays', d.slice(-500)); }
  }
  function streakInfo() {
    var days = load('memdays', []), set = {};
    days.forEach(function (x) { set[x] = 1; });
    var c = new Date(), today = ymd(c);
    if (!set[today]) c.setDate(c.getDate() - 1);
    var n = 0;
    while (set[ymd(c)]) { n++; c.setDate(c.getDate() - 1); }
    var last = days.length ? days.slice().sort().pop() : null;
    return { streak: n, ago: last ? dayNum(today) - dayNum(last) : null };
  }
  function nudge(s) {
    if (s.ago === null) return 'Start today with one short ayah. Even 5 minutes counts.';
    if (s.ago === 0) return 'Well done, you practised today. Streak: ' + s.streak + (s.streak === 1 ? ' day.' : ' days.');
    if (s.ago === 1) return 'Practise today to keep your ' + s.streak + '-day streak going.';
    return 'You last practised ' + s.ago + ' days ago. Come back today, even for 5 minutes.';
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
    box.innerHTML = '<div class="card"><p>Could not load. Please check your internet and try again. ' +
      'A surah you have opened before works without internet.</p><button class="tog" id="mretry">Try again</button></div>';
    document.getElementById('mretry').onclick = route;
  }

  /* ---- daily reminder file for the phone calendar ---- */
  function makeICS(timeStr) {
    var p = (timeStr || '20:00').split(':'), h = +p[0], m = +p[1];
    var d = new Date();
    d.setHours(h, m, 0, 0);
    if (d <= new Date()) d.setDate(d.getDate() + 1);
    var start = '' + d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()) + 'T' + pad2(h) + pad2(m) + '00';
    var now = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Zulphar//Memorise//EN', 'BEGIN:VEVENT',
      'UID:zulphar-memorise-' + Date.now() + '@zulphar', 'DTSTAMP:' + now, 'DTSTART:' + start,
      'DURATION:PT15M', 'RRULE:FREQ=DAILY', 'SUMMARY:Zulphar - time to revise',
      'DESCRIPTION:Open Zulphar and practise your memorisation today.',
      'BEGIN:VALARM', 'TRIGGER:PT0M', 'ACTION:DISPLAY', 'DESCRIPTION:Time to revise', 'END:VALARM',
      'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  }
  function downloadICS(timeStr) {
    var blob = new Blob([makeICS(timeStr)], { type: 'text/calendar' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'zulphar-reminder.ics';
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  /* ---- memorise home: streak, reminder, surah list ---- */
  function showHome(box, t) {
    $('title').textContent = 'Memorise';
    var s = streakInfo();
    box.innerHTML =
      '<div class="card"><h2>Memorise</h2><p class="mbig">Streak: ' + s.streak + (s.streak === 1 ? ' day' : ' days') + '</p>' +
      '<p>' + esc(nudge(s)) + '</p></div>' +
      '<div class="card"><h2>Daily reminder</h2>' +
      '<p>Pick a time. Zulphar makes a reminder file. Open it and add it to your phone calendar. Your phone will then remind you every day, even when Zulphar is closed.</p>' +
      '<div class="mrow"><input id="mtime" class="minput" type="time" value="' + esc(load('remtime', '20:00')) + '" aria-label="Reminder time">' +
      '<button class="tog" id="mrem">Remind me daily</button></div></div>' +
      '<input id="qsearch" class="qsearch" type="search" placeholder="Search surah by name or number" aria-label="Search surahs">' +
      '<div id="mlist" class="card qlist"><p class="muted">Loading...</p></div>';
    document.getElementById('mrem').onclick = function () {
      var v = document.getElementById('mtime').value || '20:00';
      save('remtime', v);
      downloadICS(v);
    };
    getC(API + 'surah', QC).then(function (j) {
      if (t !== token) return;
      var all = j.data;
      var input = document.getElementById('qsearch');
      function draw() {
        var q = input.value.trim().toLowerCase();
        var rows = all.filter(function (x) {
          if (!q) return true;
          return String(x.number) === q || x.englishName.toLowerCase().indexOf(q) > -1 ||
            x.englishNameTranslation.toLowerCase().indexOf(q) > -1;
        }).map(function (x) {
          var k = knownList(x.number).length, pct = Math.round(k / x.numberOfAyahs * 100);
          return '<a class="srow" href="#/memorise/' + x.number + '">' +
            '<span class="num">' + x.number + '</span>' +
            '<span class="mid"><b>' + esc(x.englishName) + '</b><small>' + k + ' of ' + x.numberOfAyahs + ' ayahs memorised' +
            (k === x.numberOfAyahs ? ' - complete' : '') + '</small>' +
            '<span class="mbar"><i style="width:' + pct + '%"></i></span></span>' +
            '<span class="ar" lang="ar" dir="rtl">' + esc(x.name) + '</span></a>';
        });
        document.getElementById('mlist').innerHTML = rows.length ? rows.join('') : '<p class="muted">No surah found.</p>';
      }
      input.oninput = draw;
      draw();
    }).catch(function () { if (t === token) fail(box); });
  }

  /* ---- practice one surah ---- */
  function showPractice(box, n, t) {
    box.innerHTML = '<p class="muted">Loading...</p>';
    var jobs = [loadSurah(n)];
    if (n !== 1 && n !== 9) jobs.push(loadSurah(1));
    jobs.push(getC(API + 'surah/' + n + '/ar.alafasy', AC).catch(function () { return null; }));
    Promise.all(jobs).then(function (r) {
      if (t !== token) return;
      var ar = pick(r[0].data, 'quran-uthmani');
      var en = pick(r[0].data, 'en.sahih');
      var fa = jobs.length === 3 ? pick(r[1].data, 'quran-uthmani') : null;
      var bis = fa ? fa.ayahs[0].text.trim() : '';
      var au = r[r.length - 1];
      var urls = au ? au.data.ayahs.map(function (a) { return a.audio; }) : null;
      var total = ar.ayahs.length;
      var texts = ar.ayahs.map(function (a, i) { return i === 0 ? cut(a.text, bis) : a.text; });
      var cur = 0, N = parseInt(load('memN', 10), 10) || 10, rep = 0, running = false, peek = false, finished = false;

      box.innerHTML =
        '<div class="card qhead"><span class="ar" lang="ar" dir="rtl">' + esc(ar.name) + '</span>' +
        '<h2>' + n + '. ' + esc(ar.englishName) + '</h2><div class="muted" id="mprog"></div>' +
        '<div class="mbar"><i id="mfill"></i></div></div>' +
        '<div class="card"><div class="muted" id="mlabel"></div>' +
        '<p class="aya" id="mtext" lang="ar" dir="rtl"></p><p class="mean" id="mmean"></p>' +
        '<p class="mbig" id="mstat"></p>' +
        '<div class="mrow"><button class="tog" id="mgo">Start</button><button class="tog" id="mpeek">Reveal</button></div>' +
        '<div class="mrow"><label class="muted" for="mrep" style="align-self:center">Repeats:</label>' +
        '<select id="mrep" class="minput"><option>5</option><option>10</option><option>20</option></select></div>' +
        '<div class="mrow"><button class="tog" id="mprev">Previous ayah</button>' +
        '<button class="tog" id="mnext">Next ayah</button></div>' +
        '<div class="mrow"><button class="tog" id="mknow"></button></div></div>' +
        '<div class="card"><div class="mrow"><button class="tog" id="mall"></button></div>' +
        '<p class="qnote">Marking is on your honour. A teacher should still listen to your recitation. Tests are coming next.</p></div>' +
        '<div class="qnav"><a class="btn" href="#/memorise">All surahs</a></div>';

      var el = {};
      ['mprog', 'mfill', 'mlabel', 'mtext', 'mmean', 'mstat', 'mgo', 'mpeek', 'mrep', 'mprev', 'mnext', 'mknow', 'mall']
        .forEach(function (id) { el[id] = document.getElementById(id); });
      el.mrep.value = String(N);

      function level() {
        if (!running || peek) return 'full';
        var f = rep / N;
        return f <= 0.3 ? 'full' : (f <= 0.6 ? 'half' : 'all');
      }
      function paint() {
        var words = texts[cur].split(' ');
        var lv = level(), half = Math.ceil(words.length / 2);
        var html = words.map(function (w, i) {
          var hide = lv === 'all' || (lv === 'half' && i >= half);
          return hide ? '<span class="hw">' + esc(w) + '</span>' : esc(w);
        }).join(' ');
        el.mtext.innerHTML = html + '<span class="no">' + (cur + 1) + '</span>';
        el.mmean.textContent = en.ayahs[cur].text;
        el.mmean.style.display = (running && lv !== 'full') ? 'none' : '';
        el.mlabel.textContent = 'Ayah ' + (cur + 1) + ' of ' + total;
        var kn = knownList(n), isKnown = kn.indexOf(cur + 1) > -1;
        el.mknow.textContent = isKnown ? 'Memorised (tap to undo)' : 'I know this ayah';
        el.mprog.textContent = kn.length + ' of ' + total + ' ayahs memorised';
        el.mfill.style.width = Math.round(kn.length / total * 100) + '%';
        el.mall.textContent = kn.length === total ? 'Unmark the whole surah' : 'I have memorised the whole surah';
        el.mgo.textContent = running ? 'Stop' : 'Start';
        el.mpeek.textContent = peek ? 'Hide again' : 'Reveal';
        if (running) el.mstat.textContent = 'Repeat ' + rep + ' of ' + N + ' - ' + (lv === 'full' ? 'full text' : lv === 'half' ? 'half hidden' : 'fully hidden');
        else if (finished) el.mstat.textContent = 'Now say it without looking. Did you remember it?';
        else el.mstat.textContent = '';
      }
      function stopRun() { running = false; audio.pause(); audio.onended = null; }
      function playOnce() {
        audio.src = urls[cur];
        audio.onended = function () {
          if (!running) return;
          if (rep < N) { rep++; paint(); playOnce(); }
          else { running = false; finished = true; logDay(); paint(); }
        };
        audio.play().catch(noop);
      }
      el.mgo.onclick = function () {
        if (running) { stopRun(); paint(); return; }
        if (!urls) { el.mstat.textContent = 'The recitation needs internet. Please try again later.'; return; }
        rep = 1; running = true; finished = false; peek = false;
        paint(); playOnce();
      };
      el.mpeek.onclick = function () { peek = !peek; paint(); };
      el.mrep.onchange = function () { N = parseInt(el.mrep.value, 10) || 10; save('memN', N); };
      function go(d) {
        stopRun(); finished = false; peek = false;
        cur = Math.max(0, Math.min(total - 1, cur + d));
        paint();
      }
      el.mprev.onclick = function () { go(-1); };
      el.mnext.onclick = function () { go(1); };
      el.mknow.onclick = function () {
        var kn = knownList(n), i = kn.indexOf(cur + 1);
        if (i > -1) kn.splice(i, 1); else { kn.push(cur + 1); logDay(); }
        setKnown(n, kn);
        paint();
      };
      el.mall.onclick = function () {
        var kn = knownList(n);
        if (kn.length === total) setKnown(n, []);
        else {
          var all = [];
          for (var i = 1; i <= total; i++) all.push(i);
          setKnown(n, all);
          logDay();
        }
        paint();
      };
      paint();
      $('title').textContent = 'Memorise: ' + ar.englishName;
      window.scrollTo(0, 0);
    }).catch(function () { if (t === token) fail(box); });
  }

  /* ---- decide what to show ---- */
  function route() {
    var box = document.getElementById('mroot');
    if (!box) return;
    token++;
    var m = (location.hash || '').match(/^#\/memorise\/(\d+)$/);
    var n = m ? parseInt(m[1], 10) : 0;
    if (n >= 1 && n <= 114) showPractice(box, n, token); else showHome(box, token);
  }
  function holder() { return '<div id="mroot"></div>'; }
  function leave() { audio.pause(); audio.onended = null; }

  pages.memorise = { title: 'Memorise', html: holder };
  for (var i = 1; i <= 114; i++) pages['memorise/' + i] = { title: 'Memorise', html: holder };
  var home = pages[''].html;
  pages[''].html = function () {
    return home().replace(/<\/div>$/, '<a class="btn main" href="#/memorise"><span class="emoji">&#129504;</span>Memorise</a></div>');
  };
  var more = pages.more.html;
  pages.more.html = function () {
    return more().replace(/<\/div>$/, '<a href="#/memorise">Memorise</a></div>');
  };

  window.addEventListener('hashchange', function () { leave(); route(); });
  var r = (location.hash || '').replace(/^#\/?/, '');
  if (r === '' || r === 'more' || r.indexOf('memorise') === 0) render();
  route();
})();
