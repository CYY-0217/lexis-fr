/* Study, review, group end, spelling, dictation and drill screens.

   Interaction rules, taken from the interface evidence and from the v1 audit:
   - the third button is "See answer", not "Don't know": it reveals without
     judging, and "I got it wrong" downgrades afterwards
   - tapping the mask peeks without committing to a grade (v1 forced a wrong
     answer here, which made its own hint text a lie)
   - the progress dots sit against the word, not on their own row
   - the study screen is immersive: the tab bar is hidden
   - a typed answer survives a re-render */
(function () {
  'use strict';

  var FV = window.FV;
  var store = FV.store;
  var sched = FV.sched;
  var esc = FV.esc;
  var ICON = FV.ICON;

  var VIEWS = (FV.views = FV.views || {});
  var ACTIONS = (FV.actions = FV.actions || {});

  var MC = { listen: 1, gender: 1, falsefriend: 1, quiz: 1, grammar: 1 };
  var TYPED = { conj: 1, form: 1 };

  /* ------------------------------------------------------------ helpers */

  function currentWord(S) {
    var id = S.readonly && S.prevId ? S.prevId : S.queue[0];
    return id ? store.entry(id) : null;
  }

  function stateOf(id) {
    return store.peek(id);
  }

  function isMC(q) {
    return !!(q && MC[q.type]);
  }

  function isTyped(q) {
    return !!(q && TYPED[q.type]);
  }

  function needsJudgement(q) {
    return !q || q.type === 'meaning' || q.type === 'reverse';
  }

  /* ---------------------------------------------------------- fragments */

  function topbar(S, id, st) {
    /* Marked-known words leave the queue but still count as handled in this
       group; otherwise a 20-word group ends at "9 / 20" and looks broken. */
    var done = Math.min(
      S.finished.length + S.retired.length + (S.queue.length ? 1 : 0),
      S.total
    );
    return (
      '<div class="lnav">' +
      '<button class="icon-btn" data-act="quit" title="Back (Esc)" aria-label="Back">' + ICON.back + '</button>' +
      '<span class="lnav-count">' + done + ' / ' + S.total + '</span>' +
      '<div class="lnav-right">' +
      '<button class="icon-btn" data-act="prevWord" title="Previous word (Alt+Space)" aria-label="Previous word">' + ICON.prev + '</button>' +
      '<button class="icon-btn' + (st.starred ? ' on' : '') + '" data-act="star" title="Add to notebook (C)" aria-label="Add to notebook">' +
      (st.starred ? ICON.starOn : ICON.star) +
      '</button>' +
      '<button class="icon-btn" data-act="spellNow" title="Practise spelling (F)" aria-label="Practise spelling">' + ICON.spell + '</button>' +
      '<button class="icon-btn" data-act="markKnown" title="Mark as known (Del)" aria-label="Mark as known">' + ICON.known + '</button>' +
      '<button class="icon-btn" data-act="detail" data-id="' + esc(id) + '" title="Details" aria-label="Details">' + ICON.more + '</button>' +
      '</div></div>'
    );
  }

  /* The dots show how many in a row are done. "Know" previews one more on the
     reveal screen, so pressing it gives immediate feedback; "regret" takes it
     back. This is display only — the schedule is written once, on Next. */
  function levels(st, bonus) {
    var n = store.targetCorrect();
    var filled = Math.min(n, (st.correct || 0) + (bonus || 0));
    var out = '<span class="llevels" title="' + n + ' correct in a row finishes this word">';
    for (var i = 0; i < n; i++) out += '<i' + (i < filled ? ' class="on"' : '') + '></i>';
    return out + '</span>';
  }

  function previewBonus(S, st) {
    if (!S || S.mode !== 'study' || !S.revealed || S.readonly) return 0;
    if (S.pending !== 'know') return 0;
    if (st.stage === 'review' || st.stage === 'done' || st.stage === 'known') return 0;
    return 1;
  }

  function phonetic(w) {
    return w.ipa ? '<div class="lphonetic" lang="fr">/' + esc(w.ipa) + '/</div>' : '';
  }

  function speaker(text, big) {
    return (
      '<button class="lword-speaker' + (big ? ' big' : '') + '" data-act="speak" data-text="' +
      esc(text) + '" title="Pronounce" aria-label="Pronounce">' + ICON.speaker + '</button>'
    );
  }

  function maskBlock(label, hint) {
    return (
      '<button class="lmask" data-act="peek" aria-label="' + esc(hint) + '">' +
      '<span class="lmask-bar"></span><span class="lmask-bar short"></span><span class="lmask-bar"></span>' +
      '<span class="lmask-tip">' + esc(hint) + '</span>' +
      '</button>'
    );
  }

  function examplesHtml(w, max) {
    var ex = (w.examples || []).slice(0, max || 3);
    if (!ex.length) return '';
    return (
      '<div class="lsec"><h4>Examples</h4>' +
      ex.map(function (e, i) {
        var key = w.id + '|' + i;
        var fav = store.isFav(key);
        var fr = FV.uiAux && FV.uiAux.tokenize ? FV.uiAux.tokenize(e.fr, w) : FV.markForms(e.fr, w);
        return (
          '<div class="lex">' +
          '<p class="lex-fr" data-lookup="1" lang="fr">' + fr + '</p>' +
          (e.en && store.state.settings.showExampleTrans ? '<p class="lex-en">' + esc(e.en) + '</p>' : '') +
          '<div class="lex-actions">' +
          '<button class="chip" data-act="speak" data-text="' + esc(e.fr) + '">' + ICON.speaker + ' Listen</button>' +
          '<button class="chip' + (fav ? ' on' : '') + '" data-act="favSentence" data-key="' + esc(key) +
          '" data-fr="' + esc(e.fr) + '" data-en="' + esc(e.en || '') + '" data-word="' + esc(w.id) + '">' +
          ICON.quote + (fav ? ' Saved' : ' Save') + '</button>' +
          (e.src ? '<span class="lex-src">' + esc(e.src) + '</span>' : '') +
          '</div></div>'
        );
      }).join('') +
      '</div>'
    );
  }

  function rootsHtml(w) {
    if (!w.roots || !w.roots.length) return '';
    return (
      '<div class="lsec"><h4>Roots</h4>' +
      w.roots.map(function (r) {
        return '<p class="lroot"><b lang="fr">' + esc(r.root) + '</b>' + (r.note ? ' — ' + esc(r.note) : '') + '</p>';
      }).join('') +
      '</div>'
    );
  }

  function falseFriendsHtml(w) {
    if (!w.falseFriends || !w.falseFriends.length) return '';
    return (
      '<div class="lsec warn"><h4>False friend' + (w.falseFriends.length > 1 ? 's' : '') + '</h4>' +
      w.falseFriends.map(function (f) {
        return '<p><b>' + esc(f.en) + '</b> — ' + esc(f.note || '') + '</p>';
      }).join('') +
      '</div>'
    );
  }

  function synHtml(w) {
    if (!w.syn || !w.syn.length) return '';
    return (
      '<div class="lsec"><h4>Synonyms</h4><div class="chips">' +
      w.syn.slice(0, 8).map(function (x) {
        return '<span class="chip static" lang="fr">' + esc(x) + '</span>';
      }).join('') + '</div></div>'
    );
  }

  function derivativesHtml(w) {
    if (!w.derivatives || !w.derivatives.length) return '';
    var items = w.derivatives
      .map(function (id) {
        return store.entry(id);
      })
      .filter(Boolean)
      .slice(0, 8);
    if (!items.length) return '';
    return (
      '<div class="lsec"><h4>Word family</h4><div class="chips">' +
      items.map(function (d) {
        return '<button class="chip" data-act="detail" data-id="' + esc(d.id) + '" lang="fr">' + esc(FV.headwordPlain(d)) + '</button>';
      }).join('') +
      '</div></div>'
    );
  }

  function conjHtml(w, opts) {
    if (!w.conjugation) return '';
    var html = FV.conjTable(w, opts);
    if (!html) return '';
    return (
      '<div class="lsec"><h4>Conjugation' + (w.conjugation.aux === 'être' ? ' · être' : '') + '</h4>' +
      (w.generated ? '<p class="note">Derived by rule — check before trusting it.</p>' : '') +
      html +
      '</div>'
    );
  }

  function answerHtml(w, simple, q) {
    var en = (w.en || []).slice(0, 2).join('; ');
    var out = '<div class="lanswer"><div class="lmeaning">' + esc(en || w.frDef || '—') + '</div>';
    if (w.frDef) out += '<div class="lfrdef" lang="fr">' + esc(w.frDef) + '</div>';
    if (w.article || w.gender) {
      out +=
        '<div class="lgender">' +
        (w.article ? '<span lang="fr">' + esc(w.article) + '</span> ' : '') +
        (w.gender ? '<span class="tag">' + (w.gender === 'f' ? 'feminine' : 'masculine') + '</span>' : '') +
        (w.plural ? ' · plural <span lang="fr">' + esc(w.plural) + '</span>' : '') +
        '</div>';
    }
    out += '</div>';
    if (simple) return out + '<button class="btn ghost sm" data-act="toggleRich">Show more</button>';
    return (
      out +
      falseFriendsHtml(w) +
      examplesHtml(w) +
      rootsHtml(w) +
      synHtml(w) +
      derivativesHtml(w) +
      conjHtml(w, w.conjugation ? { highlight: q && q.type === 'conj' ? q.person : undefined } : null)
    );
  }

  /* ------------------------------------------------------------- card */

  function wordArea(w, q, st, shown, S) {
    var bonus = previewBonus(S, st);
    var out = '<div class="lword"><div class="lword-main">';
    if (q && q.type === 'listen' && !shown) {
      out += speaker(FV.headwordPlain(w), true) + '<div class="lword-text listen">Listen</div>';
    } else if (q && q.type === 'reverse' && !shown) {
      out += '<div class="lword-text masked" aria-label="French word hidden">?</div>' + levels(st, bonus);
    } else {
      /* A gender question with the article on screen answers itself. Show the
         bare noun, and keep the article out of the audio too. */
      var bare = q && q.type === 'gender';
      out += '<div class="lword-text" lang="fr">' + (bare ? esc(w.fr) : FV.headword(w)) + '</div>' +
        speaker(bare ? w.fr : FV.headwordPlain(w)) + levels(st, bonus);
    }
    out += '</div>';
    if (!(q && q.type === 'listen' && !shown)) out += phonetic(w);
    return out + '</div>';
  }

  function questionBody(S, w, st, shown) {
    var q = S.q;
    if (!q) return '';
    if (q.type === 'reverse') {
      return (
        '<div class="lq"><div class="lq-prompt">' + esc((w.en || []).slice(0, 2).join('; ') || w.frDef || '') + '</div>' +
        (shown ? '' : maskBlock('French', 'Tap to peek at the French word')) +
        '</div>'
      );
    }
    if (q.type === 'listen') {
      return (
        '<div class="lq"><div class="lq-prompt">Which meaning did you hear?</div>' +
        optionsHtml(q, S) +
        '</div>'
      );
    }
    if (q.type === 'gender') {
      return (
        '<div class="lq"><div class="lq-prompt">Which article goes with this noun?</div>' +
        optionsHtml(q, S) +
        '</div>'
      );
    }
    if (q.type === 'falsefriend') {
      return (
        '<div class="lq"><div class="lq-prompt">It looks like “' + esc(q.trap) + '”. What does it really mean?</div>' +
        optionsHtml(q, S) +
        '</div>'
      );
    }
    if (q.type === 'conj') {
      return (
        '<div class="lq"><div class="lq-prompt">' +
        esc(q.tense) + ' · ' + esc(FV.PERSONS[q.person]) + ' of <b lang="fr">' + esc(w.fr) + '</b></div>' +
        typedHtml(S, q) +
        '</div>'
      );
    }
    if (q.type === 'form') {
      var label = { fs: 'feminine singular', mp: 'masculine plural', fp: 'feminine plural' }[q.target];
      return (
        '<div class="lq"><div class="lq-prompt">' + esc(label) + ' of <b lang="fr">' + esc(q.prompt) + '</b></div>' +
        typedHtml(S, q) +
        '</div>'
      );
    }
    return '<div class="lq">' + (shown ? '' : maskBlock('Meaning', 'Tap to peek at the meaning')) + '</div>';
  }

  function optionsHtml(q, S) {
    var v = S.verdict;
    return (
      '<div class="opts">' +
      q.options
        .map(function (o, i) {
          var val = typeof o === 'string' ? o : o.id;
          var label = typeof o === 'string' ? o : o.label;
          var cls = 'opt';
          if (v) {
            if (val === q.answer) cls += ' right';
            else if (v.picked === val) cls += ' wrong';
          }
          return (
            '<button class="' + cls + '" data-act="pickOption" data-val="' + esc(val) + '"' +
            (v ? ' disabled' : '') + '>' +
            '<span class="opt-key">' + (i + 1) + '</span>' +
            '<span class="opt-label">' + esc(label) + '</span></button>'
          );
        })
        .join('') +
      '</div>'
    );
  }

  function typedHtml(S, q) {
    var v = S.verdict;
    var id = q.type === 'conj' ? 'conjInput' : 'formInput';
    return (
      '<div class="typed">' +
      '<input id="' + id + '" class="input big" type="text" autocomplete="off" autocapitalize="off" ' +
      'autocorrect="off" spellcheck="false" data-input-act="typedInput" value="' + esc(S.draft || '') + '"' +
      (v ? ' disabled' : '') + ' aria-label="Your answer">' +
      (v
        ? '<div class="verdict ' + (v.ok ? 'ok' : 'bad') + '">' +
          (v.ok ? 'Correct' + (v.accentOnly ? ' — but watch the accent' : '') : 'Answer: <b lang="fr">' + esc(v.expected) + '</b>') +
          '</div>'
        : '') +
      accentBar() +
      '</div>'
    );
  }

  function accentBar() {
    var chars = ['é', 'è', 'ê', 'ë', 'à', 'â', 'ç', 'ù', 'û', 'î', 'ï', 'ô', 'œ'];
    return (
      '<div class="accents">' +
      chars.map(function (c) {
        return '<button class="acc" data-act="accent" data-char="' + c + '" lang="fr">' + c + '</button>';
      }).join('') +
      '</div>'
    );
  }

  function bottomBar(S, q, shown) {
    if (S.readonly) {
      return (
        '<div class="lbar one">' +
        '<button class="lbtn primary" data-act="nextWord">Back to this word</button>' +
        '</div>'
      );
    }
    if (isMC(q) || isTyped(q)) {
      if (!S.verdict) return '';
      return (
        '<div class="lbar one">' +
        '<button class="lbtn primary" data-act="nextWord">Next</button>' +
        '</div>'
      );
    }
    if (!shown) {
      return (
        '<div class="lbar">' +
        '<button class="lbtn know" data-act="grade" data-g="know">Know<kbd>Q</kbd></button>' +
        '<button class="lbtn fuzzy" data-act="grade" data-g="fuzzy">Vague<kbd>W</kbd></button>' +
        '<button class="lbtn reveal" data-act="grade" data-g="reveal">See answer<kbd>Space</kbd></button>' +
        '</div>'
      );
    }
    if (!S.revealed) return ''; // peeked only: still judging
    return (
      '<div class="lbar two">' +
      '<button class="lbtn primary" data-act="nextWord">Next<kbd>Space</kbd></button>' +
      '<button class="lbtn" data-act="regret">Got it wrong<kbd>E</kbd></button>' +
      '</div>'
    );
  }

  function dots(S) {
    var n = Math.min(S.total, 12);
    var filled = Math.min(n, S.finished.length + S.retired.length);
    var out = '<div class="ldots" aria-hidden="true">';
    for (var i = 0; i < n; i++) {
      out += '<i class="' + (i < filled ? 'on' : '') + '"></i>';
    }
    return out + '</div>';
  }

  /* --------------------------------------------------------- grammar card

     Four questions after the review block. They look like a drill but live
     inside the study session, so leaving and resuming keeps them. Nothing
     here writes a grade. */

  function grammarView(S) {
    var q = S.q;
    if (!q) return '';
    var rec = FV.dict ? FV.dict.resolve(q.link) : null;
    var html = '<div class="learn immersive grammar">';
    html +=
      '<div class="lnav">' +
      '<button class="icon-btn" data-act="quit" title="Close (Esc)" aria-label="Close">' + ICON.close + '</button>' +
      '<span class="lnav-count">Grammar ' + (S.gpos + 1) + ' / ' + S.grammar.length + '</span>' +
      '<span class="lnav-score">' + (S.grammarCorrect || 0) + ' ✓</span>' +
      '</div>';
    html += '<div class="lcard">';
    html += '<div class="gcard">';
    html += '<div class="glabel">Grammar' + (rec ? ' · <span lang="fr">' + esc(rec.fr) + '</span>' : '') + '</div>';
    html += '<p class="gprompt" lang="fr">' + esc(q.promptFr) + '</p>';
    if (q.promptEn) html += '<p class="gtrans">' + esc(q.promptEn) + '</p>';
    html += optionsHtml(q, S);
    if (S.verdict) {
      html +=
        '<div class="verdict ' + (S.verdict.ok ? 'ok' : 'bad') + '">' +
        (S.verdict.ok ? 'Correct' : 'Answer: <b lang="fr">' + esc(q.answer) + '</b>') +
        '</div>';
      if (q.explain) html += '<p class="gexplain">' + esc(q.explain) + '</p>';
    }
    html += '</div></div>';
    html +=
      '<div class="lbar one">' +
      (S.verdict ? '<button class="lbtn primary" data-act="nextWord">Next<kbd>Enter</kbd></button>' : '') +
      '</div>';
    return html + '</div>';
  }

  /* ------------------------------------------------------ pull handle

     A visible grabber, not a whole-card gesture: a long answer card has to
     keep scrolling normally. Before the card is answered the handle is grey
     and only explains the rule; after the answer it opens the lookup drawer. */

  function pullHandle() {
    if (store.state.settings.pullLookup === false) return '';
    var S = FV.session.current;
    if (!S || S.readonly) return '';
    var ready = FV.session.canLookup();
    return (
      '<div class="pull-handle ' + (ready ? 'ready' : 'locked') + '" data-act="pullLookup" ' +
      'role="button" tabindex="0" aria-label="' +
      (ready ? 'Pull down to look up a word' : 'Answer first, then pull down to look up') + '">' +
      '<span class="ph-bar"></span>' +
      '<span class="ph-label">' + (ready ? 'Pull down to look up' : 'Answer first') + '</span>' +
      '</div>'
    );
  }

  /* ---------------------------------------------------------- study view */

  VIEWS.study = function () {
    var S = FV.session.current;
    if (!S || S.mode !== 'study') return '';
    if (FV.session.atGroupEnd()) return VIEWS.groupEnd();

    var id = S.readonly && S.prevId ? S.prevId : S.queue[0];
    var w = store.entry(id);
    if (!w) {
      if (FV.session.grammarQuestion()) return grammarView(S);
      FV.session.next();
      return '';
    }
    var st = stateOf(id);
    var q = S.q;
    var shown = S.revealed || S.peeked || S.readonly;
    var simple = store.state.settings.displayMode === 'simple' && !S.showRich;

    var html = '<div class="learn immersive">';
    html += topbar(S, id, st);
    html += '<div class="lcard">';
    html += pullHandle();
    html += wordArea(w, q, st, shown, S);
    html += questionBody(S, w, st, shown);
    if (shown) html += '<div class="ldetail">' + answerHtml(w, simple, q) + '</div>';
    html += '</div>';
    html += dots(S);
    html += bottomBar(S, q, shown);
    if (S.readonly) html += '<p class="lnote">Reviewing an earlier card — nothing here is graded again.</p>';
    return html + '</div>';
  };

  /* --------------------------------------------------------- group end */

  VIEWS.groupEnd = function () {
    var S = FV.session.current;
    if (!S) return '';
    var retired = S.retired.length;
    var done = Math.min(S.total, S.finished.length + retired);
    var left = sched.plan(store.state.bookId).newAvailable;
    var next = Math.min(store.state.settings.groupSize, left);
    return (
      '<div class="learn immersive"><div class="lcard end">' +
      '<h2>Group finished</h2>' +
      '<p class="big">' + done + ' of ' + S.total + ' words through</p>' +
      (retired ? '<p class="note">' + retired + ' marked known, so they left the round.</p>' : '') +
      (S.grammarTotal ? '<p class="note">Grammar: ' + (S.grammarCorrect || 0) + ' / ' + S.grammarTotal + '</p>' : '') +
      '<div class="end-actions">' +
      (left
        ? '<button class="btn primary" data-act="nextGroup">Next group — ' + next + ' new</button>'
        : '<p class="note">That is every new word in this book. Reviews will keep coming.</p>') +
      (store.state.settings.spellAfterGroup && done
        ? '<button class="btn' + (left ? '' : ' primary') + '" data-act="spellGroup">Spelling test</button>'
        : '') +
      '<button class="btn" data-act="quizGroup">Unit quiz</button>' +
      '<button class="btn" data-act="listenGroup">Listen to this group</button>' +
      '<button class="btn ghost" data-act="quit">Done</button>' +
      '</div></div></div>'
    );
  };

  /* --------------------------------------------------------- spell view */

  function spellView(mode) {
    return function () {
      var S = FV.session.current;
      if (!S || S.mode !== mode) return '';
      if (S.done) return spellDoneView(S);
      var id = FV.session.spellTarget();
      var w = id ? store.entry(id) : null;
      if (!w) {
        FV.session.finishSpell();
        return '';
      }
      var v = S.verdict;
      var inputId = mode === 'dictate' ? 'dictateInput' : 'spellInput';
      var prompt = mode === 'dictate'
        ? '<div class="spell-prompt">' + speaker(FV.headwordPlain(w), true) + '<p>Listen and write it down</p></div>'
        : '<div class="spell-prompt"><p class="spell-meaning">' + esc((w.en || []).slice(0, 2).join('; ') || w.frDef || '') + '</p></div>';

      var html = '<div class="learn immersive spell">';
      html +=
        '<div class="lnav">' +
        '<button class="icon-btn" data-act="quit" title="Close (Esc)" aria-label="Close">' + ICON.close + '</button>' +
        '<span class="lnav-count">' + S.solvedCount + ' / ' + S.total + '</span>' +
        '<div class="lnav-right">' +
        '<button class="icon-btn" data-act="spellHint" title="Hint (Alt+T)" aria-label="Hint">' + ICON.more + '</button>' +
        '</div></div>';
      html += '<div class="lcard">';
      html += prompt;
      if (S.hint) {
        html +=
          '<div class="spell-hint">' +
          (w.ipa ? '<span class="pill" lang="fr">/' + esc(w.ipa) + '/</span>' : '') +
          '<span class="pill">' + esc(w.fr.charAt(0) + '…' + w.fr.slice(-1)) + '</span>' +
          (w.article ? '<span class="pill" lang="fr">' + esc(w.article) + '</span>' : '') +
          '</div>';
      }
      html +=
        '<input id="' + inputId + '" class="input spell-input" type="text" autocomplete="off" ' +
        'autocapitalize="off" autocorrect="off" spellcheck="false" value="' + esc(S.draft || '') + '"' +
        (v ? ' disabled' : '') + ' aria-label="Spell the word">';
      if (v) {
        html +=
          '<div class="spell-answer' + (v.ok ? ' ok' : ' bad') + '" lang="fr">' + esc(v.expected) + '</div>' +
          (v.articleMissing ? '<p class="note">The article is part of the answer here.</p>' : '') +
          (v.accentOnly ? '<p class="note">Right word, wrong accent — counted, and the review moves closer.</p>' : '') +
          (v.empty ? '<p class="note">No answer — the word goes to the back of the round and counts as a miss.</p>' : '');
      }
      html += accentBar();
      html += '</div>';
      html +=
        '<div class="lbar one">' +
        (v
          ? '<button class="lbtn primary" data-act="spellNext">Next<kbd>Enter</kbd></button>'
          : '<button class="lbtn primary" data-act="spellCheck">Check<kbd>Enter</kbd></button>') +
        '</div>';
      return html + '</div>';
    };
  }

  /* End of a spelling round: the denominator stayed at the original count,
     and the only number that grows is the per-word miss count. */
  function spellDoneView(S) {
    if (!S) return '';
    var ids = Object.keys(S.misses || {}).sort(function (a, b) {
      var d = S.misses[b] - S.misses[a];
      if (d) return d;
      var wa = store.entry(a);
      var wb = store.entry(b);
      return String(wa ? wa.fr : a).localeCompare(String(wb ? wb.fr : b));
    });
    var missTotal = S.missTotal || 0;
    var html = '<div class="learn immersive"><div class="lcard end spell-end">';
    html += '<h2>Spelling finished</h2>';
    html += '<p class="big">' + S.total + ' words · ' +
      (missTotal ? missTotal + ' miss' + (missTotal === 1 ? '' : 'es') : 'no misses') + '</p>';
    if (ids.length) {
      html += '<div class="miss-list">';
      ids.forEach(function (id) {
        var w = store.entry(id);
        if (!w) return;
        html +=
          '<div class="miss-row">' +
          '<div class="miss-word"><b lang="fr">' + FV.headword(w) + '</b>' +
          '<span>' + esc((w.en || []).slice(0, 1).join('')) + '</span></div>' +
          '<span class="miss-count">×' + S.misses[id] + '</span>' +
          '</div>';
      });
      html += '</div>';
    } else {
      html += '<p class="note">Every word spelled right.</p>';
    }
    html += '<div class="end-actions"><button class="btn primary" data-act="spellDone">Done</button></div>';
    return html + '</div></div>';
  }

  VIEWS.spell = spellView('spell');
  VIEWS.dictate = spellView('dictate');
  VIEWS.spellDone = function () {
    return spellDoneView(FV.session.current);
  };

  /* --------------------------------------------------------- drill views */

  function drillView(mode) {
    return function () {
      var S = FV.session.current;
      if (!S || S.mode !== mode) return '';
      if (S.done) {
        return (
          '<div class="learn immersive"><div class="lcard end">' +
          '<h2>Done</h2><p class="big">' + S.correct + ' / ' + S.total + ' correct</p>' +
          '<div class="end-actions"><button class="btn primary" data-act="quit">Back</button></div>' +
          '</div></div>'
        );
      }
      var q = S.q;
      if (!q) return '';
      var w = store.entry(q.id);
      var html = '<div class="learn immersive drill">';
      html +=
        '<div class="lnav">' +
        '<button class="icon-btn" data-act="quit" title="Close (Esc)" aria-label="Close">' + ICON.close + '</button>' +
        '<span class="lnav-count">' + (S.pos + 1) + ' / ' + S.total + '</span>' +
        '<span class="lnav-score">' + S.correct + ' ✓</span>' +
        '</div>';
      html += '<div class="lcard">';
      if (w) {
        html +=
          '<div class="lword"><div class="lword-main"><div class="lword-text" lang="fr">' +
          FV.headword(w) + '</div>' + speaker(FV.headwordPlain(w)) + '</div>' + phonetic(w) + '</div>';
      }
      html += questionBody(S, w || { en: [] }, stateOf(q.id), !!S.verdict);
      if (S.verdict && w) {
        html +=
          '<div class="ldetail"><div class="lanswer"><div class="lmeaning">' +
          esc((w.en || []).slice(0, 2).join('; ')) + '</div>' +
          (q.note ? '<p class="note">' + esc(q.note) + '</p>' : '') +
          '</div>' + falseFriendsHtml(w) + '</div>';
      }
      html += '</div>';
      html +=
        '<div class="lbar one">' +
        (S.verdict
          ? '<button class="lbtn primary" data-act="drillNext">Next<kbd>Enter</kbd></button>'
          : isTyped(q)
            ? '<button class="lbtn primary" data-act="drillSubmit">Check<kbd>Enter</kbd></button>'
            : '') +
        '</div>';
      return html + '</div>';
    };
  }

  VIEWS.conj = drillView('conj');
  VIEWS.gender = drillView('gender');
  VIEWS.falsefriend = drillView('falsefriend');
  VIEWS.quiz = drillView('quiz');

  /* ------------------------------------------------------------ actions */

  ACTIONS.grade = function (d) {
    FV.session.grade(d.g);
    FV.render();
  };

  ACTIONS.peek = function () {
    var S = FV.session.current;
    if (!S || S.mode !== 'study' || S.revealed) return;
    S.peeked = !S.peeked;
    FV.session.persist();
    FV.render();
  };

  ACTIONS.toggleRich = function () {
    var S = FV.session.current;
    if (!S) return;
    S.showRich = !S.showRich;
    FV.render();
  };

  ACTIONS.regret = function () {
    FV.session.regret();
    FV.toast('Recorded as “don’t know”');
    FV.render();
  };

  ACTIONS.nextWord = function () {
    var S = FV.session.current;
    if (!S || S.mode !== 'study') return;
    FV.session.next();
    FV.render();
    /* A long answer card can leave the page scrolled down; the next card
       should start at its top, where the word and the lookup handle are. */
    window.scrollTo(0, 0);
  };

  ACTIONS.prevWord = function () {
    if (FV.session.prev()) {
      FV.render();
      window.scrollTo(0, 0);
    } else FV.toast('Nothing earlier in this group');
  };

  ACTIONS.markKnown = function () {
    FV.session.markKnown();
    FV.render();
    window.scrollTo(0, 0);
  };

  ACTIONS.star = function () {
    FV.session.star();
    FV.render();
  };

  ACTIONS.spellNow = function () {
    var S = FV.session.current;
    if (!S || S.mode !== 'study') return;
    var ids = S.queue.slice(0, 20);
    if (!ids.length) {
      FV.toast('Nothing left to spell');
      return;
    }
    FV.session.startSpell(ids, 'spell', { owner: S, resume: true });
    FV.go('spell');
  };

  ACTIONS.nextGroup = function () {
    FV.session.quit();
    if (!FV.session.start('study')) {
      FV.toast('No new words left in this book');
      FV.go('home');
      return;
    }
    FV.go('study');
  };

  ACTIONS.spellGroup = function () {
    var S = FV.session.current;
    if (!S) return;
    var ids = S.finished.length ? S.finished : S.groupDone;
    if (!ids.length) return;
    FV.session.startSpell(ids, 'spell', { owner: null, resume: false });
    FV.go('spell');
  };

  ACTIONS.quizGroup = function () {
    var S = FV.session.current;
    var ids = S ? S.finished.slice() : [];
    if (!FV.session.startDrill('quiz', ids)) {
      FV.toast('Nothing to quiz yet');
      return;
    }
    FV.go('quiz');
  };

  ACTIONS.listenGroup = function () {
    var S = FV.session.current;
    var ids = S ? S.finished : [];
    if (!ids.length) return;
    FV.player.start(ids, { source: 'group' });
    FV.go('player');
  };

  ACTIONS.spellHint = function () {
    FV.session.spellHint();
    FV.render();
  };

  ACTIONS.spellCheck = function () {
    var el = document.getElementById('spellInput') || document.getElementById('dictateInput');
    if (!el) return;
    var r = FV.session.spellCheck(el.value);
    if (!r) {
      FV.toast('Nothing to check');
      return;
    }
    FV.render();
  };

  ACTIONS.spellNext = function () {
    FV.session.spellNext();
    var S = FV.session.current;
    if (S && S.mode === 'spellDone') {
      FV.go('spellDone');
      return;
    }
    FV.go(S && (S.mode === 'spell' || S.mode === 'dictate') ? S.mode : 'home');
  };

  ACTIONS.spellDone = function () {
    FV.session.clearSaved();
    FV.go('home');
  };

  ACTIONS.pickOption = function (d) {
    var S = FV.session.current;
    if (!S || !S.q || S.verdict) return;
    FV.session.answer(d.val);
    FV.render();
  };

  ACTIONS.typedInput = function (d, el) {
    var S = FV.session.current;
    if (S) S.draft = el.value;
  };

  ACTIONS.drillSubmit = function () {
    var S = FV.session.current;
    if (!S || !S.q || S.verdict) return;
    var el = document.getElementById('conjInput') || document.getElementById('formInput');
    var val = el ? el.value : S.draft || '';
    if (!val.trim()) {
      FV.toast('Type the form first');
      return;
    }
    FV.session.answer(val);
    FV.render();
  };

  ACTIONS.drillNext = function () {
    FV.session.drillNext();
    var S = FV.session.current;
    if (S && S.mode && S.mode !== 'study') FV.render();
    else FV.go('home');
  };

  ACTIONS.accent = function (d, el) {
    var input = el.closest('.learn').querySelector('input.input');
    if (!input || input.disabled) return;
    var start = input.selectionStart || input.value.length;
    var end = input.selectionEnd || input.value.length;
    input.value = input.value.slice(0, start) + d.char + input.value.slice(end);
    input.focus();
    try {
      input.setSelectionRange(start + 1, start + 1);
    } catch (e) {}
    var S = FV.session.current;
    if (S) S.draft = input.value;
  };

  ACTIONS.speak = function (d) {
    FV.speech.say(d.text);
  };

  ACTIONS.favSentence = function (d) {
    store.favSentence(d.key, { fr: d.fr, en: d.en, wordId: d.word });
    FV.toast(store.isFav(d.key) ? 'Saved to sentences' : 'Removed from sentences');
    FV.render();
  };

  ACTIONS.quit = function () {
    FV.session.quit();
    FV.go('home');
  };

  FV.studyView = {
    currentWord: currentWord,
    isMC: isMC,
    isTyped: isTyped,
    needsJudgement: needsJudgement,
    accentBar: accentBar,
    answerHtml: answerHtml,
    examplesHtml: examplesHtml,
    conjHtml: conjHtml,
    falseFriendsHtml: falseFriendsHtml
  };
})();
