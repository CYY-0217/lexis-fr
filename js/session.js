/* Session lifecycle: study rounds, review rounds, spelling, dictation, drills.

   Every bug the v1 audit found in this area is fixed here, and the fix is
   commented where the trap was:

   - marking a word known used to leave it in the queue forever
   - "previous word" pushed the current word and popped it straight back
   - the read-only previous card let C/Del act on the wrong word
   - spell sub-sessions banked their time twice
   - Alt+Space graded the card before stepping back
   - the group could not be resumed after a reload

   The current card is always queue[0]; nothing is ever duplicated. */
(function () {
  'use strict';

  var FV = window.FV;
  var store = FV.store;
  var sched = FV.sched;
  var drills = FV.drills;

  var MAX_HISTORY = 20;
  /* No parking: a group is finished when every word in it is finished. A word
     that keeps failing simply comes round again — that is the pressure the
     original product applies, and it is the only way "19 of 20" cannot happen.
     A hint appears after three misses so the learner knows the escape hatch is
     "know" or "vague", not "see answer". */
  var HINT_AFTER = 3;

  var S = null;

  function now() {
    return Date.now();
  }

  /* ---------------------------------------------------------- persistence */

  function persist() {
    store.state.session = S ? JSON.parse(JSON.stringify(S)) : null;
    store.save();
  }

  function dropMissing() {
    if (!S || !Array.isArray(S.queue)) return false;
    var before = S.queue.length;
    S.queue = S.queue.filter(function (id) {
      return !!store.entry(id);
    });
    if (S.prevId && !store.entry(S.prevId)) S.prevId = null;
    return S.queue.length !== before;
  }

  /* Drop anything that left the system while the session was closed. */
  function pruneQueue() {
    if (!S || S.mode !== 'study') return;
    S.queue = S.queue.filter(function (id) {
      var st = store.peek(id).stage;
      return st !== 'known' && st !== 'done';
    });
  }

  /* -------------------------------------------------------------- time */

  function bank() {
    if (!S || !S.startedAt) return;
    var ms = now() - S.startedAt;
    if (ms > 0 && ms < 6 * 3600 * 1000) store.bankTime(ms);
    S.startedAt = now();
  }

  /* --------------------------------------------------------- study core */

  function countToday(id, before) {
    if (S.counted[id]) return;
    S.counted[id] = true;
    var t = store.today();
    if (before === 'review') t.review = (t.review || 0) + 1;
    else t.new = (t.new || 0) + 1;
  }

  function applyGrade(id, button, ms) {
    var before = store.peek(id).stage;
    var res = sched.grade(id, button, ms);
    if (res.ignored) {
      /* The word was marked known or mastered outside this session; it still
         left the group, so it has to count toward the group's progress. */
      if (S.retired.indexOf(id) < 0) S.retired.push(id);
      removeFromQueue(id);
      return 'ignored';
    }

    if (button !== 'know') {
      S.attempts[id] = (S.attempts[id] || 0) + 1;
      if (S.attempts[id] === HINT_AFTER) {
        FV.toast('“See answer” does not count — press Know or Vague to finish this word', 3200);
      }
      moveToBack(id);
      return 'again';
    }

    var after = store.peek(id).stage;
    if (res.graduated || after === 'done' || before === 'review') {
      removeFromQueue(id);
      S.groupDone.push(id);
      S.finished.push(id);
      countToday(id, before);
      return 'finished';
    }
    moveToBack(id);
    return 'again';
  }

  function removeFromQueue(id) {
    var i = S.queue.indexOf(id);
    if (i >= 0) S.queue.splice(i, 1);
  }

  function moveToBack(id) {
    removeFromQueue(id);
    S.queue.push(id);
  }

  function currentId() {
    if (!S) return null;
    if (S.readonly && S.prevId) return S.prevId;
    return S.queue[0] || null;
  }

  /* ---------------------------------------------------------------- api */

  var api = {
    get current() {
      return S;
    },

    /* kind: 'study' (new words), 'review', or 'both' (today's plan). */
    start: function (kind) {
      var plan = sched.plan(store.state.bookId);
      var queue;
      if (kind === 'review') queue = plan.reviews.slice();
      else if (kind === 'study') queue = plan.news.slice();
      else queue = plan.reviews.concat(plan.news);

      var size = FV.clamp(store.state.settings.groupSize, 5, 50);
      if (kind === 'review') queue = queue.slice(0, Math.max(size, 50));
      else queue = queue.slice(0, size);

      if (!queue.length) return null;

      /* Grammar follows the word cards, additively. It is not part of the
         queue, so it cannot be scheduled, failed, parked or counted as a
         word; it simply uses the last few minutes of a review session. */
      var grammar = kind === 'study' ? [] : drills.newGrammar(4, queue);

      S = {
        mode: 'study',
        kind: kind || 'both',
        queue: queue,
        total: queue.length,
        grammar: grammar,
        gpos: 0,
        grammarCorrect: 0,
        grammarTotal: grammar.length,
        history: [],
        prevId: null,
        readonly: false,
        revealed: false,
        pending: null,
        shownAt: now(),
        attempts: {},
        counted: {},
        groupDone: [],
        finished: [],
        retired: [],
        startedAt: now(),
        q: null,
        draft: ''
      };
      pruneQueue();
      this.refreshQuestion();
      persist();
      return S;
    },

    refreshQuestion: function () {
      if (!S || S.mode !== 'study') return;
      var id = currentId();
      if (!id || S.readonly) {
        /* The word queue is the main card. Once it is empty, the grammar
           questions take over until they are done. */
        S.q = !S.readonly && this.grammarQuestion() ? S.grammar[S.gpos] : null;
        S.shownAt = now();
        S.verdict = null;
        S.peeked = false;
        S.draft = '';
        S.showRich = false;
        S.exIdx = 0;
        return;
      }
      var st = store.peek(id);
      S.q = drills.question(id, st.correct, st.stage === 'review');
      S.shownAt = now();
      S.verdict = null;
      S.peeked = false;
      S.draft = '';
      S.showRich = false;
      S.exIdx = 0;
    },

    /* The third button reveals without judging — that is what makes it "See
       answer" rather than "Don't know". If the learner then moves on without
       choosing, next() counts it as not known. */
    grade: function (button) {
      if (!S || S.mode !== 'study' || S.revealed || S.readonly) return;
      S.pending = button === 'reveal' ? null : button;
      S.revealed = true;
      S.peeked = false;
      persist();
    },

    /* "记错了": downgrade the answer just given. */
    regret: function () {
      if (!S || S.mode !== 'study' || S.readonly || !S.revealed) return;
      S.pending = 'unknown';
      persist();
    },

    next: function () {
      if (!S || S.mode !== 'study') return;
      if (S.readonly) {
        S.readonly = false;
        S.prevId = null;
        S.revealed = false;
        S.pending = null;
        this.refreshQuestion();
        persist();
        return;
      }
      /* Grammar cards have no word id and no grade. Moving on just advances
         the grammar counter; the group ends when both lists are empty. */
      if (!S.queue.length) {
        if (S.grammar && S.gpos < S.grammar.length) {
          S.gpos += 1;
          S.verdict = null;
          S.draft = '';
          if (S.gpos >= S.grammar.length) bank();
          this.refreshQuestion();
          persist();
        }
        return;
      }
      var id = S.queue[0];
      if (!id) return;
      var ms = now() - (S.shownAt || now());
      var button = S.pending || 'unknown';
      var outcome = applyGrade(id, button, ms);
      S.history.push(id);
      if (S.history.length > MAX_HISTORY) S.history.shift();
      S.revealed = false;
      S.pending = null;
      S.verdict = null;
      pruneQueue();
      if (!S.queue.length) {
        bank();
        this.refreshQuestion();
        persist();
        return;
      }
      this.refreshQuestion();
      persist();
    },

    /* Step back through already-graded cards. Never re-grades anything. */
    prev: function () {
      if (!S || S.mode !== 'study') return false;
      if (!S.history.length) return false;
      S.prevId = S.history.pop();
      S.readonly = true;
      S.revealed = false;
      S.pending = null;
      S.q = null;
      persist();
      return true;
    },

    /* Del: retire the word. It must leave the queue immediately, otherwise a
       "know" answer could never satisfy the three graduate conditions and the
       session could not end. */
    markKnown: function () {
      if (!S || S.mode !== 'study') return;
      var id = currentId();
      if (!id) return;
      sched.markKnown(id);
      removeFromQueue(id);
      if (S.retired.indexOf(id) < 0) S.retired.push(id);
      var h = S.history.indexOf(id);
      if (h >= 0) S.history.splice(h, 1);
      if (S.prevId === id) {
        S.prevId = null;
        S.readonly = false;
      }
      S.revealed = false;
      S.pending = null;
      FV.toast('Marked as known — no longer scheduled');
      if (!S.queue.length) bank();
      this.refreshQuestion();
      persist();
    },

    unmarkKnown: function (id) {
      sched.unmarkKnown(id);
      persist();
    },

    star: function () {
      if (!S) return;
      var id = currentId();
      if (!id) return;
      var st = store.word(id);
      st.starred = !st.starred;
      store.save();
    },

    /* Pull-down lookup: only after this card has been answered. "See answer"
       counts as answered; merely peeking at the mask does not. */
    canLookup: function () {
      if (!S || S.mode !== 'study' || S.readonly) return false;
      if (S.q && S.q.type === 'grammar') return false;
      return !!(S.revealed || S.verdict);
    },

    /* The current grammar question, if the word queue is finished. */
    grammarQuestion: function () {
      if (!S || S.mode !== 'study' || S.readonly || S.queue.length) return null;
      if (!S.grammar || S.gpos >= S.grammar.length) return null;
      return S.grammar[S.gpos];
    },

    /* True when the group is finished and the end-of-group screen is due. */
    atGroupEnd: function () {
      return !!S && S.mode === 'study' && !S.readonly && !S.queue.length &&
        (!S.grammar || S.gpos >= S.grammar.length);
    },

    quit: function () {
      if (!S) return;
      bank();
      S = null;
      store.state.session = null;
      store.save();
    },

    /* ------------------------------------------------------- spelling */

    startSpell: function (ids, mode, opts) {
      opts = opts || {};
      if (!ids || !ids.length) return null;
      var scope = store.state.settings.spellScope;
      var list = ids.slice();
      if (scope === 'wrong') {
        var wrong = list.filter(function (id) {
          return store.peek(id).wrong > 0;
        });
        if (wrong.length) list = wrong;
      }
      bank();
      var owner = opts.owner || null;
      if (owner) owner.startedAt = 0; // paused; resumed with a fresh clock
      S = {
        mode: mode || 'spell',
        queue: FV.shuffle(list),
        pos: 0,
        /* total is fixed for the round. A wrong word goes to the back of the
           queue, but the denominator must not grow — that made a 20-word
           round read "17 / 23" and told the learner nothing useful. */
        total: list.length,
        solved: {},
        solvedCount: 0,
        misses: {},
        missTotal: 0,
        done: false,
        verdict: null,
        hint: false,
        draft: '',
        owner: owner,
        resume: !!opts.resume,
        startedAt: now()
      };
      persist();
      return S;
    },

    spellTarget: function () {
      if (!S || (S.mode !== 'spell' && S.mode !== 'dictate')) return null;
      return S.queue[S.pos] || null;
    },

    spellCheck: function (input) {
      if (!S || (S.mode !== 'spell' && S.mode !== 'dictate')) return null;
      var id = this.spellTarget();
      if (!id) return null;
      var w = store.entry(id);
      var s = store.state.settings;
      var r = sched.checkSpelling(input, w, {
        withArticle: s.spellWithArticle && S.mode === 'spell',
        strictAccent: s.strictAccent
      });
      S.draft = input;
      S.verdict = r;
      var st = store.word(id);
      if (r.ok) {
        if (r.accentOnly) st.accentMiss = (st.accentMiss || 0) + 1;
        st.wrong = 0;
        if (!S.solved[id]) {
          S.solved[id] = 1;
          S.solvedCount = (S.solvedCount || 0) + 1;
        }
      } else {
        st.wrong = (st.wrong || 0) + 1;
        S.misses[id] = (S.misses[id] || 0) + 1;
        S.missTotal = (S.missTotal || 0) + 1;
      }
      store.save();
      persist();
      return r;
    },

    spellHint: function () {
      if (!S) return;
      S.hint = !S.hint;
      persist();
    },

    spellNext: function () {
      if (!S || (S.mode !== 'spell' && S.mode !== 'dictate')) return;
      var id = this.spellTarget();
      var v = S.verdict;
      if (id && v && v.accentOnly) {
        /* An accent slip pulls the next review closer, but only for a word
           that is actually in the review queue. */
        var st = store.peek(id);
        if (st.stage === 'review') {
          st.due = Math.min(st.due || 0, now() + FV.DAY);
          store.save();
        }
      }
      /* A misspelt word is not skipped: it goes to the back of this round and
         comes up again. The round only ends when every word is spelled right,
         which is the behaviour the original product has. */
      if (id && v && !v.ok) {
        if (S.queue[S.queue.length - 1] !== id) {
          S.queue.push(id);
          S.retries = (S.retries || 0) + 1;
          FV.toast('Back of the round — spell it again', 2000);
        }
      }
      S.pos += 1;
      S.verdict = null;
      S.hint = false;
      S.draft = '';
      if (S.pos >= S.queue.length) {
        this.finishSpell();
        return;
      }
      persist();
    },

    finishSpell: function () {
      var owner = S.owner;
      var resume = S.resume;
      var missTotal = S.missTotal || 0;
      bank();
      if (resume && owner) {
        S = owner;
        S.startedAt = now();
        if (missTotal) {
          FV.toast('Spelling finished — ' + missTotal + ' miss' + (missTotal === 1 ? '' : 'es'), 2800);
        }
        this.refreshQuestion();
        persist();
        return;
      }
      /* Keep the finished round in memory for the summary screen, but do not
         save it: a completed spelling test is not a round to resume. */
      S.done = true;
      S.mode = 'spellDone';
      store.state.session = null;
      store.save();
    },

    /* ---------------------------------------------------------- drills */

    startDrill: function (kind, ids) {
      var s = null;
      if (kind === 'gender') s = drills.newGender(store.state.bookId, 20);
      else if (kind === 'conj') s = drills.newConj(store.state.bookId, 20);
      else if (kind === 'falsefriend') s = drills.newFalseFriends(store.state.bookId, 20);
      else if (kind === 'quiz') s = drills.newQuiz(ids, 20);
      if (!s) return null;
      bank();
      S = s;
      S.startedAt = now();
      S.q = null;
      this.drillNext(true);
      persist();
      return S;
    },

    drillNext: function (first) {
      if (!S) return;
      if (!first) S.pos += 1;
      S.verdict = null;
      S.draft = '';
      if (S.pos >= S.queue.length) {
        S.done = true;
        bank();
        persist();
        return;
      }
      var item = S.queue[S.pos];
      if (S.mode === 'conj') {
        S.q = drills.buildConj(item.id, item.tense, item.person);
      } else if (S.mode === 'gender') {
        S.q = drills.buildGender(item);
      } else if (S.mode === 'falsefriend') {
        S.q = drills.buildFalseFriend(item) || drills.buildListen(item);
      } else if (S.mode === 'quiz') {
        S.q = item;
      }
      persist();
    },

    drillAnswer: function (input) {
      return this.answer(input);
    },

    /* One answer path for every question type, in study and drill modes.
       In a study session the verdict becomes the grade for this round, so a
       wrong conjugation counts as "vague" rather than "don't know" — a form
       slip is not the same as not knowing the word. */
    answer: function (input) {
      if (!S || !S.q || S.verdict) return null;
      var r = drills.check(S.q, input);
      r.picked = input;
      S.verdict = r;
      S.draft = input;
      /* Grammar is a separate, unscheduled list inside the review session. */
      if (S.q.type === 'grammar') {
        if (r.ok) S.grammarCorrect = (S.grammarCorrect || 0) + 1;
        persist();
        return r;
      }
      if (S.mode === 'study') {
        S.revealed = true;
        var formTask = S.q.type === 'conj' || S.q.type === 'form';
        S.pending = r.ok ? 'know' : formTask ? 'fuzzy' : 'unknown';
      } else if (r.ok) {
        S.correct += 1;
      }
      persist();
      return r;
    },

    /* --------------------------------------------------------- resume */

    resume: function () {
      var saved = store.state.session;
      if (!saved || !saved.mode) return null;
      S = saved;
      if (dropMissing()) pruneQueue();
      if (!S.startedAt) S.startedAt = now();
      if (S.mode === 'study') this.refreshQuestion();
      return S;
    },

    hasSaved: function () {
      var saved = store.state.session;
      return !!(saved && saved.mode && (saved.queue || []).length);
    },

    clearSaved: function () {
      S = null;
      store.state.session = null;
      store.save();
    },

    /* Words a drill or spell round can be built from. */
    todayIds: function () {
      var plan = sched.plan(store.state.bookId);
      return plan.reviews.concat(plan.news);
    },

    persist: persist,
    bank: bank
  };

  FV.session = api;
})();
