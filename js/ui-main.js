/* Home, books, word list, notebook and stats. */
(function () {
  'use strict';

  var FV = window.FV;
  var store = FV.store;
  var sched = FV.sched;
  var esc = FV.esc;
  var ICON = FV.ICON;

  var VIEWS = (FV.views = FV.views || {});
  var ACTIONS = (FV.actions = FV.actions || {});

  var STAGE_LABEL = {
    new: 'Not started',
    learning: 'Learning',
    review: 'Reviewing',
    done: 'Mastered',
    known: 'Marked known'
  };

  function pct(a, b) {
    return b ? Math.round((a / b) * 100) : 0;
  }

  function bookName(id) {
    var b = store.book(id);
    return b ? b.name : '—';
  }

  function unitLabel() {
    var s = store.state;
    var total = store.unitCount(s.bookId);
    if (!total) return '';
    if (s.unitFrom === 1 && !s.unitTo) return 'All ' + total + ' units';
    return 'Units ' + s.unitFrom + '–' + (s.unitTo || total) + ' of ' + total;
  }

  /* --------------------------------------------------------------- home

     One module, the way the original product works: today's words, one
     button. Question types live inside the learning rounds — they are not
     separate things to practise. */
  VIEWS.home = function () {
    var s = store.state;
    var plan = sched.plan(s.bookId);
    var counts = sched.counts(s.bookId);
    var t = store.today();
    var streak = s.streak.count || 0;
    var fc = sched.forecast(s.bookId, 7);
    var max = Math.max(1, Math.max.apply(null, fc.map(function (b) { return b.count; })));
    var saved = FV.session.hasSaved();
    var target = s.settings.dailyNew;
    var doneNew = t.new || 0;

    var html = '<div class="page today">';
    html +=
      '<div class="hero">' +
      '<div><h1>Today</h1><p class="sub">' + esc(bookName(s.bookId)) + ' · ' + esc(unitLabel()) + '</p></div>' +
      '<div class="streak" title="Consecutive days">' + ICON.flame + '<b>' + streak + '</b><span>days</span></div>' +
      '</div>';

    if (saved) {
      html +=
        '<div class="card resume">' +
        '<p><b>You have a round in progress.</b></p>' +
        '<div class="row gap"><button class="btn primary" data-act="resumeSession">Resume</button>' +
        '<button class="btn ghost" data-act="dropSession">Discard</button></div>' +
        '</div>';
    }

    /* The learning module. dailyNew is a target, not a wall: a group is
       groupSize words, and you start the next one when this one ends. */
    var groupSize = s.settings.groupSize;
    var canLearn = plan.newAvailable > 0;
    var canReview = plan.reviews.length > 0;
    html += '<div class="card learncard">';
    if (canLearn) {
      html += '<button class="btn primary xl" data-act="startStudy">' + ICON.play +
        ' Learn ' + Math.min(groupSize, plan.newAvailable) + ' new words</button>';
    }
    if (canReview) {
      html += '<button class="btn ' + (canLearn ? '' : 'primary') + ' xl" data-act="startReview">' +
        'Review ' + plan.reviews.length + ' due</button>';
    }
    if (!canLearn && !canReview) {
      html += '<button class="btn" data-go="books">Every word in this book is started — change book</button>';
    }
    var met = doneNew >= target;
    html +=
      '<div class="plan-foot">' +
      '<span>Group size ' + groupSize + ' · today ' + doneNew + ' new' +
      (met ? ' · target ' + target + ' met' : ' · target ' + target) + '</span>' +
      (canLearn ? '<span>' + plan.newAvailable + ' new words left in this book</span>' : '') +
      (plan.heldBack ? '<span>' + plan.heldBack + ' reviews held back by your daily cap</span>' : '') +
      '</div>';
    html += '</div>';

    /* The dictionary is reference material, deliberately outside the loop.
       One line on Today is enough to make it discoverable. */
    if (FV.dict) {
      var dc = FV.dict.count();
      html +=
        '<div class="card dict-promo">' +
        '<h3>Grammar dictionary</h3>' +
        '<p class="note">' + dc.functionWords + ' function words · ' + dc.pairs +
        ' contrast pairs · ' + dc.notes + ' word patterns. Reference cards, not scheduled.</p>' +
        '<button class="btn sm" data-go="dictionary">Open dictionary</button>' +
        '</div>';
    }

    html += '<div class="card stats-mini">' +
      '<div class="mini"><b>' + doneNew + '</b><span>learned today</span></div>' +
      '<div class="mini"><b>' + (t.review || 0) + '</b><span>reviewed today</span></div>' +
      '<div class="mini"><b>' + FV.fmtDuration(t.ms || 0) + '</b><span>time today</span></div>' +
      '</div>';

    html += '<h2>Next seven days</h2><div class="card forecast">';
    html += '<div class="bars">' + fc.map(function (b, i) {
      var h = Math.round((b.count / max) * 100);
      return (
        '<div class="bar-wrap" title="' + esc(b.date) + ': ' + b.count + '">' +
        '<div class="bar' + (i === 0 ? ' today' : '') + '" style="height:' + Math.max(4, h) + '%"></div>' +
        '<span>' + b.date.slice(5) + '</span>' +
        '<em>' + b.count + '</em>' +
        '</div>'
      );
    }).join('') + '</div>';
    if (fc[0].overdue) {
      html += '<p class="note">' + fc[0].overdue + ' of today\'s load is overdue.</p>';
    }
    html += '</div>';

    html += '<h2>This book</h2><div class="card progress-card">' +
      '<div class="pbar"><i style="width:' + pct(counts.done + counts.known, counts.total) + '%"></i></div>' +
      '<div class="prow">' +
      '<span>' + counts.total + ' words</span>' +
      '<span>' + (counts.done + counts.known) + ' mastered</span>' +
      '<span>' + counts.review + ' in review</span>' +
      '</div>' +
      '<div class="row gap"><button class="btn sm" data-go="books">Change book</button>' +
      '<button class="btn sm ghost" data-go="words">Browse words</button></div>' +
      '</div>';

    return html + '</div>';
  };

  /* Optional extras. These are not part of the learning loop — the same
     question types already turn up inside a round — so they live here, one
     line, instead of on the home screen. */
  function extraPracticeHtml() {
    return (
      '<h2>Extra practice</h2><div class="card"><p class="note">' +
      'The learning rounds already cover gender, conjugation, false friends and listening. ' +
      'These are separate drills if you want to practise one of them on its own.' +
      '</p><div class="chips">' +
      '<button class="chip" data-act="startConj">Conjugation</button>' +
      '<button class="chip" data-act="startGender">Gender</button>' +
      '<button class="chip" data-act="startFalseFriends">False friends</button>' +
      '<button class="chip" data-act="startDictate">Dictation</button>' +
      '<button class="chip" data-act="startSpellAll">Spelling</button>' +
      '<button class="chip" data-act="startQuiz">Unit quiz</button>' +
      '<button class="chip" data-act="swipe">Skim the book</button>' +
      '</div></div>'
    );
  }

  /* -------------------------------------------------------------- books */

  VIEWS.books = function () {
    var s = store.state;
    var books = store.books();
    var html = '<div class="page"><h1>Books</h1><p class="sub">Your review schedule follows the word, not the book — switching never loses progress.</p>';
    html += '<div class="list">';
    books.forEach(function (b) {
      var c = sched.counts(b.id);
      var on = b.id === s.bookId;
      html +=
        '<div class="row-item' + (on ? ' on' : '') + '">' +
        '<button class="row-main" data-act="pickBook" data-id="' + esc(b.id) + '">' +
        '<b>' + esc(b.name) + '</b>' +
        '<span>' + esc(b.desc || '') + '</span>' +
        '<span class="row-meta">' + c.total + ' words · ' + (c.done + c.known) + ' mastered · ' + c.due + ' due' +
        (b.custom ? ' · <em>imported</em>' : '') + '</span>' +
        '</button>' +
        '<div class="row-actions">' +
        '<button class="icon-btn" data-act="browseBook" data-id="' + esc(b.id) + '" title="Browse words" aria-label="Browse words">' + ICON.search + '</button>' +
        (b.custom
          ? '<button class="icon-btn" data-act="removeBook" data-id="' + esc(b.id) + '" title="Delete list" aria-label="Delete list">' + ICON.trash + '</button>'
          : '<button class="icon-btn" data-act="resetBook" data-id="' + esc(b.id) + '" title="Reset progress" aria-label="Reset progress">' + ICON.refresh + '</button>') +
        '</div></div>';
    });
    html += '</div>';

    var units = store.unitCount(s.bookId);
    if (units > 1) {
      html += '<h2>Unit range</h2><div class="card">' +
        '<p class="note">' + esc(unitLabel()) + ' — each unit is 20 words.</p>' +
        '<div class="row gap">' +
        '<label class="field"><span>From</span><input class="input" type="number" min="1" max="' + units + '" value="' + s.unitFrom + '" data-chg="unitFrom"></label>' +
        '<label class="field"><span>To</span><input class="input" type="number" min="0" max="' + units + '" value="' + (s.unitTo || units) + '" data-chg="unitTo"></label>' +
        '</div>' +
        '<div class="row gap"><button class="btn sm" data-act="unitAll">Whole book</button>' +
        '<button class="btn sm ghost" data-act="unitNext">Next unit</button></div>' +
        '</div>';
    }

    html += extraPracticeHtml();

    html += '<h2>Your own list</h2><div class="card">' +
      '<p class="note">Paste one word per line as <code>french | english | pos | gender</code>, or import a JSON file. Gender, plural, IPA and conjugations are filled in from the dictionary where possible; derived conjugations are marked as such.</p>' +
      '<textarea class="input" id="pasteList" rows="5" placeholder="la pomme | apple | n | f&#10;acheter | to buy | v"></textarea>' +
      '<input class="input" id="pasteName" placeholder="List name" value="My list">' +
      '<div class="row gap"><button class="btn primary" data-act="importPaste">Import pasted list</button>' +
      '<button class="btn" data-act="importFile">Import JSON file</button></div>' +
      '</div>';

    return html + '</div>';
  };

  /* --------------------------------------------------------- word list */

  VIEWS.words = function () {
    var p = FV.route.params || {};
    var bookId = p.bookId || store.state.bookId;
    var q = (p.q || '').toLowerCase().trim();
    var limit = FV.clamp(Number(p.limit) || 300, 50, 3000);
    var ids = store.wordsOf(bookId);
    var rows = ids.filter(function (id) {
      if (!q) return true;
      var w = store.entry(id);
      return w && (w.fr.toLowerCase().indexOf(q) >= 0 || (w.en || []).join(' ').toLowerCase().indexOf(q) >= 0);
    });
    var shown = rows.slice(0, limit);

    var html = '<div class="page"><h1>' + esc(bookName(bookId)) + '</h1>' +
      '<p class="sub">' + rows.length + ' words' + (rows.length > shown.length ? ' — showing ' + shown.length : '') + '</p>' +
      '<input class="input" id="wordFilter" placeholder="Filter by French or English" value="' + esc(p.q || '') + '" data-input-act="filterWords" data-book="' + esc(bookId) + '">' +
      '<div class="list dense">';
    shown.forEach(function (id) {
      var w = store.entry(id);
      var st = store.peek(id);
      html +=
        '<div class="row-item">' +
        '<button class="row-main" data-act="detail" data-id="' + esc(id) + '">' +
        '<b lang="fr">' + FV.headword(w) + '</b>' +
        '<span>' + esc((w.en || []).join('; ')) + '</span>' +
        '<span class="row-meta"><i class="tag ' + st.stage + '">' + STAGE_LABEL[st.stage] + '</i>' +
        (w.cefr ? ' ' + esc(w.cefr) : '') + '</span>' +
        '</button>' +
        '<div class="row-actions">' +
        '<button class="icon-btn' + (st.starred ? ' on' : '') + '" data-act="toggleStar" data-id="' + esc(id) + '" title="Notebook" aria-label="Notebook">' + (st.starred ? ICON.starOn : ICON.star) + '</button>' +
        '<button class="icon-btn" data-act="toggleKnown" data-id="' + esc(id) + '" title="Mark known" aria-label="Mark known">' + ICON.known + '</button>' +
        '</div></div>';
    });
    html += '</div>';
    if (rows.length > shown.length) {
      html += '<div class="row gap" style="justify-content:center;margin-top:12px">' +
        '<button class="btn sm" data-act="moreWords" data-book="' + esc(bookId) + '" data-q="' + esc(p.q || '') + '" data-limit="' + (limit + 300) + '">' +
        'Show ' + Math.min(300, rows.length - shown.length) + ' more</button></div>';
    }
    html += '</div>';
    return html;
  };

  /* ---------------------------------------------------------- notebook */

  var TABS = [
    { id: 'starred', name: 'Notebook' },
    { id: 'wrong', name: 'Mistakes' },
    { id: 'sentences', name: 'Sentences' },
    { id: 'notes', name: 'Notes' },
    { id: 'known', name: 'Known' },
    { id: 'all', name: 'All learned' }
  ];

  function notebookIds(tab) {
    var out = [];
    Object.keys(store.state.words).forEach(function (id) {
      var st = store.state.words[id];
      if (!store.entry(id)) return;
      if (tab === 'starred' && st.starred) out.push(id);
      else if (tab === 'wrong' && (st.wrong > 0 || st.lapses > 0)) out.push(id);
      else if (tab === 'notes' && st.note) out.push(id);
      else if (tab === 'known' && st.stage === 'known') out.push(id);
      else if (tab === 'all' && st.stage !== 'new') out.push(id);
    });
    return out;
  }

  VIEWS.notebook = function () {
    var tab = (FV.route.params && FV.route.params.tab) || 'starred';
    var html = '<div class="page"><h1>Notebook</h1>';
    html += '<div class="tabs">' + TABS.map(function (t) {
      var n = t.id === 'sentences' ? Object.keys(store.state.sentences).length : notebookIds(t.id).length;
      return '<button class="tab-btn' + (t.id === tab ? ' on' : '') + '" data-act="notebookTab" data-tab="' + t.id + '">' +
        esc(t.name) + '<i>' + n + '</i></button>';
    }).join('') + '</div>';

    if (tab === 'sentences') {
      var keys = Object.keys(store.state.sentences);
      if (!keys.length) html += '<p class="empty">No saved sentences yet. Save one from a word\'s examples.</p>';
      keys.forEach(function (k) {
        var s = store.state.sentences[k];
        html +=
          '<div class="card sent">' +
          '<p class="lex-fr" lang="fr">' + esc(s.fr) + '</p>' +
          (s.en ? '<p class="lex-en">' + esc(s.en) + '</p>' : '') +
          '<div class="lex-actions">' +
          '<button class="chip" data-act="speak" data-text="' + esc(s.fr) + '">' + ICON.speaker + ' Listen</button>' +
          (s.wordId ? '<button class="chip" data-act="detail" data-id="' + esc(s.wordId) + '">Word</button>' : '') +
          '<button class="chip" data-act="favSentence" data-key="' + esc(k) + '" data-fr="' + esc(s.fr) + '" data-en="' + esc(s.en) + '" data-word="' + esc(s.wordId || '') + '">' + ICON.trash + ' Remove</button>' +
          '</div></div>';
      });
      return html + '</div>';
    }

    var ids = notebookIds(tab);
    if (!ids.length) {
      html += '<p class="empty">Nothing here yet.</p>';
      return html + '</div>';
    }
    html += '<div class="row gap wrap">' +
      '<button class="btn sm" data-act="notebookSpell" data-tab="' + tab + '">Spell these</button>' +
      '<button class="btn sm" data-act="notebookDictate" data-tab="' + tab + '">Dictate these</button>' +
      (tab === 'known'
        ? '<button class="btn sm ghost" data-act="unmarkAll" data-tab="' + tab + '">Unmark all</button>'
        : '<button class="btn sm ghost" data-act="markAllKnown" data-tab="' + tab + '">Mark all known</button>') +
      '<button class="btn sm ghost" data-act="relearnAll" data-tab="' + tab + '">Reset these</button>' +
      '</div>';
    html += '<div class="list dense">';
    ids.slice(0, 400).forEach(function (id) {
      var w = store.entry(id);
      var st = store.peek(id);
      html +=
        '<div class="row-item">' +
        '<button class="row-main" data-act="detail" data-id="' + esc(id) + '">' +
        '<b lang="fr">' + FV.headword(w) + '</b>' +
        '<span>' + esc((w.en || []).join('; ')) + '</span>' +
        '<span class="row-meta"><i class="tag ' + st.stage + '">' + STAGE_LABEL[st.stage] + '</i>' +
        (st.wrong ? ' · ' + st.wrong + ' wrong' : '') +
        (st.note ? ' · note' : '') + '</span>' +
        '</button>' +
        '<div class="row-actions">' +
        '<button class="icon-btn" data-act="toggleStar" data-id="' + esc(id) + '" title="Notebook" aria-label="Notebook">' + (st.starred ? ICON.starOn : ICON.star) + '</button>' +
        '<button class="icon-btn" data-act="relearn" data-id="' + esc(id) + '" title="Reset this word" aria-label="Reset this word">' + ICON.refresh + '</button>' +
        '</div></div>';
    });
    html += '</div></div>';
    return html;
  };

  /* ------------------------------------------------------------- stats */

  function statsBody() {
    var s = store.state;
    var t = store.today();
    var fc = sched.forecast(s.bookId, 14);
    var max = Math.max(1, Math.max.apply(null, fc.map(function (b) { return b.count; })));
    var days = Object.keys(s.daily).sort().slice(-30);
    var maxDay = 1;
    days.forEach(function (d) {
      maxDay = Math.max(maxDay, (s.daily[d].new || 0) + (s.daily[d].review || 0));
    });

    var html = '';
    html += '<div class="card stats-mini">' +
      '<div class="mini"><b>' + (t.new || 0) + '</b><span>new today</span></div>' +
      '<div class="mini"><b>' + (t.review || 0) + '</b><span>reviewed today</span></div>' +
      '<div class="mini"><b>' + (t.total ? Math.round((t.correct / t.total) * 100) : 0) + '%</b><span>accuracy</span></div>' +
      '<div class="mini"><b>' + FV.fmtDuration(t.ms || 0) + '</b><span>time</span></div>' +
      '</div>';

    html += '<h2>Review load, next 14 days</h2><div class="card forecast"><div class="bars">' +
      fc.map(function (b, i) {
        return '<div class="bar-wrap" title="' + esc(b.date) + ': ' + b.count + '">' +
          '<div class="bar' + (i === 0 ? ' today' : '') + '" style="height:' + Math.max(4, Math.round((b.count / max) * 100)) + '%"></div>' +
          '<span>' + b.date.slice(8) + '</span></div>';
      }).join('') + '</div>';
    if (fc[0].overdue) html += '<p class="note">' + fc[0].overdue + ' overdue.</p>';
    html += '</div>';

    html += '<h2>Last 30 days</h2><div class="card forecast"><div class="bars">' +
      (days.length
        ? days.map(function (d) {
            var v = (s.daily[d].new || 0) + (s.daily[d].review || 0);
            return '<div class="bar-wrap" title="' + esc(d) + ': ' + v + ' words, ' + FV.fmtDuration(s.daily[d].ms || 0) + '">' +
              '<div class="bar" style="height:' + Math.max(4, Math.round((v / maxDay) * 100)) + '%"></div>' +
              '<span>' + d.slice(8) + '</span></div>';
          }).join('')
        : '<p class="empty">No history yet.</p>') +
      '</div></div>';

    html += '<h2>Books</h2><div class="list">';
    store.books().forEach(function (b) {
      var c = sched.counts(b.id);
      html +=
        '<div class="row-item"><div class="row-main static">' +
        '<b>' + esc(b.name) + '</b>' +
        '<span>' + c.total + ' words</span>' +
        '<div class="pbar"><i style="width:' + pct(c.done + c.known, c.total) + '%"></i></div>' +
        '<span class="row-meta">' + c.new + ' not started · ' + c.learning + ' learning · ' + c.review + ' reviewing · ' +
        c.done + ' mastered · ' + c.known + ' marked known</span>' +
        '</div></div>';
    });
    html += '</div>';

    var bytes = store.sizeBytes();
    html += '<h2>Storage</h2><div class="card"><p class="note">Local data: ' +
      Math.round(bytes / 1024) + ' KB of the ~5 MB browser limit' +
      (store.storageOK ? '' : ' — <b>storage is unavailable, nothing is being saved</b>') +
      '.</p></div>';

    return html;
  }

  VIEWS.stats = function () {
    return '<div class="page"><h1>Progress</h1>' + statsBody() + '</div>';
  };

  /* ------------------------------------------------------------ actions */

  function startRound(kind) {
    var S = FV.session.start(kind);
    if (!S) {
      FV.toast(kind === 'review' ? 'Nothing to review' : 'No new words left today');
      return;
    }
    FV.go('study');
  }

  ACTIONS.startStudy = function () {
    startRound('study');
  };
  ACTIONS.startReview = function () {
    startRound('review');
  };
  ACTIONS.startBoth = function () {
    startRound('both');
  };

  ACTIONS.resumeSession = function () {
    var S = FV.session.resume();
    if (!S) {
      FV.toast('That round is gone');
      return;
    }
    FV.go(S.mode === 'study' ? 'study' : S.mode);
  };

  ACTIONS.dropSession = function () {
    FV.confirm('Discard the round in progress?', function (ok) {
      if (!ok) return;
      FV.session.clearSaved();
      FV.render();
    });
  };

  ACTIONS.startListen = function () {
    var ids = FV.session.todayIds();
    if (!ids.length) ids = store.wordsOf(store.state.bookId).slice(0, 60);
    if (!FV.player.start(ids, { source: 'today', shuffle: true })) return;
    FV.go('player');
  };

  ACTIONS.startSpellAll = function () {
    var ids = store.wordsOf(store.state.bookId).filter(function (id) {
      var st = store.peek(id).stage;
      return st === 'review' || st === 'done' || st === 'learning';
    }).slice(0, 40);
    if (!ids.length) {
      FV.toast('Learn a few words first');
      return;
    }
    FV.session.startSpell(ids, 'spell', {});
    FV.go('spell');
  };

  ACTIONS.startDictate = function () {
    var ids = store.wordsOf(store.state.bookId).filter(function (id) {
      var st = store.peek(id).stage;
      return st === 'review' || st === 'done' || st === 'learning';
    }).slice(0, 40);
    if (!ids.length) {
      FV.toast('Learn a few words first');
      return;
    }
    FV.session.startSpell(ids, 'dictate', {});
    FV.go('dictate');
  };

  function drill(kind) {
    if (!FV.session.startDrill(kind)) {
      FV.toast('Nothing to practise here yet');
      return;
    }
    FV.go(kind);
  }

  ACTIONS.startConj = function () {
    drill('conj');
  };
  ACTIONS.startGender = function () {
    drill('gender');
  };
  ACTIONS.startFalseFriends = function () {
    drill('falsefriend');
  };
  ACTIONS.startQuiz = function () {
    drill('quiz');
  };
  ACTIONS.swipe = function () {
    FV.go('swipe');
  };

  ACTIONS.pickBook = function (d) {
    store.state.bookId = d.id;
    store.state.unitFrom = 1;
    store.state.unitTo = 0;
    store.save();
    FV.toast('Book switched — your review schedule is unchanged');
    FV.go('home');
  };

  ACTIONS.browseBook = function (d) {
    FV.go('words', { bookId: d.id, q: '' });
  };

  ACTIONS.resetBook = function (d) {
    FV.confirm('Reset every word in this book back to not-started? This cannot be undone.', function (ok) {
      if (!ok) return;
      store.wordsOf(d.id).forEach(function (id) {
        if (store.has(id)) sched.relearn(id);
      });
      store.save();
      FV.toast('Book reset');
      FV.render();
    }, { danger: true, ok: 'Reset' });
  };

  ACTIONS.removeBook = function (d) {
    FV.confirm('Delete this imported list and its progress?', function (ok) {
      if (!ok) return;
      store.removeBook(d.id);
      FV.render();
    }, { danger: true, ok: 'Delete' });
  };

  ACTIONS.unitAll = function () {
    store.state.unitFrom = 1;
    store.state.unitTo = 0;
    store.save();
    FV.render();
  };

  ACTIONS.unitNext = function () {
    var total = store.unitCount(store.state.bookId);
    var cur = store.state.unitTo || store.state.unitFrom;
    if (cur >= total) {
      FV.toast('Already at the last unit');
      return;
    }
    store.state.unitFrom = cur + 1;
    store.state.unitTo = cur + 1;
    store.save();
    FV.render();
  };

  ACTIONS.filterWords = function (d, el) {
    var pos = el.selectionStart;
    FV.go('words', { bookId: d.book, q: el.value, limit: 300 });
    var again = document.getElementById('wordFilter');
    if (again) {
      again.focus();
      try {
        again.setSelectionRange(pos, pos);
      } catch (e) {}
    }
  };

  ACTIONS.moreWords = function (d) {
    FV.go('words', { bookId: d.book, q: d.q, limit: Number(d.limit) || 600 });
    window.scrollTo(0, document.body.scrollHeight);
  };

  ACTIONS.toggleStar = function (d) {
    var st = store.word(d.id);
    st.starred = !st.starred;
    store.save();
    FV.render();
  };

  ACTIONS.toggleKnown = function (d) {
    var st = store.peek(d.id);
    if (st.stage === 'known') sched.unmarkKnown(d.id);
    else sched.markKnown(d.id);
    FV.render();
  };

  ACTIONS.notebookTab = function (d) {
    FV.go('notebook', { tab: d.tab });
  };

  function tabIds(tab) {
    return notebookIds(tab);
  }

  ACTIONS.notebookSpell = function (d) {
    var ids = tabIds(d.tab).slice(0, 40);
    if (!ids.length) return;
    FV.session.startSpell(ids, 'spell', {});
    FV.go('spell');
  };

  ACTIONS.notebookDictate = function (d) {
    var ids = tabIds(d.tab).slice(0, 40);
    if (!ids.length) return;
    FV.session.startSpell(ids, 'dictate', {});
    FV.go('dictate');
  };

  ACTIONS.markAllKnown = function (d) {
    var ids = tabIds(d.tab);
    FV.confirm('Mark ' + ids.length + ' words as known? They stop being scheduled.', function (ok) {
      if (!ok) return;
      ids.forEach(function (id) {
        sched.markKnown(id);
      });
      FV.render();
    });
  };

  ACTIONS.unmarkAll = function (d) {
    var ids = tabIds(d.tab);
    FV.confirm('Put ' + ids.length + ' words back into the schedule?', function (ok) {
      if (!ok) return;
      ids.forEach(function (id) {
        sched.unmarkKnown(id);
      });
      FV.render();
    });
  };

  ACTIONS.relearnAll = function (d) {
    var ids = tabIds(d.tab);
    FV.confirm('Reset ' + ids.length + ' words to not-started?', function (ok) {
      if (!ok) return;
      ids.forEach(function (id) {
        sched.relearn(id);
      });
      FV.render();
    }, { danger: true, ok: 'Reset' });
  };

  ACTIONS.relearn = function (d) {
    sched.relearn(d.id);
    FV.toast('Reset to not-started');
    FV.render();
  };

  ACTIONS.importPaste = function () {
    var text = (document.getElementById('pasteList') || {}).value || '';
    var name = (document.getElementById('pasteName') || {}).value || 'My list';
    try {
      var r = store.importLines(name, text);
      FV.toast('Imported ' + r.count + ' words');
      FV.go('words', { bookId: r.id, q: '' });
    } catch (e) {
      FV.toast(e.message);
    }
  };

  ACTIONS.importFile = function () {
    var input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.onchange = function () {
      var f = input.files && input.files[0];
      if (!f) return;
      var reader = new FileReader();
      reader.onload = function () {
        try {
          var payload = JSON.parse(String(reader.result));
          var name = (document.getElementById('pasteName') || {}).value || f.name.replace(/\.json$/i, '');
          var r = store.importBook(name, payload);
          FV.toast('Imported ' + r.count + ' words');
          FV.go('words', { bookId: r.id, q: '' });
        } catch (e) {
          FV.toast(e.message || 'Could not read that file');
        }
      };
      reader.readAsText(f);
    };
    input.click();
  };

  FV.uiMain = { notebookIds: notebookIds, STAGE_LABEL: STAGE_LABEL, unitLabel: unitLabel, statsBody: statsBody };
})();
