/* Zulphar - About page, and a helper that keeps your content files fresh. To change the About text, edit the lines inside ABOUT below. */
(function () {
  var ABOUT = {
    title: 'About Zulphar',
    paragraphs: [
      'Assalamu alaikum, and welcome to Zulphar.',
      'Zulphar is a free space for Islamic learning, built around three words: Learn. Listen. Grow.',
      'Here you can read the Qur\'an with its meaning and listen to recitation, learn the basics of Islam from the Qur\'an and the authentic hadith of Bukhari and Muslim, ask for dua, practise memorising, and take part in sharing dates for the sake of Allah.',
      'I made Zulphar because I want learning about Islam to feel simple, warm and easy to reach, for people who are just starting and for people who want to keep growing. I am still learning myself, and the Advice and Reflections section is where I share what I am learning along the way.',
      'Nothing here is a fatwa. For personal or complex questions, please ask a qualified local scholar.',
      'If you notice a mistake, please tell me so that I can correct it. May Allah accept this effort and make it beneficial.'
    ]
  };

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /* ---- About page ---- */
  pages.about = {
    title: 'About',
    html: function () {
      return '<div class="card"><h2>' + esc(ABOUT.title) + '</h2>' +
        ABOUT.paragraphs.map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('') + '</div>';
    }
  };
  if ((location.hash || '') === '#/about') render();

  /* ---- keep content files fresh, so edits show up straight away ---- */
  ['advice.json', 'lessons.json', 'reminders.json', 'project.json', 'updates.json', 'duas.json'].forEach(function (f) {
    fetch(f, { cache: 'reload' }).catch(function () {});
  });

  /* ---- if the Advice page looks empty, find out why ---- */
  var tried = false;
  function checkAdvice() {
    if ((location.hash || '') !== '#/advice') { tried = false; return; }
    var box = document.getElementById('sroot');
    if (!box || tried || box.textContent.indexOf('No reflections yet') < 0) return;
    tried = true;
    fetch('advice.json', { cache: 'reload' }).then(function (r) {
      if (!r.ok) throw new Error('file not found (' + r.status + ')');
      return r.json();
    }).then(function (d) {
      if (d && d.posts && d.posts.length) window.dispatchEvent(new Event('hashchange'));
      else box.insertAdjacentHTML('beforeend', '<div class="card"><p>The file advice.json was found, but there are no reflections inside it.</p></div>');
    }).catch(function (e) {
      box.insertAdjacentHTML('beforeend', '<div class="card"><p>Problem with advice.json: ' + esc(e.message) + '. Please paste the file again.</p></div>');
    });
  }
  new MutationObserver(checkAdvice).observe(document.getElementById('app'), { childList: true, subtree: true });
  checkAdvice();
})();
