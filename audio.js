/* Zulphar - Stage 2b: audio player for the Qur'an pages */
(function () {
  var API = 'https://api.alquran.cloud/v1/';
  var RECITER = 'Mishary Alafasy (via AlQuran Cloud)';
  var OWNER = 'Recitation by the site owner';
  var RATES = [0.75, 1, 1.25, 1.5];
  var audio = new Audio();
  audio.preload = 'metadata';
  var saver = null;

  var st = document.createElement('style');
  st.textContent =
    '.player{position:sticky;z-index:4;padding:10px 12px;margin-bottom:12px}' +
    '.pstat{margin:0 0 4px;font-size:.9rem;color:var(--muted)}' +
    '.pbar{width:100%;accent-color:var(--green);height:28px;margin:0}' +
    '.prow{display:flex;gap:8px}' +
    '.prow .tog{flex:1;margin-top:4px;padding:0 6px;min-height:44px}' +
    '.prow .tog:disabled{opacity:.5}' +
    '.ayah.now{background:rgba(201,162,75,.2);border-radius:12px;box-shadow:0 0 0 6px rgba(201,162,75,.2)}';
  document.head.appendChild(st);

  function noop() {}
  function pad(n) { return ('000' + n).slice(-3); }
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function put(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

  function fetchJSON(url) {
    return fetch(url).then(function (r) {
      if (!r.ok) throw new Error('not found');
      return r.json();
    });
  }
  /* saves the list of recitation links so it can be reused */
  function cachedJSON(url) {
    var op = window.caches ? caches.open('zulphar-audio-v1') : Promise.resolve(null);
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

  function stop() {
    audio.pause();
    audio.onplay = audio.onpause = audio.onended = audio.ontimeupdate = audio.onloadedmetadata = audio.onerror = null;
    if (saver) { saver(); saver = null; }
  }

  function mount(n, ay) {
    stop();
    var box = document.createElement('div');
    box.className = 'player card';
    box.innerHTML = '<p class="pstat" id="pstat">Loading recitation...</p>' +
      '<input id="pbar" class="pbar" type="range" min="0" max="1000" value="0" aria-label="Progress" disabled>' +
      '<div class="prow"><button class="tog" id="pplay" disabled>Play</button>' +
      '<button class="tog" id="prep" disabled>Replay</button>' +
      '<button class="tog" id="prate">1x</button></div>';
    ay.parentNode.insertBefore(box, ay);
    var head = document.querySelector('.top');
    box.style.top = (head ? head.offsetHeight : 60) + 'px';

    var ui = {
      stat: document.getElementById('pstat'), bar: document.getElementById('pbar'),
      play: document.getElementById('pplay'), rep: document.getElementById('prep'),
      rate: document.getElementById('prate')
    };
    var els = ay.querySelectorAll('.ayah');
    var rate = parseFloat(get('rate')) || 1;
    var mode = 'reciter', urls = [], times = [], idx = 0, lastMark = -2, lastSave = -1;

    function say(t) { ui.stat.textContent = t; }
    function enable() { ui.bar.disabled = ui.play.disabled = ui.rep.disabled = false; }
    function setRate() {
      audio.defaultPlaybackRate = rate;
      audio.playbackRate = rate;
      ui.rate.textContent = rate + 'x';
    }
    function mark(i) {
      for (var k = 0; k < els.length; k++) els[k].classList.toggle('now', k === i);
      if (i >= 0 && i !== lastMark && els[i]) els[i].scrollIntoView({ block: 'center', behavior: 'smooth' });
      lastMark = i;
    }
    function save() {
      if (mode === 'mine') put('pos' + n, audio.currentTime || 0); else put('pos' + n, idx);
    }
    function maybeSave() {
      var s = Math.floor((audio.currentTime || 0) / 5);
      if (s !== lastSave) { lastSave = s; save(); }
    }
    saver = save;
    setRate();

    ui.rate.onclick = function () {
      var i = RATES.indexOf(rate);
      rate = RATES[(i + 1) % RATES.length];
      put('rate', rate);
      setRate();
    };
    ui.play.onclick = function () { if (audio.paused) audio.play().catch(noop); else audio.pause(); };
    audio.onplay = function () { ui.play.textContent = 'Pause'; };
    audio.onpause = function () { ui.play.textContent = 'Play'; save(); };

    /* ---- the other reciter, ayah by ayah ---- */
    function loadAyah(i) {
      idx = i;
      audio.src = urls[i];
      setRate();
      mark(i);
    }
    function startReciter() {
      mode = 'reciter';
      return cachedJSON(API + 'surah/' + n + '/ar.alafasy').then(function (j) {
        urls = j.data.ayahs.map(function (a) { return a.audio; });
        idx = parseInt(get('pos' + n), 10) || 0;
        if (idx >= urls.length) idx = 0;
        loadAyah(idx);
        say('Recitation: ' + RECITER + '. The owner\'s own recitation is coming soon.');
        enable();
        audio.onended = function () {
          if (idx < urls.length - 1) {
            loadAyah(idx + 1);
            audio.play().catch(noop);
          } else {
            idx = 0;
            loadAyah(0);
            mark(-1);
          }
        };
        audio.ontimeupdate = function () {
          var f = audio.duration ? audio.currentTime / audio.duration : 0;
          ui.bar.value = (idx + f) / urls.length * 1000;
          maybeSave();
        };
        ui.bar.onchange = function () {
          var i = Math.min(urls.length - 1, Math.floor(ui.bar.value / 1000 * urls.length));
          var was = !audio.paused;
          loadAyah(i);
          if (was) audio.play().catch(noop);
        };
        ui.rep.onclick = function () { loadAyah(0); audio.play().catch(noop); };
        for (var k = 0; k < els.length; k++) {
          (function (k) {
            els[k].onclick = function () { loadAyah(k); audio.play().catch(noop); };
          })(k);
        }
      });
    }

    /* ---- the owner's own recording, one file for the whole surah ---- */
    function startMine() {
      mode = 'mine';
      return fetchJSON('timings/' + pad(n) + '.json').catch(function () { return []; }).then(function (t) {
        times = Array.isArray(t) ? t : [];
        audio.src = 'audio/' + pad(n) + '.mp3';
        setRate();
        audio.onloadedmetadata = function () {
          var p = parseFloat(get('pos' + n));
          if (p > 2 && p < audio.duration - 2) audio.currentTime = p;
          say(OWNER);
          enable();
        };
        audio.onerror = function () {
          audio.onerror = null;
          startReciter().catch(function () { say('Recitation coming soon.'); });
        };
        audio.ontimeupdate = function () {
          if (!audio.duration) return;
          ui.bar.value = audio.currentTime / audio.duration * 1000;
          var h = -1;
          for (var k = 0; k < times.length; k++) {
            if (times[k].start <= audio.currentTime) h = times[k].ayah - 1;
          }
          mark(h);
          maybeSave();
        };
        audio.onended = function () { put('pos' + n, '0'); mark(-1); };
        ui.bar.onchange = function () {
          if (audio.duration) audio.currentTime = ui.bar.value / 1000 * audio.duration;
        };
        ui.rep.onclick = function () { audio.currentTime = 0; audio.play().catch(noop); };
        for (var k = 0; k < els.length; k++) {
          (function (k) {
            els[k].onclick = function () {
              for (var j = 0; j < times.length; j++) {
                if (times[j].ayah === k + 1) { audio.currentTime = times[j].start; audio.play().catch(noop); }
              }
            };
          })(k);
        }
      });
    }

    /* decide which one to use */
    fetchJSON('surahs.json').catch(function () { return {}; }).then(function (cfg) {
      var mine = (cfg.mine || []).indexOf(n) > -1;
      return mine ? startMine() : startReciter();
    }).catch(function () {
      say('Could not load the recitation. Please check your internet. Recitation coming soon for this surah.');
    });
  }

  /* watch for a surah page appearing */
  function check() {
    var ay = document.getElementById('ayahs');
    if (!ay || ay.getAttribute('data-mounted')) return;
    var m = (location.hash || '').match(/^#\/quran\/(\d+)$/);
    if (!m) return;
    ay.setAttribute('data-mounted', '1');
    mount(parseInt(m[1], 10), ay);
  }
  new MutationObserver(check).observe(document.getElementById('app'), { childList: true, subtree: true });
  window.addEventListener('hashchange', stop);
  check();
})();
