/* Question generators.

   One place decides what a card asks, so the study loop, the review loop, the
   unit quiz and the dedicated drill screens cannot drift apart.

   Types:
     meaning      show the French word, recall the English
     reverse      show the English, recall the French  (the original's 看义想词)
     listen       audio only, pick the meaning from four  (听音选义)
     gender       noun -> le / la / l'
     conj         infinitive + tense + person -> write the form
     form         adjective -> write one of its four forms
     falsefriend  "looks like X" -> pick what it really means
     grammar      function word or contrast pair -> pick the right form */
(function () {
  'use strict';

  var FV = window.FV;
  var store = FV.store;
  var sched = FV.sched;

  var TYPES = ['meaning', 'reverse', 'listen', 'gender', 'conj', 'form', 'falsefriend', 'grammar'];

  function gloss(w) {
    if (!w) return '';
    var en = w.en && w.en.length ? w.en[0] : '';
    return en || w.frDef || w.fr;
  }

  /* The extra round this entry can support beyond meaning/reverse. */
  function extraTypeFor(w) {
    if (!w) return null;
    if (w.falseFriends && w.falseFriends.length && w.en && w.en.length) return 'falsefriend';
    if (w.pos === 'n' && (w.article || w.gender)) return 'gender';
    if (w.pos === 'v' && w.conjugation && w.conjugation.tenses) return 'conj';
    if (w.pos === 'adj' && FV.conjugate && FV.conjugate.adjectiveForms(w.fr)) return 'form';
    return null;
  }

  /* Learning and review ask different things.

     Learning is recognition only: you cannot be asked to write "avaient" the
     first time you meet "avoir". So a new word cycles through meaning →
     reverse → (gender, for nouns) → listening, all of which show or frame the
     answer. Production drills (conjugation, adjective forms, false friends)
     belong to review, where the word is already known — and there they turn up
     every fourth pass, so a review block does not become a conjugation exam. */
  function pickType(w, st, roundIdx, isReview) {
    var s = store.state.settings;
    if (!isReview) {
      var seq = ['meaning', 'reverse'];
      var extra = extraTypeFor(w);
      if (extra) seq.push(extra);
      if (s.listenItem) seq.push('listen');
      while (seq.length < store.targetCorrect()) seq.push('meaning');
      return seq[roundIdx % seq.length];
    }
    if (s.reviewModes !== 'mixed') return s.reviewModes;
    if (st.reps > 0 && st.reps % 4 === 3) {
      var extra = extraTypeFor(w);
      if (extra) return extra;
    }
    var rot = ['meaning', 'reverse', 'listen'];
    return rot[(st.reps + roundIdx) % rot.length];
  }

  /* Four options that are plausible but wrong. */
  function distractors(id, n, opts) {
    opts = opts || {};
    var w = store.entry(id);
    if (!w) return [];
    var want = opts.pos || w.pos;
    var own = gloss(w);
    var pool = store.list.filter(function (x) {
      if (x.id === id) return false;
      if (opts.pos && x.pos !== want) return false;
      if (opts.bookId && x.bookId && x.bookId !== opts.bookId) return false;
      var g = gloss(x);
      return g && g !== own;
    });
    /* Prefer the same part of speech, then the closest in frequency, so the
       wrong answers are the ones a learner might actually confuse. */
    pool.sort(function (a, b) {
      var pa = a.pos === w.pos ? 0 : 1;
      var pb = b.pos === w.pos ? 0 : 1;
      if (pa !== pb) return pa - pb;
      return Math.abs((a.freq || 1e6) - (w.freq || 1e6)) - Math.abs((b.freq || 1e6) - (w.freq || 1e6));
    });
    var head = pool.slice(0, Math.max(12, n * 4));
    return FV.shuffle(head).slice(0, n);
  }

  /* Two entries can share a headword or a gloss ("le" noun vs "le" article),
     which would put the same label on screen twice and make one of them
     unwinnable. Keep the first of each label. */
  function dedupe(options) {
    var seen = {};
    var out = [];
    options.forEach(function (o) {
      var label = typeof o === 'string' ? o : o.label;
      var key = String(label || '').toLowerCase();
      if (!key || seen[key]) return;
      seen[key] = 1;
      out.push(o);
    });
    return out;
  }

  function buildListen(id) {
    var w = store.entry(id);
    var wrong = distractors(id, 3);
    var options = [{ id: id, label: gloss(w) }].concat(
      wrong.map(function (x) {
        return { id: x.id, label: gloss(x) };
      })
    );
    return { type: 'listen', id: id, options: FV.shuffle(dedupe(options)), answer: id };
  }

  function buildGender(id) {
    var w = store.entry(id);
    var answer = w.article || (w.gender === 'f' ? 'la' : 'le');
    var options = ['le', 'la', "l'"];
    return { type: 'gender', id: id, options: options, answer: answer };
  }

  function buildConj(id, tense, person) {
    var w = store.entry(id);
    var c = w.conjugation;
    /* Lexique can leave a person blank; only ask about tenses that are
       complete, otherwise the card has no answer. */
    var avail = FV.TENSES.filter(function (t) {
      var row = c.tenses[t];
      return Array.isArray(row) && row.length === 6 && row.every(Boolean);
    });
    if (!avail.length) return null;
    var t = tense && avail.indexOf(tense) >= 0 ? tense : avail[Math.floor(Math.random() * avail.length)];
    var p = person === undefined ? Math.floor(Math.random() * 6) : person;
    var expected = c.tenses[t][p] || '';
    if (!expected) return null;
    return { type: 'conj', id: id, tense: t, person: p, expected: expected, generated: !!w.generated };
  }

  function buildForm(id, target) {
    var w = store.entry(id);
    var forms = FV.conjugate.adjectiveForms(w.fr);
    var keys = ['fs', 'mp', 'fp'];
    var k = target || keys[Math.floor(Math.random() * keys.length)];
    return {
      type: 'form',
      id: id,
      target: k,
      prompt: forms.ms,
      expected: forms[k],
      forms: forms
    };
  }

  function buildFalseFriend(id) {
    var w = store.entry(id);
    var trap = w.falseFriends[0];
    var correct = gloss(w);
    var others = distractors(id, 2).map(gloss);
    var options = [correct, trap.en].concat(others);
    /* Deduplicate, keeping the trap even if it collides with the answer. */
    var seen = {};
    var uniq = [];
    options.forEach(function (o) {
      if (!o || seen[o]) return;
      seen[o] = 1;
      uniq.push(o);
    });
    if (uniq.length < 2) return null;
    return {
      type: 'falsefriend',
      id: id,
      trap: trap.en,
      note: trap.note || '',
      options: FV.shuffle(uniq),
      answer: correct
    };
  }

  /* The question for this card, this round. */
  function question(id, roundIdx, isReview) {
    var w = store.entry(id);
    if (!w) return null;
    var st = store.peek(id);
    var type = pickType(w, st, roundIdx, isReview);
    var q = null;
    if (type === 'reverse') q = { type: 'reverse', id: id };
    else if (type === 'listen') q = buildListen(id);
    else if (type === 'gender') q = buildGender(id);
    else if (type === 'conj') q = buildConj(id);
    else if (type === 'form') q = buildForm(id);
    else if (type === 'falsefriend') q = buildFalseFriend(id);
    /* A false-friend entry with no usable options falls back rather than
       producing a card nobody can answer. */
    if (!q) q = { type: 'meaning', id: id };
    q.round = roundIdx;
    return q;
  }

  /* Answer checking. Typed questions accept the (e)(s) agreement markers and
     an optional accent slip, which the caller records rather than punishes. */
  function check(q, input) {
    if (q.type === 'listen') return { ok: input === q.answer, expected: gloss(store.entry(q.id)) };
    if (q.type === 'gender') return { ok: input === q.answer, expected: q.answer };
    if (q.type === 'falsefriend' || q.type === 'grammar') return { ok: input === q.answer, expected: q.answer };
    if (q.type === 'conj' || q.type === 'form') {
      var r = sched.checkForm(input, q.expected);
      return { ok: r.ok, accentOnly: r.accentOnly, expected: q.expected };
    }
    return { ok: false, expected: '' };
  }

  /* ------------------------------------------------------ drill sessions */

  function baseSession(mode, queue) {
    return {
      mode: mode,
      queue: queue,
      pos: 0,
      verdict: null,
      correct: 0,
      total: queue.length,
      startedAt: Date.now(),
      owner: null
    };
  }

  function newGender(bookId, n) {
    var ids = store.wordsOf(bookId).filter(function (id) {
      var w = store.entry(id);
      return w && w.pos === 'n' && (w.article || w.gender);
    });
    if (!ids.length) return null;
    return baseSession('gender', FV.shuffle(ids).slice(0, n || 20));
  }

  function newConj(bookId, n) {
    var ids = store.wordsOf(bookId).filter(function (id) {
      var w = store.entry(id);
      return w && w.conjugation && w.conjugation.tenses;
    });
    if (!ids.length) return null;
    var queue = [];
    FV.shuffle(ids).slice(0, n || 20).forEach(function (id) {
      var w = store.entry(id);
      var tenses = FV.TENSES.filter(function (t) {
        return w.conjugation.tenses[t] && w.conjugation.tenses[t].length === 6;
      });
      if (!tenses.length) return;
      var t = tenses[Math.floor(Math.random() * tenses.length)];
      queue.push({ id: id, tense: t, person: Math.floor(Math.random() * 6) });
    });
    if (!queue.length) return null;
    return baseSession('conj', queue);
  }

  function newFalseFriends(bookId, n) {
    var ids = store.wordsOf(bookId).filter(function (id) {
      var w = store.entry(id);
      return w && w.falseFriends && w.falseFriends.length && w.en && w.en.length;
    });
    if (!ids.length) {
      ids = store.list
        .filter(function (w) {
          return w.falseFriends && w.falseFriends.length && w.en && w.en.length;
        })
        .map(function (w) {
          return w.id;
        });
    }
    if (!ids.length) return null;
    return baseSession('falsefriend', FV.shuffle(ids).slice(0, n || 20));
  }

  /* ------------------------------------------------------------ grammar

     The hand-written layer carries its own drills. They are appended after a
     review block, not mixed into the word queue, so the word schedule is
     untouched and the grammar never crowds out vocabulary. */

  function grammarPool() {
    var G = window.FV_GRAMMAR || {};
    var out = [];
    function add(d, link, i) {
      if (!d || !d.fr || !Array.isArray(d.options) || d.options.indexOf(d.answer) < 0) return;
      var p = (G.pairs || {})[link];
      var first = String((p && p.fr) || '').split(/[ \/]/)[0];
      out.push({
        type: 'grammar',
        gid: link + '#' + i,
        link: link,
        word: first,
        promptFr: d.fr,
        promptEn: d.en || '',
        options: d.options.slice(),
        answer: d.answer,
        explain: d.explain || ''
      });
    }
    Object.keys(G.entries || {}).forEach(function (id) {
      ((G.entries[id] || {}).drills || []).forEach(function (d, i) {
        add(d, id, i);
      });
    });
    Object.keys(G.pairs || {}).forEach(function (id) {
      ((G.pairs[id] || {}).drills || []).forEach(function (d, i) {
        add(d, id, i);
      });
    });
    return out;
  }

  /* Prefer questions about words that are in this review block; fill the rest
     with random items so the four questions are not always the same set. */
  function newGrammar(n, ids) {
    var pool = grammarPool();
    if (!pool.length || !n) return [];
    ids = ids || [];
    var related = [];
    var rest = [];
    pool.forEach(function (q) {
      var hit = ids.indexOf(q.link) >= 0;
      if (!hit && q.word) {
        hit = ids.some(function (id) {
          var w = store.entry(id);
          return w && w.fr === q.word;
        });
      }
      (hit ? related : rest).push(q);
    });
    var picked = FV.shuffle(related).slice(0, Math.min(n, related.length));
    if (picked.length < n) picked = picked.concat(FV.shuffle(rest).slice(0, n - picked.length));
    return FV.shuffle(picked).map(function (q) {
      return JSON.parse(JSON.stringify(q));
    });
  }

  /* Unit quiz: multiple choice only, so it can be scored. */
  function newQuiz(ids, n) {
    var pool = ids && ids.length ? ids.slice() : store.wordsOf(store.state.bookId);
    if (!pool.length) return null;
    var queue = FV.shuffle(pool).slice(0, n || 20).map(function (id, i) {
      var w = store.entry(id);
      var type = i % 3 === 2 ? 'listen' : i % 3 === 1 ? 'reverse' : 'meaning';
      if (type === 'listen') {
        var lq = buildListen(id);
        lq.type = 'listen';
        return lq;
      }
      var wrong = distractors(id, 3);
      var options = [{ id: id, label: type === 'meaning' ? gloss(w) : FV.headwordPlain(w) }].concat(
        wrong.map(function (x) {
          return { id: x.id, label: type === 'meaning' ? gloss(x) : FV.headwordPlain(x) };
        })
      );
      return { type: type, id: id, options: FV.shuffle(dedupe(options)), answer: id };
    });
    return baseSession('quiz', queue);
  }

  FV.drills = {
    TYPES: TYPES,
    question: question,
    pickType: pickType,
    extraTypeFor: extraTypeFor,
    distractors: distractors,
    check: check,
    gloss: gloss,
    newGender: newGender,
    newConj: newConj,
    newFalseFriends: newFalseFriends,
    newQuiz: newQuiz,
    newGrammar: newGrammar,
    grammarPool: grammarPool,
    buildListen: buildListen,
    buildGender: buildGender,
    buildConj: buildConj,
    buildForm: buildForm,
    buildFalseFriend: buildFalseFriend
  };
})();
