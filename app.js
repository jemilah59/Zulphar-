/* Zulphar - Stage 1: the app shell. Pages are added in later stages. */
var $ = function (id) { return document.getElementById(id); };
var root = document.documentElement;

function save(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
function load(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }

/* ---- dark mode ---- */
function setTheme(t) { root.setAttribute('data-theme', t); save('theme', t); }
var savedTheme = load('theme') ||
  (window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
root.setAttribute('data-theme', savedTheme);
$('theme').onclick = function () {
  setTheme(root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
};

/* ---- font size ---- */
var size = parseInt(load('size') || '100', 10);
function setSize(n) {
  size = Math.max(85, Math.min(150, n));
  root.style.fontSize = size + '%';
  save('size', size);
}
setSize(size);
$('smaller').onclick = function () { setSize(size - 10); };
$('bigger').onclick = function () { setSize(size + 10); };

/* ---- pages ---- */
function soon(name) {
  return '<div class="card"><h2>' + name + '</h2><p>This page is coming in the next stage, in sha Allah.</p></div>';
}
var pages = {
  '': { title: 'Zulphar', html: function () {
    return '<section class="hero"><p class="logo">Zulphar</p><p class="tag">Learn. Listen. Grow.</p>' +
      '<p class="hello">Assalamu Alaikum,<span>welcome to Zulphar</span></p></section>' +
      '<div class="grid">' +
      '<a class="btn main" href="#/quran"><span class="emoji">&#128214;</span>Qur\'an</a>' +
      '<a class="btn" href="#/learn"><span class="emoji">&#127891;</span>Learn Islam</a>' +
      '<a class="btn" href="#/advice"><span class="emoji">&#128172;</span>Advice</a>' +
      '<a class="btn" href="#/reminders"><span class="emoji">&#128276;</span>Daily Reminders</a>' +
      '<a class="btn" href="#/qa"><span class="emoji">&#10067;</span>Questions and Answers</a>' +
      '<a class="btn" href="#/dates"><span class="emoji">&#127796;</span>Share Dates</a>' +
      '</div>'; } },
  quran: { title: "Qur'an", html: function () { return soon("Qur'an"); } },
  learn: { title: 'Learn Islam', html: function () { return soon('Learn Islam'); } },
  advice: { title: 'Advice', html: function () { return soon('Advice and Reflections'); } },
  reminders: { title: 'Daily Reminders', html: function () { return soon('Daily Reminders'); } },
  qa: { title: 'Questions and Answers', html: function () { return soon('Questions and Answers'); } },
  dates: { title: 'Share Dates', html: function () { return soon('Share Dates, Share Barakah'); } },
  more: { title: 'More', html: function () {
    return '<div class="card list">' +
      '<a href="#/advice">Advice and Reflections</a>' +
      '<a href="#/qa">Questions and Answers</a>' +
      '<a href="#/dates">Share Dates</a>' +
      '<a href="#/about">About</a>' +
      '<a href="#/install">How to install</a></div>'; } },
  about: { title: 'About', html: function () {
    return '<div class="card"><h2>About Zulphar</h2>' +
      '<p>Write about yourself here: who you are and why you made Zulphar.</p>' +
      '<p class="muted">(Placeholder text. Edit it inside app.js, in the "about" page.)</p></div>'; } },
  install: { title: 'How to install', html: function () {
    return '<div class="card"><h2>iPhone</h2><p>Open Zulphar in Safari. Tap the Share button, then tap "Add to Home Screen".</p></div>' +
      '<div class="card"><h2>Android</h2><p>Open Zulphar in Chrome. Tap the three dots menu, then tap "Install app" or "Add to Home screen".</p></div>'; } }
};

function render() {
  var r = (location.hash || '#/').replace(/^#\/?/, '');
  var p = pages[r] || pages[''];
  if (!pages[r]) r = '';
  $('app').innerHTML = p.html();
  $('title').textContent = p.title;
  $('back').hidden = (r === '');
  var links = document.querySelectorAll('.bottom a');
  for (var i = 0; i < links.length; i++) {
    links[i].classList.toggle('on', links[i].getAttribute('data-r') === r);
  }
  window.scrollTo(0, 0);
}
$('back').onclick = function () {
  if (history.length > 1) history.back(); else location.hash = '#/';
};
window.addEventListener('hashchange', render);
render();

/* ---- offline support ---- */
if ('serviceWorker' in navigator) {
  window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js'); });
}
