/* Spaced repetition scheduler.

   The v1 report claimed the original product's parameters were unrecoverable.
   They are not: its public FAQ states that a new word is reviewed the next
   day, that intervals depend on the score and the previous gap, and that a
   word counts as mastered once the computed interval exceeds 100 days. This
   module follows those published rules. What is still a design decision here
   is the exact multiplier table — the FAQ does not publish it — so it is
   marked as such below.

   Grades: the three on-screen answers map onto a six-point A–F scale using
   response time, which is what the original's review scoring does. */
(function () {
  'use strict';

  var FV = window.FV;
  var DAY = FV.DAY;
  var store = FV.store;

  /* Interval table for the very first review, whose gap is 1 day.
     Published behaviour: the second review usually lands on day 7–10. */
  var FIRST_GAP = { A: 7, B: 5, C: 3, D: 2, F: 1 };

  var EASE_DELTA = { A: 0.15, B: 0.05, C: -0.05, D: -0.15, F: -0.25 };
  var EASE_MIN = 1.3;
  var EASE_MAX = 3.0;

  /* Published mastery threshold. */
  var MASTERY_DAYS = 100;

  function cfg() {
    return store.state.settings;
  }

  /* Button + response time -> A–F. */
  function gradeOf(button, ms) {
    var t = Number(ms) || 0;
    if (button === 'know') return t < 4000 ? 'A' : 'B';
    if (button === 'fuzzy') return t < 6000 ? 'C' : 'D';
    return 'F';
  }

  function nextInterval(prev, g, ease) {
    if (prev <= 1) return FIRST_GAP[g];
    if (g === 'A') return Math.max(prev + 1, Math.round(prev * ease * 1.05));
    if (g === 'B') return Math.max(prev + 1, Math.round(prev * ease * 0.85));
    if (g === 'C') return Math.max(prev + 1, Math.round(prev * 1.4));
    if (g === 'D') return Math.max(prev + 1, Math.round(prev * 1.1));
    return 1;
  }

  function graduate(st) {
    st.stage = 'review';
    st.correct = 0;
    st.reps = 0;
    st.interval = Math.max(1, cfg().firstReviewDays);
    st.due = Date.now() + st.interval * DAY;
  }

  /* button: 'know' | 'fuzzy' | 'unknown'; ms: time on the card.
     Returns { graduated, wasReview, stage, grade }. */
  function grade(id, button, ms) {
    var st = store.word(id);
    var wasReview = st.stage === 'review';
    var wasLearning = st.stage === 'learning' || st.stage === 'new';

    /* Already out of the system: do nothing, and do not inflate the stats. */
    if (st.stage === 'known' || st.stage === 'done') {
      return { graduated: false, wasReview: wasReview, stage: st.stage, grade: '-', ignored: true };
    }

    var g = gradeOf(button, ms);
    st.lastSeen = Date.now();
    if (st.stage === 'new') st.stage = 'learning';

    if (wasLearning) {
      /* Learning rounds: "模糊" is a correct answer reached slowly, so it
         advances the counter. Only a wrong answer clears it. */
      if (g === 'F') {
        st.correct = 0;
      } else {
        st.correct += 1;
        if (st.correct >= store.targetCorrect()) graduate(st);
      }
    } else {
      st.reps += 1;
      st.ease = Math.min(EASE_MAX, Math.max(EASE_MIN, +(st.ease + EASE_DELTA[g]).toFixed(2)));
      if (g === 'F') {
        /* Published behaviour: a very low score sends the word back to
           unlearned, where it has to be learned again. */
        st.lapses += 1;
        st.stage = 'learning';
        st.correct = 0;
        st.interval = 0;
        st.due = Date.now() + DAY;
      } else {
        st.interval = nextInterval(st.interval, g, st.ease);
        if (st.interval > MASTERY_DAYS) {
          st.stage = 'done';
          st.due = 0;
        } else {
          st.due = Date.now() + st.interval * DAY;
        }
      }
    }

    var t = store.today();
    t.total += 1;
    if (g !== 'F') t.correct += 1;
    store.touchStreak();
    store.save();

    return {
      graduated: st.stage === 'review' && wasLearning,
      wasReview: wasReview,
      stage: st.stage,
      grade: g
    };
  }

  function markKnown(id) {
    var st = store.word(id);
    st.prevStage = st.stage === 'known' ? st.prevStage || 'new' : st.stage;
    st.stage = 'known';
    st.due = 0;
    store.save();
  }

  function unmarkKnown(id) {
    var st = store.word(id);
    if (st.stage !== 'known') return;
    var back = st.prevStage && st.prevStage !== 'known' ? st.prevStage : 'new';
    st.stage = back === 'done' ? 'review' : back;
    st.correct = 0;
    st.due = st.stage === 'review' ? Date.now() + DAY : 0;
    store.save();
  }

  /* 词级重学: back to unlearned, progress wiped. */
  function relearn(id) {
    var st = store.word(id);
    st.stage = 'new';
    st.correct = 0;
    st.ease = 2.5;
    st.interval = 0;
    st.due = 0;
    st.reps = 0;
    st.lapses = 0;
    st.wrong = 0;
    store.save();
  }

  function dueReviews(ids, now) {
    now = now === undefined ? Date.now() : now;
    return ids
      .filter(function (id) {
        var st = store.peek(id);
        return st.stage === 'review' && st.due <= now;
      })
      .sort(function (a, b) {
        return store.peek(a).due - store.peek(b).due;
      });
  }

  function newQueue(ids, limit) {
    var now = Date.now();
    var learning = [];
    var fresh = [];
    ids.forEach(function (id) {
      var st = store.peek(id);
      if (st.stage === 'learning' && st.due > now) return;
      if (st.stage === 'learning') learning.push(id);
      else if (st.stage === 'new') fresh.push(id);
    });
    return learning.concat(fresh).slice(0, Math.max(0, limit));
  }

  /* The plan: what is due, and what is available.

     dailyNew is a target, not a wall. A group is groupSize words; when a group
     is finished the learner starts the next one. Only the book running out of
     unlearned words stops this. `newsTarget` is what is left of today's
     target, for display; `news` is everything that can be started. */
  function plan(bookId) {
    var ids = store.wordsOf(bookId);
    var now = Date.now();
    var t = store.today();
    var c = cfg();
    var due = dueReviews(ids, now);
    var cap = c.dailyReviewCap > 0 ? c.dailyReviewCap : 0;
    var reviews = cap ? due.slice(0, cap) : due;
    var news = newQueue(ids, 1e6);
    return {
      reviews: reviews,
      news: news,
      total: reviews.length + news.length,
      dueTotal: due.length,
      heldBack: cap ? Math.max(0, due.length - cap) : 0,
      newsTarget: Math.max(0, c.dailyNew - (t.new || 0)),
      newAvailable: news.length
    };
  }

  function counts(bookId) {
    var ids = store.wordsOf(bookId);
    var out = { total: ids.length, new: 0, learning: 0, review: 0, done: 0, known: 0, due: 0, starred: 0 };
    var now = Date.now();
    ids.forEach(function (id) {
      var st = store.peek(id);
      if (out[st.stage] !== undefined) out[st.stage] += 1;
      if (st.stage === 'review' && st.due <= now) out.due += 1;
      if (st.starred) out.starred += 1;
    });
    return out;
  }

  /* Overdue words belong to today, not to a bucket in the past — v1 dropped
     them, which made a backlog look like zero. */
  function forecast(bookId, days) {
    var ids = store.wordsOf(bookId);
    var buckets = [];
    var base = new Date();
    base.setHours(0, 0, 0, 0);
    var startKey = FV.todayKey(base.getTime());
    for (var i = 0; i < days; i++) {
      buckets.push({ date: FV.todayKey(base.getTime() + i * DAY), count: 0, overdue: 0 });
    }
    ids.forEach(function (id) {
      var st = store.peek(id);
      if (st.stage !== 'review' || !st.due) return;
      var k = FV.todayKey(st.due);
      if (k < startKey) {
        buckets[0].count += 1;
        buckets[0].overdue += 1;
        return;
      }
      for (var j = 0; j < buckets.length; j++) {
        if (buckets[j].date === k) {
          buckets[j].count += 1;
          return;
        }
      }
    });
    return buckets;
  }

  /* ------------------------------------------------- answer checking */

  function stripAccents(s) {
    return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }

  function normalize(s) {
    return String(s == null ? '' : s)
      .toLowerCase()
      .replace(/[\u2019\u2018`]/g, "'")
      .replace(/\s+/g, ' ')
      .trim();
  }

  /* "suis parti(e)" -> ["suis parti", "suis partie"] */
  function expandVariants(form) {
    var out = [String(form)];
    var re = /\(([^)]*)\)/;
    for (var guard = 0; guard < 8; guard++) {
      var next = [];
      var changed = false;
      out.forEach(function (f) {
        var m = re.exec(f);
        if (!m) {
          next.push(f);
          return;
        }
        changed = true;
        next.push(f.replace(re, ''));
        next.push(f.replace(re, m[1]));
      });
      out = next;
      if (!changed) break;
    }
    return out;
  }

  /* Returns { ok, accentOnly, expected, articleMissing } */
  function checkSpelling(input, entry, opts) {
    opts = opts || {};
    var got = normalize(input);

    var bare = entry.fr;
    var withArt = entry.article
      ? entry.article + (entry.article.slice(-1) === "'" ? '' : ' ') + entry.fr
      : entry.fr;

    var wantArticle = opts.withArticle && !!entry.article;
    var expected = wantArticle ? withArt : bare;
    var candidates = wantArticle ? [withArt] : [bare, withArt];

    /* An empty submit is a legitimate "I don't know" — it reveals the answer
       instead of being rejected. The caller records it as a miss. */
    if (!got) return { ok: false, accentOnly: false, expected: expected, empty: true, articleMissing: false };

    var result = { ok: false, accentOnly: false, expected: expected, articleMissing: false };

    for (var i = 0; i < candidates.length; i++) {
      var exp = normalize(candidates[i]);
      if (got === exp) {
        result.ok = true;
        result.expected = candidates[i];
        return result;
      }
    }
    /* Accent tolerance is a setting, not a default: the lenient branch used to
       run even in strict mode, so a missing accent was silently accepted. */
    if (!opts.strictAccent) {
      for (var j = 0; j < candidates.length; j++) {
        var exp2 = normalize(candidates[j]);
        if (stripAccents(got) === stripAccents(exp2)) {
          result.ok = true;
          result.accentOnly = true;
          result.expected = candidates[j];
          return result;
        }
      }
    }
    /* Right word, missing article: tell the learner instead of just failing. */
    if (wantArticle && normalize(bare) === got) {
      result.articleMissing = true;
    }
    return result;
  }

  /* Conjugation / form answers, with the (e)(s) agreement markers expanded.
     The stored forms exclude the subject pronoun, but a learner will naturally
     type "je me lève", so a leading subject pronoun is accepted and stripped. */
  var SUBJECT = /^(je\s|j['’]|tu\s|il\s|elle\s|on\s|nous\s|vous\s|ils\s|elles\s)/i;

  function checkForm(input, expected) {
    var raw = normalize(input);
    if (!raw) return { ok: false, accentOnly: false, expected: expected };
    var variants = expandVariants(expected);
    var tries = [raw, normalize(raw.replace(SUBJECT, ''))];
    for (var k = 0; k < tries.length; k++) {
      var got = tries[k];
      if (!got) continue;
      for (var i = 0; i < variants.length; i++) {
        if (normalize(variants[i]) === got) return { ok: true, accentOnly: false, expected: expected };
      }
      for (var j = 0; j < variants.length; j++) {
        if (stripAccents(normalize(variants[j])) === stripAccents(got)) {
          return { ok: true, accentOnly: true, expected: expected };
        }
      }
    }
    return { ok: false, accentOnly: false, expected: expected };
  }

  FV.sched = {
    grade: grade,
    gradeOf: gradeOf,
    markKnown: markKnown,
    unmarkKnown: unmarkKnown,
    relearn: relearn,
    dueReviews: dueReviews,
    newQueue: newQueue,
    plan: plan,
    counts: counts,
    forecast: forecast,
    checkSpelling: checkSpelling,
    checkForm: checkForm,
    expandVariants: expandVariants,
    normalize: normalize,
    stripAccents: stripAccents,
    MASTERY_DAYS: MASTERY_DAYS
  };
})();
