/* Zulphar - Learn Islam, Advice and Daily Reminders */
(function () {
  var st = document.createElement('style');
  st.textContent =
    '.stext{white-space:pre-wrap;overflow-wrap:anywhere}' +
    '.slabel{display:inline-block;font-size:.85rem;font-weight:700;color:var(--green);border:2px solid var(--gold);border-radius:10px;padding:2px 8px;margin:4px 0}' +
    '.sbtn{min-height:48px;padding:0 16px;border:2px solid var(--green);border-radius:12px;background:var(--card);color:var(--ink);font:inherit;font-weight:700;cursor:pointer}' +
    '.sbtn.on{background:var(--green);color:#fff}' +
    '.srowb{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}' +
    '.srowb .sbtn{flex:1;min-width:100px}' +
    '.sbig{font-size:1.35rem;line-height:1.7}' +
    '.ssel{height:48px;width:100%;border:2px solid var(--edge);border-radius:12px;background:var(--card);color:var(--ink);font:inherit;padding:0 10px;margin-bottom:14px}';
  document.head.appendChild(st);

  function noop() {}
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function load(k, def) { try { var v = JSON.parse(localStorage.getItem(k)); return v === null ? def : v; } catch (e) { return def; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function getJSON(url, def) {
    return fetch(url).then(function (r) {
      if (!r.ok) throw new Error('missing');
      return r.json();
    }).catch(function () { return def; });
  }
  function paras(t) {
    return String(t || '').split(/\n\s*\n/).map(function (p) { return '<p class="stext">' + esc(p) + '</p>'; }).join('');
  }
  function mark(name) {
    var hl = document.querySelector('.bottom a[data-r="' + name + '"]');
    if (hl) hl.classList.add('on');
  }

  /* ---------- Learn Islam ---------- */
  function showTopics(box) {
    $('title').textContent = 'Learn Islam';
    mark('learn');
    getJSON('lessons.json', { topics: [], lessons: [] }).then(function (d) {
      var topics = d.topics || [], lessons = d.lessons || [];
      box.innerHTML = '<p class="muted">Choose a topic.</p><div class="grid">' + topics.map(function (t, i) {
        var c = lessons.filter(function (l) { return l.topic === t; }).length;
        return '<a class="btn" href="#/learn/t' + i + '">' + esc(t) +
          '<span class="muted" style="font-weight:400;font-size:.85rem">' + c + (c === 1 ? ' lesson' : ' lessons') + '</span></a>';
      }).join('') + '</div>';
    });
  }
  function showTopic(box, ti) {
    mark('learn');
    getJSON('lessons.json', { topics: [], lessons: [] }).then(function (d) {
      var topic = (d.topics || [])[ti];
      if (!topic) { location.hash = '#/learn'; return; }
      $('title').textContent = topic;
      var rows = '';
      (d.lessons || []).forEach(function (l, i) {
        if (l.topic === topic) rows += '<a href="#/learn/l' + i + '">' + esc(l.title) + '</a>';
      });
      box.innerHTML = rows ? '<div class="card list">' + rows + '</div>'
        : '<div class="card"><p class="muted">Lessons for this topic are coming soon, in sha Allah.</p></div>';
    });
  }
  function showLesson(box, li) {
    mark('learn');
    getJSON('lessons.json', { topics: [], lessons: [] }).then(function (d) {
      var l = (d.lessons || [])[li];
      if (!l) { location.hash = '#/learn'; return; }
      $('title').textContent = l.title;
      var ev = (l.evidence || []).map(function (e) {
        return '<div class="card"><b>' + esc(e.type || '') + '</b> <span class="muted">' + esc(e.ref || '') + '</span>' +
          (e.arabic ? '<p class="aya" lang="ar" dir="rtl">' + esc(e.arabic) + '</p>' : '') +
          '<p class="stext">' + esc(e.text || '') + '</p>' +
          (e.grading ? '<p class="muted">Grading: ' + esc(e.grading) + '</p>' : '') + '</div>';
      }).join('');
      var src = (l.sources || []).map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('');
      box.innerHTML = '<div class="card"><div class="muted">' + esc(l.topic || '') + '</div><h2>' + esc(l.title) + '</h2>' +
        paras(l.text) + '</div>' +
        (ev ? '<h2>Evidence</h2>' + ev : '') +
        (src ? '<div class="card"><h2>References and sources</h2><ul>' + src + '</ul></div>' : '') +
        '<p class="qnote">General learning notes, not a fatwa. For personal or complex questions, please ask a qualified local scholar.</p>';
      window.scrollTo(0, 0);
    });
  }

  /* ---------- Advice and Reflections ---------- */
  function showAdvice(box) {
    $('title').textContent = 'Advice';
    mark('more');
    getJSON('advice.json', { categories: [], posts: [] }).then(function (d) {
      var cats = d.categories || [], posts = (d.posts || []).slice().reverse();
      box.innerHTML = '<div class="card"><h2>Advice and Reflections</h2>' +
        '<p>Personal reflections from the site owner.</p></div>' +
        (cats.length ? '<select id="acat" class="ssel" aria-label="Choose a category"><option value="">All categories</option>' +
          cats.map(function (c) { return '<option>' + esc(c) + '</option>'; }).join('') + '</select>' : '') +
        '<div id="alist"></div>';
      function draw() {
        var sel = document.getElementById('acat'), c = sel ? sel.value : '';
        var rows = posts.filter(function (p) { return !c || p.category === c; }).map(function (p) {
          return '<div class="card"><h2>' + esc(p.title) + '</h2>' +
            '<div class="muted">' + esc(p.date || '') + (p.category ? ' - ' + esc(p.category) : '') + '</div>' +
            '<span class="slabel">Personal reflection - not an Islamic ruling (fatwa).</span>' +
            paras(p.text) + '</div>';
        });
        document.getElementById('alist').innerHTML = rows.length ? rows.join('')
          : '<div class="card"><p class="muted">No reflections yet. Please check back soon.</p></div>';
      }
      var s = document.getElementById('acat');
      if (s) s.onchange = draw;
      draw();
    });
  }

  /* ---------- Daily Reminders and Favourites ---------- */
  function favs() { return load('favs', []); }
  function isFav(it) { return favs().some(function (f) { return f.text === it.text; }); }
  function toggleFav(it) {
    var f = favs(), i = -1;
    f.forEach(function (x, k) { if (x.text === it.text) i = k; });
    if (i > -1) f.splice(i, 1); else f.push({ type: it.type || '', text: it.text, source: it.source || '' });
    save('favs', f);
  }
  function shareItem(it, say) {
    var msg = it.text + (it.source ? '\n(' + it.source + ')' : '') + '\n\nZulphar - Learn. Listen. Grow.\n' + location.origin + location.pathname;
    if (navigator.share) { navigator.share({ text: msg }).catch(noop); }
    else if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(msg).then(function () { say('Copied. You can paste it anywhere.'); }, function () { window.prompt('Copy this text', msg); });
    } else window.prompt('Copy this text', msg);
  }
  function showReminders(box) {
    $('title').textContent = 'Daily Reminders';
    mark('reminders');
    getJSON('reminders.json', { items: [] }).then(function (d) {
      var items = d.items || [];
      if (!items.length) { box.innerHTML = '<div class="card"><p class="muted">Reminders are coming soon, in sha Allah.</p></div>'; return; }
      var now = new Date(), doy = Math.floor((now - new Date(now.getFullYear(), 0, 0)) / 86400000);
      var idx = doy % items.length;
      function draw() {
        var it = items[idx], fav = isFav(it);
        box.innerHTML = '<div class="card"><div class="muted">' + esc(it.type || 'Reminder') + ' - ' + (idx + 1) + ' of ' + items.length + '</div>' +
          '<p class="sbig stext">' + esc(it.text) + '</p>' +
          (it.source ? '<p class="muted">' + esc(it.source) + '</p>' : '') +
          '<div class="srowb"><button class="sbtn' + (fav ? ' on' : '') + '" id="rfav">' + (fav ? '&#9829; Saved' : '&#9825; Save') + '</button>' +
          '<button class="sbtn" id="rshare">Share</button>' +
          '<button class="sbtn" id="rnext">Next</button></div>' +
          '<p class="muted" id="rmsg"></p></div>' +
          '<div class="qnav"><a class="btn" href="#/favourites">My favourites (' + favs().length + ')</a></div>';
        document.getElementById('rnext').onclick = function () { idx = (idx + 1) % items.length; draw(); };
        document.getElementById('rfav').onclick = function () { toggleFav(it); draw(); };
        document.getElementById('rshare').onclick = function () {
          shareItem(it, function (t) { document.getElementById('rmsg').textContent = t; });
        };
      }
      draw();
    });
  }
  function showFavs(box) {
    $('title').textContent = 'Favourites';
    mark('reminders');
    function draw() {
      var f = favs();
      box.innerHTML = (f.length ? f.map(function (it, i) {
        return '<div class="card"><p class="sbig stext">' + esc(it.text) + '</p>' +
          (it.source ? '<p class="muted">' + esc(it.source) + '</p>' : '') +
          '<div class="srowb"><button class="sbtn" data-s="' + i + '">Share</button>' +
          '<button class="sbtn" data-r="' + i + '">Remove</button></div></div>';
      }).join('') : '<div class="card"><p class="muted">You have not saved any favourites yet. Tap Save on a reminder to keep it here.</p></div>') +
        '<div class="qnav"><a class="btn" href="#/reminders">Back to reminders</a></div>';
      var bs = box.querySelectorAll('[data-s]'), br = box.querySelectorAll('[data-r]'), k;
      for (k = 0; k < bs.length; k++) bs[k].onclick = function () {
        shareItem(favs()[+this.getAttribute('data-s')], function (t) { window.alert(t); });
      };
      for (k = 0; k < br.length; k++) br[k].onclick = function () {
        var list = favs();
        list.splice(+this.getAttribute('data-r'), 1);
        save('favs', list);
        draw();
      };
    }
    draw();
  }

  /* ---------- decide what to show ---------- */
  function route() {
    var box = document.getElementById('sroot');
    if (!box) return;
    var h = location.hash || '#/', m;
    if (h === '#/learn') showTopics(box);
    else if ((m = h.match(/^#\/learn\/t(\d+)$/))) showTopic(box, +m[1]);
    else if ((m = h.match(/^#\/learn\/l(\d+)$/))) showLesson(box, +m[1]);
    else if (h === '#/advice') showAdvice(box);
    else if (h === '#/reminders') showReminders(box);
    else if (h === '#/favourites') showFavs(box);
  }
  function holder() { return '<div id="sroot"></div>'; }
  var names = { learn: 'Learn Islam', advice: 'Advice', reminders: 'Daily Reminders', favourites: 'Favourites' };
  Object.keys(names).forEach(function (k) { pages[k] = { title: names[k], html: holder }; });
  var i;
  for (i = 0; i < 40; i++) pages['learn/t' + i] = { title: 'Learn Islam', html: holder };
  for (i = 0; i < 300; i++) pages['learn/l' + i] = { title: 'Lesson', html: holder };

  window.addEventListener('hashchange', route);
  var r = (location.hash || '').replace(/^#\/?/, '');
  if (/^(learn|advice|reminders|favourites)/.test(r)) render();
  route();
})();
