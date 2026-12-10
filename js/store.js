/* State store: local-first persistence, dictionary index, book/unit resolution.

   Design rules learned the hard way in v1:
   - Never create a record for a word the learner has not touched. Views must
     use peek(), not word(), when they only need to read state.
   - Nothing is trusted on the way in: settings are re-clamped and the import
     path validates every field, because a bad backup used to brick the app.
   - localStorage may be missing, full, or blocked. All three are survivable. */
(function () {
  'use strict';

  var FV = window.FV;
  var KEY = 'lexisfr.state.v2';
  var LEGACY_KEY = 'lexisfr.state.v1';

  var SETTINGS_SCHEMA = {
    dailyNew: { type: 'int', min: 1, max: 200, def: 20 },
    dailyReviewCap: { type: 'int', min: 0, max: 500, def: 0 },
    groupSize: { type: 'int', min: 5, max: 50, def: 20 },
    listenItem: { type: 'bool', def: false },
    displayMode: { type: 'enum', values: ['rich', 'simple'], def: 'rich' },
    reviewModes: { type: 'enum', values: ['mixed', 'meaning', 'reverse', 'listen'], def: 'mixed' },
    firstReviewDays: { type: 'int', min: 1, max: 7, def: 1 },
    spellAfterGroup: { type: 'bool', def: true },
    spellScope: { type: 'enum', values: ['all', 'wrong'], def: 'all' },
    spellAfterAnswer: { type: 'bool', def: false },
    spellWithArticle: { type: 'bool', def: true },
    strictAccent: { type: 'bool', def: true },
    autoSpeak: { type: 'bool', def: true },
    ttsRate: { type: 'num', min: 0.5, max: 1.5, def: 0.9 },
    ttsVoice: { type: 'str', def: '' },
    showFalseFriends: { type: 'bool', def: true },
    showExampleTrans: { type: 'bool', def: true },
    pullLookup: { type: 'bool', def: true },
    theme: { type: 'enum', values: ['light', 'dark', 'black', 'auto'], def: 'light' },
    sleepTimer: { type: 'int', min: 0, max: 180, def: 0 }
  };

  var STAGES = ['new', 'learning', 'review', 'done', 'known'];

  function blankWord() {
    return {
      stage: 'new',
      correct: 0,
      ease: 2.5,
      interval: 0,
      due: 0,
      reps: 0,
      lapses: 0,
      lastSeen: 0,
      starred: false,
      note: '',
      accentMiss: 0,
      wrong: 0
    };
  }
  FV.blankWord = blankWord;

  function defaults() {
    var s = {
      v: 2,
      settings: {},
      bookId: 'a2',
      unitFrom: 1,
      unitTo: 0,
      words: {},
      daily: {},
      streak: { last: null, count: 0 },
      sentences: {},
      customBooks: [],
      session: null,
      lastBackup: 0
    };
    Object.keys(SETTINGS_SCHEMA).forEach(function (k) {
      s.settings[k] = SETTINGS_SCHEMA[k].def;
    });
    return s;
  }

  function sanitizeSettings(raw) {
    var out = {};
    Object.keys(SETTINGS_SCHEMA).forEach(function (k) {
      var spec = SETTINGS_SCHEMA[k];
      var v = raw ? raw[k] : undefined;
      if (spec.type === 'bool') out[k] = typeof v === 'boolean' ? v : spec.def;
      else if (spec.type === 'int') out[k] = FV.clamp(Math.round(Number(v)), spec.min, spec.max);
      else if (spec.type === 'num') out[k] = FV.clamp(Number(v), spec.min, spec.max);
      else if (spec.type === 'enum') out[k] = spec.values.indexOf(v) >= 0 ? v : spec.def;
      else out[k] = typeof v === 'string' ? v.slice(0, 120) : spec.def;
      if (typeof out[k] === 'number' && !isFinite(out[k])) out[k] = spec.def;
    });
    return out;
  }

  function sanitizeWord(raw) {
    var w = blankWord();
    if (!raw || typeof raw !== 'object') return w;
    if (STAGES.indexOf(raw.stage) >= 0) w.stage = raw.stage;
    ['correct', 'reps', 'lapses', 'accentMiss', 'wrong'].forEach(function (k) {
      w[k] = FV.clamp(Math.round(Number(raw[k]) || 0), 0, 1e6);
    });
    /* A non-numeric ease must fall back to the default, not to the clamp
       minimum — otherwise a damaged backup quietly makes every word harder. */
    var ease = Number(raw.ease);
    w.ease = isFinite(ease) && ease >= 1.3 ? Math.min(3.2, ease) : 2.5;
    w.interval = FV.clamp(Math.round(Number(raw.interval) || 0), 0, 100000);
    w.due = FV.clamp(Math.round(Number(raw.due) || 0), 0, 8.64e15);
    w.lastSeen = FV.clamp(Math.round(Number(raw.lastSeen) || 0), 0, 8.64e15);
    w.starred = !!raw.starred;
    w.note = typeof raw.note === 'string' ? raw.note.slice(0, 2000) : '';
    return w;
  }

  function sanitizeDaily(raw) {
    var out = {};
    if (!raw || typeof raw !== 'object') return out;
    Object.keys(raw).forEach(function (k) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(k)) return;
      var d = raw[k] || {};
      out[k] = {
        new: FV.clamp(Math.round(Number(d.new) || 0), 0, 1e6),
        review: FV.clamp(Math.round(Number(d.review) || 0), 0, 1e6),
        correct: FV.clamp(Math.round(Number(d.correct) || 0), 0, 1e6),
        total: FV.clamp(Math.round(Number(d.total) || 0), 0, 1e6),
        ms: FV.clamp(Math.round(Number(d.ms) || 0), 0, 1e9)
      };
    });
    return out;
  }

  function sanitizeSentences(raw) {
    var out = {};
    if (!raw || typeof raw !== 'object') return out;
    Object.keys(raw).slice(0, 5000).forEach(function (k) {
      var s = raw[k];
      if (!s || typeof s !== 'object' || typeof s.fr !== 'string' || !s.fr) return;
      out[k] = {
        fr: s.fr.slice(0, 600),
        en: typeof s.en === 'string' ? s.en.slice(0, 600) : '',
        wordId: typeof s.wordId === 'string' ? s.wordId.slice(0, 80) : '',
        src: typeof s.src === 'string' ? s.src.slice(0, 80) : '',
        at: FV.clamp(Math.round(Number(s.at) || 0), 0, 8.64e15)
      };
    });
    return out;
  }

  function sanitizeCustomBooks(raw) {
    if (!Array.isArray(raw)) return [];
    return raw.slice(0, 100).map(function (b, i) {
      var words = Array.isArray(b && b.words) ? b.words.slice(0, 20000) : [];
      return {
        id: typeof b.id === 'string' && b.id ? b.id.slice(0, 60) : 'custom' + i,
        name: typeof b.name === 'string' && b.name ? b.name.slice(0, 80) : 'Custom book ' + (i + 1),
        words: words.map(function (w) {
          return {
            fr: String((w && w.fr) || '').slice(0, 80),
            en: String((w && w.en) || '').slice(0, 300),
            article: String((w && w.article) || '').slice(0, 6),
            gender: String((w && w.gender) || '').slice(0, 1),
            plural: String((w && w.plural) || '').slice(0, 80),
            ipa: String((w && w.ipa) || '').slice(0, 80),
            pos: String((w && w.pos) || '').slice(0, 8),
            frDef: String((w && w.frDef) || '').slice(0, 400),
            examples: Array.isArray(w && w.examples)
              ? w.examples.slice(0, 5).map(function (e) {
                  return {
                    fr: String((e && e.fr) || '').slice(0, 400),
                    en: String((e && e.en) || '').slice(0, 400)
                  };
                })
              : [],
            conjugation: w && w.conjugation && w.conjugation.tenses ? w.conjugation : null,
            generated: !!(w && w.generated)
          };
        })
      };
    });
  }

  function sanitizeState(raw) {
    var s = defaults();
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return s;
    s.settings = sanitizeSettings(raw.settings);
    s.bookId = typeof raw.bookId === 'string' ? raw.bookId.slice(0, 60) : 'a1';
    s.unitFrom = FV.clamp(Math.round(Number(raw.unitFrom) || 1), 1, 9999);
    s.unitTo = FV.clamp(Math.round(Number(raw.unitTo) || 0), 0, 9999);
    s.words = {};
    if (raw.words && typeof raw.words === 'object' && !Array.isArray(raw.words)) {
      Object.keys(raw.words).slice(0, 200000).forEach(function (id) {
        if (typeof id !== 'string' || !id || id.length > 80) return;
        s.words[id] = sanitizeWord(raw.words[id]);
      });
    }
    s.daily = sanitizeDaily(raw.daily);
    var keys = Object.keys(s.daily).sort();
    while (keys.length > 400) delete s.daily[keys.shift()];
    if (raw.streak && typeof raw.streak === 'object') {
      s.streak = {
        last: typeof raw.streak.last === 'string' ? raw.streak.last.slice(0, 10) : null,
        count: FV.clamp(Math.round(Number(raw.streak.count) || 0), 0, 1e6)
      };
    }
    s.sentences = sanitizeSentences(raw.sentences);
    s.customBooks = sanitizeCustomBooks(raw.customBooks);
    s.session = raw.session && typeof raw.session === 'object' ? raw.session : null;
    s.lastBackup = FV.clamp(Math.round(Number(raw.lastBackup) || 0), 0, 8.64e15);
    return s;
  }

  /* ------------------------------------------------------------ storage */

  var mem = null;
  var storageOK = true;
  var lastSaveError = null;

  function rawGet(key) {
    try {
      return window.localStorage.getItem(key);
    } catch (e) {
      storageOK = false;
      return mem ? mem[key] || null : null;
    }
  }

  function rawSet(key, val) {
    try {
      window.localStorage.setItem(key, val);
      return true;
    } catch (e) {
      storageOK = false;
      lastSaveError = e;
      mem = mem || {};
      mem[key] = val;
      return false;
    }
  }

  /* "la pomme | apple | n | f" -> structured row */
  function parseLine(raw) {
    var parts = String(raw)
      .split('|')
      .map(function (p) {
        return p.trim();
      });
    var fr = parts[0] || '';
    var en = parts[1] || '';
    var pos = (parts[2] || '').toLowerCase();
    var gender = (parts[3] || '').toLowerCase();
    if (!fr) return null;
    var article = '';
    var m = fr.match(/^(le|la|les|un|une|l['’])\s*(.+)$/i);
    if (m) {
      article = m[1].toLowerCase().replace('’', "'");
      fr = m[2].trim();
    }
    if (!pos) {
      if (article) pos = 'n';
      else if (/^to\s/i.test(en)) pos = 'v';
    }
    if (!gender && article) {
      if (article === 'le' || article === 'un') gender = 'm';
      else if (article === 'la' || article === 'une') gender = 'f';
    }
    return { fr: fr, article: article, gender: gender, pos: pos, en: en };
  }

  var store = {
    state: defaults(),
    index: {},
    list: [],
    units: {},
    storageOK: true,
    lastSaveError: null,

    load: function () {
      var raw = null;
      try {
        raw = rawGet(KEY);
        if (!raw) {
          var legacy = rawGet(LEGACY_KEY);
          if (legacy) raw = legacy;
        }
      } catch (e) {
        storageOK = false;
      }
      if (raw) {
        try {
          this.state = sanitizeState(JSON.parse(raw));
        } catch (e) {
          this.state = defaults();
        }
      } else {
        this.state = defaults();
      }
      this.buildIndex();
      this.storageOK = storageOK;
      return this.state;
    },

    save: function () {
      var text;
      try {
        text = JSON.stringify(this.state);
      } catch (e) {
        return false;
      }
      var ok = rawSet(KEY, text);
      this.storageOK = storageOK;
      this.lastSaveError = lastSaveError;
      if (!ok) FV.toast('Storage is full or blocked — export a backup from Settings', 5000);
      return ok;
    },

    sizeBytes: function () {
      try {
        return JSON.stringify(this.state).length;
      } catch (e) {
        return 0;
      }
    },

    reset: function () {
      this.state = defaults();
      this.buildIndex();
      this.save();
    },

    /* -------------------------------------------------- dictionary index */

    buildIndex: function () {
      var idx = {};
      var list = [];
      (window.FV_WORDS || []).forEach(function (w) {
        if (!w || !w.id) return;
        idx[w.id] = w;
        list.push(w);
      });
      (this.state.customBooks || []).forEach(function (b) {
        (b.words || []).forEach(function (cw) {
          if (!cw.fr) return;
          var id = cw.id || 'c_' + cw.fr.toLowerCase().replace(/\s+/g, '_');
          if (idx[id]) return;
          var entry = {
            id: id,
            fr: cw.fr,
            en: cw.en ? String(cw.en).split(/[;,]/).map(function (x) { return x.trim(); }).filter(Boolean) : [],
            article: cw.article || '',
            gender: cw.gender || '',
            plural: cw.plural || '',
            ipa: cw.ipa || '',
            pos: cw.pos || 'n',
            cefr: 'custom',
            frDef: cw.frDef || '',
            examples: cw.examples || [],
            forms: cw.forms || [],
            conjugation: cw.conjugation || null,
            custom: true,
            bookId: b.id,
            generated: !!cw.generated
          };
          idx[id] = entry;
          list.push(entry);
        });
      });
      this.index = idx;
      this.list = list;
      this.buildUnits();
    },

    /* Books are ordered by frequency and cut into units of 20, so a session
       can be scoped to a unit range the way the original product allows. */
    buildUnits: function () {
      var units = {};
      var books = window.FV_BOOKS || [];
      var self = this;
      books.forEach(function (b) {
        var words = self.list.filter(function (w) {
          try {
            return b.select(w);
          } catch (e) {
            return false;
          }
        });
        words.sort(function (x, y) {
          return (x.freq || 1e9) - (y.freq || 1e9);
        });
        units[b.id] = { words: words.map(function (w) { return w.id; }), size: 20 };
      });
      (this.state.customBooks || []).forEach(function (b) {
        var ids = (b.words || [])
          .map(function (cw) {
            return cw.id || 'c_' + cw.fr.toLowerCase().replace(/\s+/g, '_');
          })
          .filter(function (id) {
            return !!self.index[id];
          });
        units[b.id] = { words: ids, size: 20 };
      });
      this.units = units;
    },

    book: function (id) {
      var books = (window.FV_BOOKS || []).filter(function (b) {
        return b.id === id;
      });
      if (books.length) return books[0];
      var custom = (this.state.customBooks || []).filter(function (b) {
        return b.id === id;
      });
      return custom.length
        ? { id: custom[0].id, name: custom[0].name, desc: 'Imported word list', custom: true }
        : null;
    },

    /* A book with no words in this build is not worth showing. */
    books: function () {
      var self = this;
      var out = (window.FV_BOOKS || []).map(function (b) {
        return { id: b.id, name: b.name, desc: b.desc || '', custom: false };
      }).filter(function (b) {
        var u = self.units[b.id];
        return !u || u.words.length > 0;
      });
      (this.state.customBooks || []).forEach(function (b) {
        out.push({ id: b.id, name: b.name, desc: 'Imported word list', custom: true });
      });
      return out;
    },

    unitCount: function (bookId) {
      var u = this.units[bookId];
      return u ? Math.max(1, Math.ceil(u.words.length / u.size)) : 0;
    },

    wordsOf: function (bookId) {
      var u = this.units[bookId];
      if (!u) return [];
      var from = FV.clamp(this.state.unitFrom || 1, 1, 9999);
      var to = this.state.unitTo || 0;
      if (from === 1 && !to) return u.words.slice();
      var start = (from - 1) * u.size;
      var end = to ? to * u.size : u.words.length;
      return u.words.slice(start, Math.min(end, u.words.length));
    },

    entry: function (id) {
      return this.index[id] || null;
    },

    /* Read-only state. Never creates or persists a record. */
    peek: function (id) {
      return this.state.words[id] || blankWord();
    },

    has: function (id) {
      return !!this.state.words[id];
    },

    /* Mutable state. Creates the record on first touch. */
    word: function (id) {
      var w = this.state.words[id];
      if (!w) w = this.state.words[id] = blankWord();
      return w;
    },

    /* --------------------------------------------------------- daily */

    today: function () {
      var k = FV.todayKey();
      if (!this.state.daily[k]) {
        this.state.daily[k] = { new: 0, review: 0, correct: 0, total: 0, ms: 0 };
      }
      return this.state.daily[k];
    },

    /* Yesterday by calendar, not by subtracting 24h — that breaks across DST
       and reset the streak for late-evening learners. */
    yesterdayKey: function () {
      var d = new Date();
      d.setHours(12, 0, 0, 0);
      d.setDate(d.getDate() - 1);
      return FV.todayKey(d.getTime());
    },

    touchStreak: function () {
      var k = FV.todayKey();
      var s = this.state.streak;
      if (s.last === k) return;
      s.count = s.last === this.yesterdayKey() ? s.count + 1 : 1;
      s.last = k;
    },

    bankTime: function (ms) {
      if (!ms || ms < 0) return;
      this.today().ms += Math.round(ms);
    },

    /* ------------------------------------------------------ sentences */

    favSentence: function (key, data) {
      if (this.state.sentences[key]) delete this.state.sentences[key];
      else this.state.sentences[key] = Object.assign({ at: Date.now() }, data);
      this.save();
    },

    isFav: function (key) {
      return !!this.state.sentences[key];
    },

    /* -------------------------------------------------- export / import */

    exportJSON: function () {
      this.state.lastBackup = Date.now();
      return JSON.stringify(this.state);
    },

    /* Throws on anything that would not survive a round trip. */
    importJSON: function (text) {
      var parsed;
      try {
        parsed = JSON.parse(text);
      } catch (e) {
        throw new Error('That file is not valid JSON.');
      }
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        throw new Error('That file is not a Lexis FR backup.');
      }
      if (!parsed.words || typeof parsed.words !== 'object' || Array.isArray(parsed.words)) {
        throw new Error('That file is not a Lexis FR backup (no word records).');
      }
      var before = this.state;
      this.state = sanitizeState(parsed);
      this.buildIndex();
      if (!this.save()) {
        this.state = before;
        this.buildIndex();
        throw new Error('Not enough storage space to import this backup.');
      }
      return true;
    },

    /* Word-list import: [{fr, en, ...}] or {words:[...]}. */
    importBook: function (name, payload) {
      var rows = Array.isArray(payload) ? payload : payload && payload.words;
      if (!Array.isArray(rows) || !rows.length) throw new Error('No words found in that file.');
      var clean = [];
      rows.forEach(function (r) {
        if (!r || typeof r !== 'object') return;
        var fr = String(r.fr || r.word || r.term || '').trim();
        if (!fr) return;
        var en = r.en != null ? (Array.isArray(r.en) ? r.en.join('; ') : String(r.en)) : '';
        clean.push({
          fr: fr,
          en: en,
          article: r.article || '',
          gender: r.gender || '',
          plural: r.plural || '',
          ipa: r.ipa || '',
          pos: r.pos || '',
          frDef: r.frDef || '',
          examples: Array.isArray(r.examples) ? r.examples : []
        });
      });
      if (!clean.length) throw new Error('No usable rows in that file.');
      if (clean.length > 20000) throw new Error('That list is too large (20000 words max).');
      this.enrich(clean);
      var id = 'custom_' + Date.now().toString(36);
      this.state.customBooks.push({ id: id, name: name || 'Imported list', words: clean });
      this.buildIndex();
      this.save();
      return { id: id, count: clean.length };
    },

    /* Paste-style import: one word per line, "french | english | pos | gender". */
    importLines: function (name, text) {
      var rows = [];
      String(text || '')
        .split(/\r?\n/)
        .forEach(function (line) {
          var raw = line.trim();
          if (!raw || raw.charAt(0) === '#') return;
          var parsed = parseLine(raw);
          if (parsed) rows.push(parsed);
        });
      if (!rows.length) throw new Error('No words found in that list.');
      this.enrich(rows);
      var id = 'custom_' + Date.now().toString(36);
      this.state.customBooks.push({ id: id, name: name || 'Custom list', words: rows });
      this.buildIndex();
      this.save();
      return { id: id, count: rows.length };
    },

    /* Fill gaps from the dictionary, and derive conjugations with the rule
       engine — flagged `generated` so the UI can say the forms were derived. */
    enrich: function (rows) {
      var byFr = {};
      this.list.forEach(function (w) {
        if (!byFr[w.fr]) byFr[w.fr] = w;
      });
      rows.forEach(function (r) {
        var known = byFr[r.fr];
        if (known) {
          if (!r.article) r.article = known.article || '';
          if (!r.gender) r.gender = known.gender || '';
          if (!r.plural) r.plural = known.plural || '';
          if (!r.ipa) r.ipa = known.ipa || '';
          if (!r.pos) r.pos = known.pos || '';
          if (!r.frDef) r.frDef = known.frDef || '';
          if (!r.examples || !r.examples.length) r.examples = (known.examples || []).slice(0, 3);
          if (!r.en && known.en && known.en.length) r.en = known.en.join('; ');
        }
        var looksVerb = r.pos === 'v' || /^(se |s')/.test(r.fr) || /(er|ir|re|oir)$/.test(r.fr);
        if (looksVerb && !r.conjugation && FV.conjugate) {
          var c = FV.conjugate.conjugate(r.fr);
          if (c) {
            r.conjugation = { aux: c.aux, pp: c.pp, pronominal: !!c.pronominal, tenses: c.tenses };
            r.generated = !!c.generated;
          }
        }
        if (!r.plural && r.pos === 'n' && FV.conjugate) r.plural = FV.conjugate.plural(r.fr);
      });
    },

    removeBook: function (id) {
      this.state.customBooks = (this.state.customBooks || []).filter(function (b) {
        return b.id !== id;
      });
      Object.keys(this.state.words).forEach(function (wid) {
        if (wid.indexOf('c_') === 0) delete this.state.words[wid];
      });
      if (this.state.bookId === id) this.state.bookId = 'a1';
      this.buildIndex();
      this.save();
    },

    /* -------------------------------------------------------- settings */

    set: function (key, val) {
      if (!SETTINGS_SCHEMA[key]) return;
      var probe = {};
      probe[key] = val;
      this.state.settings[key] = sanitizeSettings(Object.assign({}, this.state.settings, probe))[key];
      this.save();
    },

    /* 3 rounds, or 4 when the listening item is on — the original product's
       rule, which is why this is derived rather than stored. */
    targetCorrect: function () {
      return this.state.settings.listenItem ? 4 : 3;
    }
  };

  FV.store = store;
  FV.SETTINGS_SCHEMA = SETTINGS_SCHEMA;
  FV.STAGES = STAGES;

  /* Thin compatibility alias used by the drill and view modules. */
  FV.books = {
    all: function () {
      return store.books();
    },
    get: function (id) {
      return store.book(id);
    },
    wordsOf: function (id) {
      return store.wordsOf(id);
    },
    unitCount: function (id) {
      return store.unitCount(id);
    },
    addCustom: function (name, lines) {
      return store.importLines(name, lines).id;
    },
    removeCustom: function (id) {
      store.removeBook(id);
    }
  };
})();
