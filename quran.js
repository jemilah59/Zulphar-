/* Zulphar - Stage 2: Qur'an list and reader (with transliteration) */
(function () {
  var API = 'https://api.alquran.cloud/v1/';
  var CACHE = 'zulphar-quran-v1';
  var EDS3 = 'quran-uthmani,en.sahih,en.transliteration';
  var EDS2 = 'quran-uthmani,en.sahih';
  var token = 0;

  /* styles for this section */
  var st = document.createElement('style');
  st.textContent =
    '.qsearch{width:100%;height:50px;padding:0 16px;margin-bottom:14px;border:2px solid var(--edge);border-radius:14px;background:var(--card);color:var(--ink);font:inherit}' +
    '.qlist{padding:4px 14px}' +
    '.qlist .srow{display:flex;align-items:center;gap:12px;padding:12px 0;border-bottom:1px solid var(--edge);text-decoration:none;color:var(--ink)}' +
    '.qlist .srow:last-child{border-bottom:0}' +
    '.srow .num{flex:0 0 40px;height:40px;display:flex;align-items:center;justify-content:center;border:2px solid var(--gold);border-radius:50%;font-weight:700;font-size:.9rem}' +
    '.srow .mid{flex:1;min-width:0;display:flex;flex-direction:column}' +
    '.srow .mid small{color:var(--muted)}' +
    '.srow .ar,.qhead .ar{font-family:"Amiri","Noto Naskh Arabic","Traditional Arabic",serif;font-size:1.45rem;white-space:nowrap}' +
    '.qhead{text-align:center}' +
    '.qhead .ar{display:block;font-size:2.2rem;white-space:normal}' +
    '.qhead h2{margin:4px 0}' +
    '.tgrow{display:flex;gap:10px;justify-content:center;flex-wrap:wrap}' +
    '.tog{min-height:44px;padding:0 16px;border:2px solid var(--green);border-radius:12px;background:var(--card);color:var(--ink);font:inherit;font-weight:700;cursor:pointer;margin-top:10px}' +
    '.bis{text-align:center;margin:8px 0}' +
    '.ayah{padding:14px 0;border-bottom:1px solid var(--edge)}' +
    '.aya{font-family:"Amiri","Noto Naskh Arabic","Traditional Arabic",serif;font-size:2rem;line-height:2.3;margin:0;text-align:right}' +
    '.aya .no{display:inline-flex;align-items:center;justify-content:center;width:2rem;height:2rem;margin:0 8px;border:2px solid var(--gold);border-radius:50%;font:700 .8rem "Segoe UI",Arial,sans-serif}' +
    '.tr{margin:2px 0 6px;font-style:italic;font-size:1.1rem;color:var(--green)}' +
    ':root[data-theme="dark"] .tr{color:var(--gold)}' +
    '.mean{margin:4px 0 0;color:var(--ink)}' +
    '.hide-en .mean{display:none}' +
    '.hide-tr .tr{display:none}' +
    '.qnav{display:flex;gap:12px;margin-top:18px}' +
    '.qnav .btn{flex:1;min-height:56px}' +
    '.qnote{font-size:.85rem;color:var(--muted);margin-top:16px}';
  document.head.appendChild(st);

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
  function pref(k) { try { return localStorage.getItem(k) !== 'off'; } catch (e) { return true; } }
  function setPref(k, on) { try { localStorage.setItem(k, on ? 'on' : 'off'); } catch (e) {} }

  /* get data: use the saved copy if we have one, otherwise download it and save it */
  function getJSON(url) {
    var opening = window.caches ? caches.open(CACHE) : Promise.resolve(null);
    return opening.then(function (cache) {
      var look = cache ? cache.match(url) : Promise.resolve(null);
      return look.then(function (saved) {
        if (saved) return saved.json();
        return fetch(url).then(function (res) {
          if (!res.ok) throw new Error('bad response');
          if (cache) cache.put(url, res.clone());
          return res.json();
        });
      });
    });
  }

  /* try with transliteration first; if that is not available, use Arabic + English only */
  function loadSurah(n) {
    return getJSON(API + 'surah/' + n + '/editions/' + EDS3).catch(function () {
      return getJSON(API + 'surah/' + n + '/editions/' + EDS2);
    });
  }

  function fail(box) {
    box.innerHTML = '<div class="card"><p>Could not load. Please check your internet and try again. ' +
      'After a surah has opened once, it works without internet.</p>' +
      '<button class="tog" id="retry">Try again</button></div>';
    document.getElementById('retry').onclick = route;
  }

  /* ---- the list of 114 surahs ---- */
  function showList(box, t) {
    $('title').textContent = "Qur'an";
    box.innerHTML = '<input id="qsearch" class="qsearch" type="search" placeholder="Search by name or number" aria-label="Search surahs">' +
      '<div id="qlist" class="card qlist"><p class="muted">Loading...</p></div>';
    getJSON(API + 'surah').then(function (j) {
      if (t !== token) return;
      var all = j.data;
      var input = document.getElementById('qsearch');
      function draw() {
        var q = input.value.trim().toLowerCase();
        var rows = all.filter(function (s) {
          if (!q) return true;
          return String(s.number) === q ||
            s.englishName.toLowerCase().indexOf(q) > -1 ||
            s.englishNameTranslation.toLowerCase().indexOf(q) > -1 ||
            s.name.indexOf(q) > -1;
        }).map(function (s) {
          return '<a class="srow" href="#/quran/' + s.number + '">' +
            '<span class="num">' + s.number + '</span>' +
            '<span class="mid"><b>' + esc(s.englishName) + '</b><small>' + esc(s.englishNameTranslation) +
            ' - ' + s.numberOfAyahs + ' ayahs</small></span>' +
            '<span class="ar" lang="ar" dir="rtl">' + esc(s.name) + '</span></a>';
        });
        document.getElementById('qlist').innerHTML = rows.length ? rows.join('') : '<p class="muted">No surah found.</p>';
      }
      input.oninput = draw;
      draw();
    }).catch(function () { if (t === token) fail(box); });
  }

  /* ---- one surah ---- */
  function pick(data, id) {
    for (var i = 0; i < data.length; i++) if (data[i].edition.identifier === id) return data[i];
    return null;
  }
  function cut(text, prefix) {
    if (prefix && text.indexOf(prefix) === 0) return text.slice(prefix.length).trim();
    return text;
  }
  function first(ed) { return ed ? ed.ayahs[0].text.trim() : ''; }

  function showSurah(box, n, t) {
    box.innerHTML = '<p class="muted">Loading...</p>';
    var jobs = [loadSurah(n)];
    if (n !== 1 && n !== 9) jobs.push(loadSurah(1));
    Promise.all(jobs).then(function (r) {
      if (t !== token) return;
      var ar = pick(r[0].data, 'quran-uthmani');
      var en = pick(r[0].data, 'en.sahih');
      var tr = pick(r[0].data, 'en.transliteration');
      var fData = r[1] ? r[1].data : [];
      var bisAr = first(pick(fData, 'quran-uthmani'));
      var bisEn = first(pick(fData, 'en.sahih'));
      var bisTr = first(pick(fData, 'en.transliteration'));
      var stripped = false;
      var html = '';
      ar.ayahs.forEach(function (a, i) {
        var text = a.text;
        var enText = en.ayahs[i].text;
        var trText = tr ? tr.ayahs[i].text : '';
        if (i === 0) {
          var c = cut(text, bisAr);
          if (c !== text) { stripped = true; text = c; }
          enText = cut(enText, bisEn);
          trText = cut(trText, bisTr);
        }
        html += '<div class="ayah"><p class="aya" lang="ar" dir="rtl">' + esc(text) +
          '<span class="no">' + a.numberInSurah + '</span></p>' +
          (tr ? '<p class="tr">' + esc(trText) + '</p>' : '') +
          '<p class="mean">' + esc(enText) + '</p></div>';
      });
      var bis = '';
      if (stripped) {
        bis = '<div class="bis"><p class="aya" lang="ar" dir="rtl" style="text-align:center">' + esc(bisAr) + '</p>' +
          (tr && bisTr ? '<p class="tr">' + esc(bisTr) + '</p>' : '') +
          '<p class="mean">' + esc(bisEn) + '</p></div>';
      }
      var showEn = pref('qen');
      var showTr = pref('qtr');
      var nav = '<div class="qnav">' +
        (n > 1 ? '<a class="btn" href="#/quran/' + (n - 1) + '">Previous</a>' : '') +
        '<a class="btn" href="#/quran">All surahs</a>' +
        (n < 114 ? '<a class="btn" href="#/quran/' + (n + 1) + '">Next</a>' : '') + '</div>';
      box.innerHTML =
        '<div class="card qhead"><span class="ar" lang="ar" dir="rtl">' + esc(ar.name) + '</span>' +
        '<h2>' + n + '. ' + esc(ar.englishName) + '</h2>' +
        '<div class="muted">' + esc(ar.englishNameTranslation) + ' - ' + esc(ar.revelationType) + ' - ' + ar.numberOfAyahs + ' ayahs</div>' +
        '<div class="tgrow">' + (tr ? '<button class="tog" id="togtr"></button>' : '') +
        '<button class="tog" id="togen"></button></div></div>' +
        '<div id="ayahs" class="card">' + bis + html + '</div>' + nav +
        '<p class="qnote">English is a translation of the meaning, not the Qur\'an itself. ' +
        'Transliteration helps you read the Arabic in English letters, but it is not exact pronunciation. ' +
        'Please learn recitation with a teacher. ' +
        'Arabic: Tanzil text (Uthmani). English: Saheeh International. All from AlQuran Cloud (alquran.cloud).</p>';
      var ay = document.getElementById('ayahs');
      var btnEn = document.getElementById('togen');
      var btnTr = document.getElementById('togtr');
      function paint() {
        ay.classList.toggle('hide-en', !showEn);
        ay.classList.toggle('hide-tr', !showTr);
        btnEn.textContent = showEn ? 'English meaning: On' : 'English meaning: Off';
        if (btnTr) btnTr.textContent = showTr ? 'Transliteration: On' : 'Transliteration: Off';
      }
      btnEn.onclick = function () { showEn = !showEn; setPref('qen', showEn); paint(); };
      if (btnTr) btnTr.onclick = function () { showTr = !showTr; setPref('qtr', showTr); paint(); };
      paint();
      $('title').textContent = ar.englishName;
      window.scrollTo(0, 0);
    }).catch(function () { if (t === token) fail(box); });
  }

  /* ---- decide what to show ---- */
  function route() {
    var box = document.getElementById('qroot');
    if (!box) return;
    token++;
    var hl = document.querySelector('.bottom a[data-r="quran"]');
    if (hl) hl.classList.add('on');
    var m = (location.hash || '').match(/^#\/quran\/(\d+)$/);
    var n = m ? parseInt(m[1], 10) : 0;
    if (n >= 1 && n <= 114) showSurah(box, n, token); else showList(box, token);
  }

  /* tell the app these pages exist */
  function holder() { return '<div id="qroot"></div>'; }
  pages.quran = { title: "Qur'an", html: holder };
  for (var i = 1; i <= 114; i++) pages['quran/' + i] = { title: 'Surah ' + i, html: holder };

  window.addEventListener('hashchange', route);
  render();
  route();
})();
