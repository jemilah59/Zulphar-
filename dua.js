/* Zulphar - Request a Dua page and Dua Wall (approve first) */
(function () {
  var st = document.createElement('style');
  st.textContent =
    '.dbtn{min-height:44px;padding:0 16px;border:2px solid var(--green);border-radius:12px;background:var(--card);color:var(--ink);font:inherit;font-weight:700;cursor:pointer;margin-top:8px}' +
    '.dbtn.on{background:var(--green);color:#fff}' +
    '.dnote{font-size:.9rem;color:var(--muted)}' +
    '.dtext{white-space:pre-wrap;overflow-wrap:anywhere}';
  document.head.appendChild(st);

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function put(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

  function loadCfg() {
    return fetch('duas.json').then(function (r) {
      if (!r.ok) throw new Error('missing');
      return r.json();
    }).catch(function () { return {}; });
  }

  /* reads the text of a published Google Sheet (CSV) */
  function parseCSV(t) {
    var rows = [], row = [], cur = '', q = false, c;
    for (var i = 0; i < t.length; i++) {
      c = t.charAt(i);
      if (q) {
        if (c === '"') {
          if (t.charAt(i + 1) === '"') { cur += '"'; i++; } else q = false;
        } else cur += c;
      } else if (c === '"') q = true;
      else if (c === ',') { row.push(cur); cur = ''; }
      else if (c === '\n') { row.push(cur); rows.push(row); row = []; cur = ''; }
      else if (c !== '\r') cur += c;
    }
    if (cur !== '' || row.length) { row.push(cur); rows.push(row); }
    return rows;
  }

  /* only requests marked Yes in the Approved column are shown */
  function loadWall(url) {
    var sep = url.indexOf('?') > -1 ? '&' : '?';
    return fetch(url + sep + 'cb=' + Math.floor(Date.now() / 60000)).then(function (r) {
      if (!r.ok) throw new Error('bad');
      return r.text();
    }).then(function (txt) {
      var rows = parseCSV(txt);
      var ai = -1;
      (rows[0] || []).forEach(function (h, i) { if (h.trim().toLowerCase() === 'approved') ai = i; });
      var out = [];
      if (ai < 0) return out;
      for (var i = 1; i < rows.length; i++) {
        var text = (rows[i][1] || '').trim().slice(0, 600);
        var ok = (rows[i][ai] || '').trim().toLowerCase() === 'yes';
        if (ok && text) out.push({ text: text, date: (rows[i][0] || '').split(' ')[0], stamp: rows[i][0] || '' });
      }
      return out.reverse();
    });
  }

  function wall(items) {
    if (!items.length) return '<div class="card"><p class="muted">No requests have been shared yet.</p></div>';
    return items.map(function (it) {
      var key = 'ameen:' + it.stamp + ':' + it.text.length;
      var done = get(key) === '1';
      return '<div class="card"><p class="dtext">' + esc(it.text) + '</p>' +
        (it.date ? '<div class="muted">' + esc(it.date) + '</div>' : '') +
        '<button class="dbtn' + (done ? ' on' : '') + '" data-k="' + esc(key) + '">' +
        (done ? 'Ameen &#10003;' : 'Ameen') + '</button></div>';
    }).join('');
  }

  function fill() {
    var box = document.getElementById('duaroot');
    if (!box) return;
    loadCfg().then(function (cfg) {
      var live = cfg.form && cfg.form.indexOf('http') === 0;
      var hasSheet = cfg.sheet && cfg.sheet.indexOf('http') === 0;
      box.innerHTML = '<div class="card"><h2>Request a Dua</h2>' +
        '<p>Share a request and others can make dua for you, in sha Allah. You stay anonymous.</p>' +
        '<p class="dnote">Your request may be shown publicly on the Dua Wall after it is reviewed. ' +
        'Please do not write names, phone numbers, addresses or medical details. ' +
        'Dua is between you and Allah, and no promises are made. ' +
        'This is not a replacement for medical, legal or emergency help.</p>' +
        (live ? '<a class="btn main" href="' + esc(cfg.form) + '" target="_blank" rel="noopener">Request a dua</a>'
              : '<p><b>The request form is coming soon.</b></p>') +
        '</div><h2>Dua Wall</h2>' +
        '<p class="dnote">Read the requests and make dua for them. Tap Ameen when you have prayed. This is saved on your phone only.</p>' +
        '<div id="wallbox"><p class="muted">Loading...</p></div>';
      var wb = document.getElementById('wallbox');
      if (!hasSheet) { wb.innerHTML = '<div class="card"><p class="muted">The Dua Wall is coming soon.</p></div>'; return; }
      loadWall(cfg.sheet).then(function (items) {
        wb.innerHTML = wall(items);
        var btns = wb.querySelectorAll('.dbtn');
        for (var b = 0; b < btns.length; b++) {
          btns[b].onclick = function () {
            var on = get(this.getAttribute('data-k')) !== '1';
            put(this.getAttribute('data-k'), on ? '1' : '0');
            this.classList.toggle('on', on);
            this.innerHTML = on ? 'Ameen &#10003;' : 'Ameen';
          };
        }
      }).catch(function () {
        wb.innerHTML = '<div class="card"><p>Could not load the Dua Wall. Please check your internet and try again.</p></div>';
      });
    });
  }

  /* tell the app about the new page and add buttons to the home screen and More page */
  pages.dua = { title: 'Request a Dua', html: function () { return '<div id="duaroot"><p class="muted">Loading...</p></div>'; } };
  var home = pages[''].html;
  pages[''].html = function () {
    return home().replace(/<\/div>$/, '<a class="btn" href="#/dua"><span class="emoji">&#129330;</span>Request a Dua</a></div>');
  };
  var more = pages.more.html;
  pages.more.html = function () {
    return more().replace(/<\/div>$/, '<a href="#/dua">Request a Dua</a></div>');
  };

  window.addEventListener('hashchange', fill);
  var r = (location.hash || '').replace(/^#\/?/, '');
  if (r === '' || r === 'more' || r === 'dua') render();
  fill();
})();
