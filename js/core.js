/* Core: namespace, constants, French text helpers, icons, UI primitives.
   Everything hangs off window.FV so the app runs from file:// with plain
   script tags — no bundler, no modules. */
(function () {
  'use strict';

  var FV = (window.FV = window.FV || {});

  FV.DAY = 86400000;
  FV.PERSONS = ['je', 'tu', 'il / elle', 'nous', 'vous', 'ils / elles'];
  FV.PERSON_KEYS = ['1s', '2s', '3s', '1p', '2p', '3p'];
  /* Display order for the conjugation table and for drill questions. */
  FV.TENSES = [
    'présent',
    'imparfait',
    'passé composé',
    'futur simple',
    'conditionnel présent',
    'subjonctif présent',
    'passé simple'
  ];
  /* The six the data stores; passé composé is assembled from aux + pp. */
  FV.STORED_TENSES = ['présent', 'imparfait', 'futur simple', 'conditionnel présent', 'subjonctif présent', 'passé simple'];
  FV.ARTICLES = ['le', 'la', "l'"];

  /* ---------------------------------------------------------------- utils */

  FV.esc = function (s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  };

  FV.clamp = function (n, lo, hi) {
    n = Number(n);
    if (!isFinite(n)) return lo;
    return Math.min(hi, Math.max(lo, n));
  };

  FV.shuffle = function (a) {
    var out = a.slice();
    for (var i = out.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = out[i];
      out[i] = out[j];
      out[j] = t;
    }
    return out;
  };

  FV.todayKey = function (ts) {
    var d = new Date(ts === undefined ? Date.now() : ts);
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var day = String(d.getDate()).padStart(2, '0');
    return d.getFullYear() + '-' + m + '-' + day;
  };

  FV.fmtDuration = function (ms) {
    var s = Math.max(0, Math.round((ms || 0) / 1000));
    var h = Math.floor(s / 3600);
    var m = Math.floor((s % 3600) / 60);
    if (h) return h + 'h ' + String(m).padStart(2, '0') + 'm';
    if (m) return m + 'm ' + String(s % 60).padStart(2, '0') + 's';
    return s + 's';
  };

  FV.debounce = function (fn, ms) {
    var t = null;
    return function () {
      var args = arguments;
      clearTimeout(t);
      t = setTimeout(function () {
        fn.apply(null, args);
      }, ms);
    };
  };

  /* ------------------------------------------------------- French helpers */

  var VOWEL_START = /^[aeiouyàâäéèêëîïôöùûüœæ]/i;

  /* h aspiré: elision is blocked even though the h is silent. */
  var H_ASPIRE = [
    'héros', 'héroïne', 'haricot', 'hasard', 'hauteur', 'houle', 'harpe',
    'hêtre', 'hôte', 'huguenot', 'hacher', 'haïr', 'hardi', 'harpon', 'hart',
    'hère', 'hernie', 'hibou', 'hisser', 'hochet', 'honte', 'houppe',
    'harceler', 'harnais', 'haras', 'hausse', 'haut', 'havre', 'hennir',
    'hérisser', 'heurter', 'hiver'
  ];

  FV.startsWithVowelSound = function (word) {
    if (!word) return false;
    var w = String(word);
    if (VOWEL_START.test(w)) return true;
    if (/^h/i.test(w)) return H_ASPIRE.indexOf(w.toLowerCase()) === -1;
    return false;
  };

  /* Split a leading reflexive pronoun off a conjugated form, so the subject
     pronoun can be added back with correct elision.
     "me lève" -> {refl:'me', rest:'lève'}   "m'appelle" -> {refl:'me', rest:'appelle'} */
  FV.splitReflexive = function (form) {
    var f = String(form || '').trim();
    var m = /^m['’](.+)$/i.exec(f);
    if (m) return { refl: 'me', rest: m[1] };
    m = /^t['’](.+)$/i.exec(f);
    if (m) return { refl: 'te', rest: m[1] };
    m = /^s['’](.+)$/i.exec(f);
    if (m) return { refl: 'se', rest: m[1] };
    m = /^(me|te|se|nous|vous)\s+(.+)$/i.exec(f);
    if (m) return { refl: m[1].toLowerCase(), rest: m[2] };
    return { refl: null, rest: f };
  };

  /* Join a reflexive pronoun to the word that follows. Only me/te/se elide;
     nous and vous never do, which is what produced "nou'appelons" once. */
  FV.joinRefl = function (refl, next) {
    var r = String(refl || '');
    if (r === 'nous' || r === 'vous') return r + ' ' + next;
    return FV.startsWithVowelSound(next) ? r.slice(0, -1) + "'" + next : r + ' ' + next;
  };

  /* Add the subject pronoun to a bare conjugated form.
     compose(0, 'achète') === "j'achète"
     compose(0, 'me lève') === 'je me lève'
     compose(0, "m'appelle") === "je m'appelle" */
  FV.compose = function (personIdx, form) {
    var subj = ['je', 'tu', 'il', 'nous', 'vous', 'ils'][personIdx] || 'il';
    var parts = FV.splitReflexive(form);
    var rest = parts.rest;
    var refl = parts.refl;
    if (refl) return subj + ' ' + FV.joinRefl(refl, rest);
    if (subj === 'je' && FV.startsWithVowelSound(rest)) return "j'" + rest;
    return subj + ' ' + rest;
  };

  /* Display headword: French nouns are learned with their article. */
  FV.headword = function (w) {
    if (!w) return '';
    var art = w.article || '';
    if (!art) return FV.esc(w.fr);
    var sep = art.slice(-1) === "'" ? '' : ' ';
    return '<span class="art">' + FV.esc(art) + '</span>' + FV.esc(w.fr);
  };

  FV.headwordPlain = function (w) {
    if (!w) return '';
    var art = w.article || '';
    if (!art) return w.fr;
    return art + (art.slice(-1) === "'" ? '' : ' ') + w.fr;
  };

  /* Every surface form this entry can appear as. */
  FV.formsOf = function (w) {
    if (!w) return [];
    var set = {};
    var out = [];
    function add(f) {
      if (!f) return;
      f = String(f);
      if (set[f]) return;
      set[f] = 1;
      out.push(f);
    }
    add(w.fr);
    add(w.plural);
    (w.forms || []).forEach(add);
    return out;
  };

  var LETTER = 'A-Za-zÀ-ÿŒœÆ';

  /* Wrap every occurrence of one of the entry's forms in <b class="hl">.
     Longest form wins, so "journaux" beats "jour". */
  FV.markForms = function (text, w) {
    var forms = FV.formsOf(w)
      .filter(function (f) {
        return f && f.length > 1;
      })
      .sort(function (a, b) {
        return b.length - a.length;
      });
    if (!forms.length) return FV.esc(text);
    var esc = forms.map(function (f) {
      return f.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    });
    var re = new RegExp('(?<![' + LETTER + "])(" + esc.join('|') + ')(?![' + LETTER + '])', 'gi');
    var out = '';
    var last = 0;
    var m;
    while ((m = re.exec(text))) {
      out += FV.esc(text.slice(last, m.index));
      out += '<b class="hl">' + FV.esc(m[0]) + '</b>';
      last = m.index + m[0].length;
    }
    out += FV.esc(text.slice(last));
    return out;
  };

  /* Does this sentence actually contain the word (in any form)? */
  FV.sentenceHasForm = function (text, w) {
    var forms = FV.formsOf(w).filter(function (f) {
      return f && f.length > 1;
    });
    if (!forms.length) return false;
    var esc = forms.map(function (f) {
      return f.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    });
    var re = new RegExp('(?<![' + LETTER + '])(' + esc.join('|') + ')(?![' + LETTER + '])', 'i');
    return re.test(text || '');
  };

  /* Wrap French text so screen readers and TTS use a French voice. */
  FV.fr = function (s) {
    return '<span lang="fr">' + s + '</span>';
  };

  /* --------------------------------------------------------------- icons */

  var I = function (d, extra) {
    return (
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
      'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"' +
      (extra || '') +
      '>' +
      d +
      '</svg>'
    );
  };

  FV.ICON = {
    back: I('<path d="M15 5l-7 7 7 7"/>'),
    prev: I('<path d="M11 6l-6 6 6 6M19 6l-6 6 6 6"/>'),
    star: I('<path d="M12 3.6l2.6 5.3 5.8.85-4.2 4.1 1 5.75L12 16.9l-5.2 2.7 1-5.75-4.2-4.1 5.8-.85z"/>'),
    starOn: I('<path d="M12 3.6l2.6 5.3 5.8.85-4.2 4.1 1 5.75L12 16.9l-5.2 2.7 1-5.75-4.2-4.1 5.8-.85z" fill="currentColor"/>'),
    spell: I('<path d="M4 18l4.5-11L13 18M5.6 14h4.8M16 15.5c1.2 1.6 3.4 1.6 3.4-.4 0-1.5-3.6-1.1-3.6-2.9 0-1.6 2.4-1.9 3.4-.5"/>'),
    known: I('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
    more: I('<circle cx="12" cy="5.5" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="12" cy="18.5" r="1.4"/>'),
    speaker: I('<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M15.5 9a4 4 0 010 6M18 6.5a7.5 7.5 0 010 11"/>'),
    search: I('<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>'),
    play: I('<path d="M8 5.5v13l11-6.5z" fill="currentColor"/>'),
    pause: I('<path d="M9 5.5v13M15 5.5v13"/>'),
    next: I('<path d="M6 5.5v13l9-6.5z" fill="currentColor"/><path d="M18 5.5v13"/>'),
    shuffle: I('<path d="M3 7h4l10 10h4M3 17h4l3-3M21 7h-4l-3 3"/>'),
    repeat: I('<path d="M4 12a8 8 0 0113.7-5.6M20 12a8 8 0 01-13.7 5.6"/><path d="M18 3.5v3.4h-3.4M6 20.5v-3.4h3.4"/>'),
    close: I('<path d="M6 6l12 12M18 6L6 18"/>'),
    trash: I('<path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 12.5h9l1-12.5"/>'),
    book: I('<path d="M4 5.5h6a2 2 0 012 2V19a2 2 0 00-2-2H4zM20 5.5h-6a2 2 0 00-2 2V19a2 2 0 002-2h6z"/>'),
    note: I('<path d="M6 3.5h9l4 4V20a.5.5 0 01-.5.5h-12A.5.5 0 016 20z"/><path d="M9 12h6M9 15.5h4"/>'),
    chart: I('<path d="M5 20V11M12 20V5M19 20v-6"/>'),
    gear: I('<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"/>'),
    clock: I('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'),
    moon: I('<path d="M20 14.5A8.5 8.5 0 019.5 4 8.5 8.5 0 1020 14.5z"/>'),
    sun: I('<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.2 5.2l1.4 1.4M17.4 17.4l1.4 1.4M5.2 18.8l1.4-1.4M17.4 6.6l1.4-1.4"/>'),
    flame: I('<path d="M12 3s5 4.5 5 9a5 5 0 01-10 0c0-2 1-3.5 2-4.5 0 2 1 3 2 3 0-3-1-5 1-7.5z"/>'),
    plus: I('<path d="M12 5v14M5 12h14"/>'),
    refresh: I('<path d="M20 12a8 8 0 11-2.6-5.9"/><path d="M20 4v4h-4"/>'),
    swipe: I('<path d="M7 12h10M13 8l4 4-4 4"/>'),
    quote: I('<path d="M9 7H6.5A1.5 1.5 0 005 8.5V11a1.5 1.5 0 001.5 1.5H9V7zM19 7h-2.5A1.5 1.5 0 0015 8.5V11a1.5 1.5 0 001.5 1.5H19V7z"/><path d="M9 12.5c0 2-1 3.5-3 4M19 12.5c0 2-1 3.5-3 4"/>')
  };

  /* English labels: the interface is English, and a learner should not have to
     decode "imparfait" to know what a card is asking for. */
  FV.TENSE_LABEL = {
    'présent': 'Present',
    'imparfait': 'Imperfect',
    'passé composé': 'Perfect',
    'futur simple': 'Future',
    'conditionnel présent': 'Conditional',
    'subjonctif présent': 'Subjunctive',
    'passé simple': 'Past historic'
  };
  FV.PERSON_LABEL = ['je / j’', 'tu', 'il / elle / on', 'nous', 'vous', 'ils / elles'];

  /* The conjugation table, used by the word page and the answer card.
     opts.only limits it to one tense (the one a drill just asked about). */
  FV.conjTable = function (w, opts) {
    opts = opts || {};
    var tenses = FV.conjugate && FV.conjugate.tensesOf ? FV.conjugate.tensesOf(w) : null;
    if (!tenses) return '';
    var only = opts.only;
    var list = FV.TENSES.filter(function (t) {
      return tenses[t] && (!only || t === only);
    });
    if (!list.length) return '';
    var html = '<div class="conj-wrap"><table class="conj"><thead><tr><th class="ct">Tense</th>' +
      FV.PERSON_LABEL.map(function (p) { return '<th>' + FV.esc(p) + '</th>'; }).join('') +
      '</tr></thead><tbody>';
    list.forEach(function (t) {
      var subj = t === 'subjonctif présent';
      html += '<tr><th class="ct">' + FV.esc(FV.TENSE_LABEL[t] || t) + '</th>';
      tenses[t].forEach(function (f, i) {
        var cell = FV.compose(i, f);
        if (subj) cell = (i === 2 || i === 5 ? "qu'" : 'que ') + cell;
        html += '<td lang="fr"' + (opts.highlight === i ? ' class="on"' : '') + '>' + FV.esc(cell) + '</td>';
      });
      html += '</tr>';
    });
    html += '</tbody></table></div>';

    if (!only && w.conjugation) {
      var imp = w.conjugation.imperative;
      if (imp && (imp.tu || imp.nous || imp.vous)) {
        html += '<div class="conj-extra"><h4>Imperative</h4><p lang="fr">' +
          [['tu', imp.tu], ['nous', imp.nous], ['vous', imp.vous]]
            .filter(function (x) { return x[1]; })
            .map(function (x) { return '<span><b>' + x[0] + '</b> ' + FV.esc(x[1]) + '</span>'; })
            .join('') + '</p></div>';
      }
      var pp = w.conjugation.pp;
      var ppres = w.conjugation.ppresent;
      if (pp || ppres) {
        html += '<div class="conj-extra"><h4>Participles</h4><p lang="fr">' +
          (pp ? '<span><b>past</b> ' + FV.esc(pp) + '</span>' : '') +
          (ppres ? '<span><b>present</b> ' + FV.esc(ppres) + '</span>' : '') +
          '</p></div>';
      }
    }
    return html;
  };

  /* --------------------------------------------------------- UI primitives */

  var toastEl = null;
  var toastTimer = null;

  FV.toast = function (msg, ms) {
    if (typeof document === 'undefined') return;
    toastEl = toastEl || document.getElementById('toast');
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastEl.classList.remove('show');
    }, ms || 2400);
  };

  /* Non-blocking confirm. cb(true|false). Falls back to window.confirm when
     the modal host is missing (e.g. inside the headless test sandbox). */
  FV.confirm = function (msg, cb, opts) {
    opts = opts || {};
    var host = typeof document === 'undefined' ? null : document.getElementById('modal');
    if (!host) {
      cb(typeof window !== 'undefined' && window.confirm ? window.confirm(msg) : true);
      return;
    }
    host.innerHTML =
      '<div class="modal-card" role="dialog" aria-modal="true" aria-label="' +
      FV.esc(opts.title || 'Confirm') +
      '">' +
      '<h3>' + FV.esc(opts.title || 'Confirm') + '</h3>' +
      '<p>' + FV.esc(msg) + '</p>' +
      '<div class="modal-actions">' +
      '<button class="btn" data-modal="0">' + FV.esc(opts.cancel || 'Cancel') + '</button>' +
      '<button class="btn ' + (opts.danger ? 'danger' : 'primary') + '" data-modal="1">' +
      FV.esc(opts.ok || 'OK') + '</button>' +
      '</div></div>';
    host.classList.add('show');
    var done = function (v) {
      host.classList.remove('show');
      host.innerHTML = '';
      document.removeEventListener('keydown', onKey, true);
      cb(v);
    };
    var onKey = function (e) {
      if (e.key === 'Escape') {
        e.preventDefault();
        done(false);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        done(true);
      }
    };
    document.addEventListener('keydown', onKey, true);
    host.onclick = function (e) {
      var b = e.target.closest('[data-modal]');
      if (b) done(b.dataset.modal === '1');
      else if (e.target === host) done(false);
    };
    var okBtn = host.querySelector('[data-modal="1"]');
    if (okBtn) okBtn.focus();
  };

  /* ---------------------------------------------------------------- theme */

  FV.applyTheme = function (theme) {
    var t = theme || 'light';
    if (t === 'auto') {
      t = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches
        ? 'dark'
        : 'light';
    }
    document.documentElement.setAttribute('data-theme', t);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', t === 'light' ? '#f4f4f4' : t === 'dark' ? '#1c1c1e' : '#000000');
  };
})();
