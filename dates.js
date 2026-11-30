/* Zulphar - Share Dates, Share Barakah */
(function () {
  var st = document.createElement('style');
  st.textContent =
    '.dbt{min-height:48px;padding:0 16px;border:2px solid var(--green);border-radius:12px;background:var(--card);color:var(--ink);font:inherit;font-weight:700;cursor:pointer}' +
    '.dbt.on{background:var(--green);color:#fff}' +
    '.drow{display:flex;gap:8px;align-items:center}' +
    '.drow .dbt{width:56px;font-size:1.4rem}' +
    '.dinput{flex:1;min-width:0;height:56px;text-align:center;font:inherit;font-size:1.5rem;font-weight:700;border:2px solid var(--edge);border-radius:12px;background:var(--card);color:var(--ink)}' +
    '.dq{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}' +
    '.dq .dbt{flex:1;min-width:64px}' +
    '.dtotal{font-size:1.6rem;font-weight:700;margin:12px 0 4px}' +
    '.dbar{height:12px;background:var(--edge);border-radius:8px;overflow:hidden;margin:6px 0 12px}' +
    '.dbar i{display:block;height:100%;background:var(--green)}' +
    '.dimg{max-width:100%;border-radius:12px;margin-top:8px}' +
    '.dsafe{border-color:var(--gold)}' +
    'details.card summary{cursor:pointer;font-weight:700}';
  document.head.appendChild(st);

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function getJSON(url, def) {
    return fetch(url).then(function (r) {
      if (!r.ok) throw new Error('missing');
      return r.json();
    }).catch(function () { return def; });
  }
  function fmt(n) { try { return new Intl.NumberFormat('en-NG').format(n); } catch (e) { return String(n); } }
  function isSet(v) { return !!v && String(v).indexOf('PASTE') < 0; }
  function cardV(type, ref, text, grading) {
    return '<div class="card"><b>' + esc(type) + '</b> <span class="muted">' + esc(ref) + '</span>' +
      (text ? '<p class="stext">' + esc(text) + '</p>' : '') +
      (grading ? '<p class="muted">Grading: ' + esc(grading) + '</p>' : '') + '</div>';
  }
  function cheer(n) {
    if (n < 10) return 'Every date counts. Even one date shared for Allah\'s sake is sadaqah.';
    if (n < 100) return 'Mashaa Allah! ' + fmt(n) + ' dates is a beautiful gift.';
    if (n < 500) return 'Mashaa Allah, ' + fmt(n) + ' dates could bring smiles to many people. May Allah reward you.';
    return 'Subhan Allah, what a generous gift! May Allah accept it from you and reward you.';
  }

  var FAQ = [
    { q: 'Is this zakat?', a: 'No. This is voluntary sadaqah, not zakat.' },
    { q: 'Will I get a return?', a: 'No. It is a gift, given for the sake of Allah.' },
    { q: 'Where does the money go?', a: 'It goes toward buying halal dates and delivering them to people who need them. Updates with photos and receipts are posted in the Updates section.' },
    { q: 'How will I know you received my transfer?', a: 'After you send the transfer, tap "I have sent it" to message us on WhatsApp. We will confirm and thank you.' }
  ];

  function show(box, P, updates) {
    var price = +P.pricePerDate || 50, cur = P.currency || '\u20A6';
    var bank = P.bank || {};
    var bankOk = isSet(bank.accountNumber) && isSet(bank.bankName) && isSet(bank.accountName);
    var wa = String(P.whatsapp || '').replace(/\D/g, '');
    var funded = +P.datesFunded || 0, delivered = +P.datesDelivered || 0, goal = +P.goalDates || 1000;
    var fpct = Math.min(100, Math.round(funded / goal * 100));
    var dpct = funded ? Math.min(100, Math.round(delivered / funded * 100)) : 0;
    var faq = (P.faq && P.faq.length) ? P.faq : FAQ;
    var quick = [10, 20, 50, 100, 200, 500];

    var html =
      '<section class="hero"><p class="logo" style="font-size:1.8rem">Share Dates, Share Barakah</p>' +
      '<p class="tag">For the sake of Allah</p>' +
      '<p class="hello" style="font-size:1.1rem">Place a date in the hands of someone in need.</p></section>' +
      '<div class="card"><h2>Our story</h2>' +
      '<p>Sharing food for the sake of Allah is a beautiful act of sadaqah. For just ' + cur + fmt(price) + ' you can share one halal date with someone who needs it. Give 10 dates, 100 dates or 1,000. Every date counts, in sha Allah.</p></div>' +
      '<div class="card"><h2>How many dates would you like to share?</h2>' +
      '<p class="muted">Each date is ' + cur + fmt(price) + '.</p>' +
      '<div class="drow"><button class="dbt" id="dminus" aria-label="Fewer dates">-</button>' +
      '<input id="dn" class="dinput" type="number" min="1" max="100000" inputmode="numeric" value="10" aria-label="Number of dates">' +
      '<button class="dbt" id="dplus" aria-label="More dates">+</button></div>' +
      '<div class="dq">' + quick.map(function (q) { return '<button class="dbt" data-q="' + q + '">' + q + '</button>'; }).join('') + '</div>' +
      '<p class="dtotal" id="dtotal"></p><p id="dmsg"></p></div>';

    if (bankOk) {
      html += '<div class="card"><h2>How to send</h2>' +
        '<p>Send <b id="dsend"></b> by bank transfer to:</p>' +
        '<p><b>Bank:</b> ' + esc(bank.bankName) + '<br><b>Account name:</b> ' + esc(bank.accountName) +
        '<br><b>Account number:</b> <span id="dacct">' + esc(bank.accountNumber) + '</span></p>' +
        '<button class="dbt" id="dcopy">Copy account number</button>' +
        '<p class="muted">After sending, tap the button below so we can confirm and thank you.</p>' +
        (wa ? '<a class="btn main" id="dwa" href="#" target="_blank" rel="noopener">I have sent it</a>' : '') +
        '<p class="mbig" id="dthanks"></p></div>';
    } else {
      html += '<div class="card"><h2>How to send</h2><p><b>Bank details are coming soon.</b></p></div>';
    }

    html += '<div class="card"><h2>Our progress</h2>' +
      '<p><b>' + fmt(funded) + '</b> dates funded' + (goal ? ' of ' + fmt(goal) : '') + '</p>' +
      '<div class="dbar"><i style="width:' + fpct + '%"></i></div>' +
      '<p><b>' + fmt(delivered) + '</b> dates delivered</p>' +
      '<div class="dbar"><i style="width:' + dpct + '%"></i></div></div>' +
      '<div class="card"><h2>Need dates?</h2><p>If you or someone you know needs dates, you can request them.</p>' +
      (isSet(P.requestForm) ? '<a class="btn main" href="' + esc(P.requestForm) + '" target="_blank" rel="noopener">Request dates</a>'
                            : '<p><b>The request form is coming soon.</b></p>') + '</div>' +
      '<h2>Why share dates?</h2>' +
      '<div class="card"><p>Dates are a blessed fruit, and the date palm is mentioned in the Qur\'an.</p></div>' +
      cardV('Qur\'an', '19:25', '', '') + cardV('Qur\'an', '55:11', '', '') +
      '<div class="card"><p>Even a small gift counts with Allah. A good word is also charity.</p></div>' +
      cardV('Hadith', 'Sahih al-Bukhari 1417 and Sahih Muslim 1016',
        'Meaning in brief: the Prophet (peace be upon him) said to protect yourselves from the Fire, even by giving half a date in charity. In the narration in Sahih al-Bukhari 6540 he added that whoever cannot find even that should give a good word.',
        'Sahih (agreed upon: Bukhari and Muslim)') +
      '<div class="card"><p>Allah multiplies what is given for His sake, and feeding people is a beloved act.</p></div>' +
      cardV('Qur\'an', '2:261', '', '') + cardV('Qur\'an', '76:8-9', '', '');

    if (updates.length) {
      html += '<h2>Updates</h2>' + updates.slice().reverse().map(function (u) {
        return '<div class="card"><div class="muted">' + esc(u.date || '') + '</div><h2>' + esc(u.title || '') + '</h2>' +
          (u.text ? '<p class="stext">' + esc(u.text) + '</p>' : '') +
          (u.photo ? '<img class="dimg" src="' + esc(u.photo) + '" alt="' + esc(u.title || 'Update photo') + '">' : '') + '</div>';
      }).join('');
    } else {
      html += '<h2>Updates</h2><div class="card"><p class="muted">Updates with photos will be posted here, in sha Allah.</p></div>';
    }

    html += '<h2>Questions</h2>' + faq.map(function (f) {
      return '<details class="card"><summary>' + esc(f.q) + '</summary><p>' + esc(f.a) + '</p></details>';
    }).join('') +
      '<div class="card dsafe"><p><b>Voluntary sadaqah, not zakat. People with diabetes should check with their doctor about how many dates to eat.</b></p></div>';

    box.innerHTML = html;

    var input = document.getElementById('dn');
    function count() {
      var n = parseInt(input.value, 10);
      if (!n || n < 1) n = 1;
      if (n > 100000) n = 100000;
      return n;
    }
    function update() {
      var n = count(), total = n * price;
      document.getElementById('dtotal').textContent = cur + fmt(total);
      document.getElementById('dmsg').textContent = cheer(n);
      var send = document.getElementById('dsend');
      if (send) send.textContent = cur + fmt(total);
      var a = document.getElementById('dwa');
      if (a) {
        a.href = 'https://wa.me/' + wa + '?text=' + encodeURIComponent(
          'Assalamu alaikum. I have sent ' + cur + fmt(total) + ' for ' + fmt(n) + ' dates (' + cur + fmt(price) + ' each). Name (optional): ');
      }
    }
    input.oninput = update;
    input.onchange = function () { input.value = count(); update(); };
    document.getElementById('dminus').onclick = function () { input.value = Math.max(1, count() - 1); update(); };
    document.getElementById('dplus').onclick = function () { input.value = Math.min(100000, count() + 1); update(); };
    var qs = box.querySelectorAll('[data-q]');
    for (var i = 0; i < qs.length; i++) {
      qs[i].onclick = function () { input.value = this.getAttribute('data-q'); update(); };
    }
    var copy = document.getElementById('dcopy');
    if (copy) copy.onclick = function () {
      var num = bank.accountNumber;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(num).then(function () { copy.textContent = 'Copied'; }, function () { window.prompt('Copy the account number', num); });
      } else window.prompt('Copy the account number', num);
    };
    var wab = document.getElementById('dwa');
    if (wab) wab.onclick = function () {
      document.getElementById('dthanks').textContent = 'Jazakallahu khayran! May Allah accept your sadaqah and bless you.';
    };
    update();
  }

  function route() {
    if ((location.hash || '') !== '#/dates') return;
    var box = document.getElementById('sroot');
    if (!box) return;
    $('title').textContent = 'Share Dates';
    Promise.all([getJSON('project.json', {}), getJSON('updates.json', [])]).then(function (r) {
      show(box, r[0] || {}, Array.isArray(r[1]) ? r[1] : []);
    });
  }

  pages.dates = { title: 'Share Dates', html: function () { return '<div id="sroot"></div>'; } };
  window.addEventListener('hashchange', route);
  if ((location.hash || '') === '#/dates') render();
  route();
})();
