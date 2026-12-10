/* Settings, search, word detail, the audio player and skim mode. */
(function () {
  'use strict';

  var FV = window.FV;
  var store = FV.store;
  var sched = FV.sched;
  var esc = FV.esc;
  var ICON = FV.ICON;

  var VIEWS = (FV.views = FV.views || {});
  var ACTIONS = (FV.actions = FV.actions || {});

  /* ------------------------------------------------------------ settings */

  function numField(key, label, note, min, max, step) {
    var v = store.state.settings[key];
    return (
      '<label class="field"><span>' + esc(label) + '</span>' +
      '<input class="input" type="number" min="' + min + '" max="' + max + '" step="' + (step || 1) + '" value="' + v +
      '" data-chg="setting" data-key="' + key + '">' +
      (note ? '<em>' + esc(note) + '</em>' : '') + '</label>'
    );
  }

  function boolField(key, label, note) {
    var v = store.state.settings[key];
    return (
      '<button class="switch-row" data-act="toggleSetting" data-key="' + key + '" role="switch" aria-checked="' + (v ? 'true' : 'false') + '">' +
      '<span><b>' + esc(label) + '</b>' + (note ? '<em>' + esc(note) + '</em>' : '') + '</span>' +
      '<i class="switch' + (v ? ' on' : '') + '"></i></button>'
    );
  }

  function segField(key, label, note, options) {
    var v = store.state.settings[key];
    return (
      '<div class="field"><span>' + esc(label) + '</span>' +
      '<div class="seg">' +
      options.map(function (o) {
        return '<button class="seg-btn' + (o[0] === v ? ' on' : '') + '" data-act="setSeg" data-key="' + key +
          '" data-val="' + esc(o[0]) + '">' + esc(o[1]) + '</button>';
      }).join('') +
      '</div>' + (note ? '<em>' + esc(note) + '</em>' : '') + '</div>'
    );
  }

  function settingsBody() {
    var s = store.state.settings;
    var voices = FV.speech.frenchVoices();
    var html = '';

    html += '<h2>Study plan</h2><div class="card">';
    html += numField('dailyNew', 'New words per day', 'The plan stops adding new words once today\'s target is met.', 1, 200);
    html += numField('dailyReviewCap', 'Review cap per day', '0 means no cap. Anything held back is shown on Today.', 0, 500);
    html += segField('groupSize', 'Words per group', 'The original ships 10, 15 and 20.', [[10, '10'], [15, '15'], [20, '20'], [30, '30'], [50, '50']]);
    html += numField('firstReviewDays', 'First review after', 'Days. The original reviews a new word the next day.', 1, 7);
    html += boolField('listenItem', 'Listening item', 'Adds an audio-only round. Turns the 3 rounds into 4, as the original does.');
    html += boolField('pullLookup', 'Pull down to look up', 'Unlocks after you answer a card. The dictionary never grades or advances.');
    html += segField('reviewModes', 'Review question', 'Mixed rotates through all three, the way the original\'s review scoring does.', [
      ['mixed', 'Mixed'], ['meaning', 'Word → meaning'], ['reverse', 'Meaning → word'], ['listen', 'Listen']
    ]);
    html += segField('displayMode', 'Answer card', 'Simple shows the meaning first and hides the rest behind a button.', [['rich', 'Rich'], ['simple', 'Simple']]);
    html += '</div>';

    html += '<h2>Spelling</h2><div class="card">';
    html += boolField('spellAfterGroup', 'Spelling test after each group', 'A misspelt word goes back into the round until you get it right.');
    html += boolField('spellAfterAnswer', 'Offer spelling right after an answer', '');
    html += segField('spellScope', 'What to spell', '“Wrong only” re-tests the words you missed.', [['all', 'Everything'], ['wrong', 'Wrong only']]);
    html += boolField('spellWithArticle', 'Require the article', 'la pomme, not pomme. The article is part of the word in French.');
    html += boolField('strictAccent', 'Strict accents', 'Off accepts école for école but records the miss and pulls the review closer.');
    html += boolField('showExampleTrans', 'Show example translations', 'Off leaves the French sentence on its own, if you want to work it out first.');
    html += '</div>';

    html += '<h2>Audio</h2><div class="card">';
    html += boolField('autoSpeak', 'Pronounce automatically', '');
    html += numField('ttsRate', 'Speed', '0.5 slow — 1.5 fast', 0.5, 1.5, 0.05);
    html += '<label class="field"><span>French voice</span><select class="input" data-chg="voice">' +
      '<option value="">System default</option>' +
      voices.map(function (v) {
        return '<option value="' + esc(v.name) + '"' + (v.name === s.ttsVoice ? ' selected' : '') + '>' +
          esc(v.name) + ' (' + esc(v.lang) + ')</option>';
      }).join('') +
      '</select>' +
      (FV.speech.supported ? '' : '<em>Speech synthesis is not available in this browser.</em>') +
      (FV.speech.supported && !voices.length ? '<em>No French voice installed — add one in your system settings.</em>' : '') +
      '</label>';
    html += '<button class="btn sm" data-act="testVoice">Test voice</button>';
    html += '</div>';

    html += '<h2>Appearance</h2><div class="card">';
    html += segField('theme', 'Theme', 'Light, deep and polar night, as the original offers.', [
      ['light', 'Light'], ['dark', 'Deep'], ['black', 'Polar night'], ['auto', 'System']
    ]);
    html += '</div>';

    html += '<h2>Data</h2><div class="card">';
    html += '<p class="note">Everything lives in this browser. Export a backup before clearing site data or moving device.' +
      (store.state.lastBackup ? ' Last backup: ' + new Date(store.state.lastBackup).toLocaleString() + '.' : ' You have never exported a backup.') +
      '</p>';
    html += '<div class="row gap wrap">' +
      '<button class="btn primary" data-act="exportBackup">Export backup</button>' +
      '<button class="btn" data-act="importBackup">Import backup</button>' +
      '<button class="btn ghost danger" data-act="resetAll">Erase everything</button>' +
      '</div>';
    html += '<p class="note">Local data: ' + Math.round(store.sizeBytes() / 1024) + ' KB' +
      (store.storageOK ? '' : ' — <b>storage unavailable, changes are not being saved</b>') + '</p>';
    var mainScript = document.querySelector('script[src*="main.js"]');
    var build = mainScript && /v=([^&"]+)/.exec(mainScript.getAttribute('src') || '');
    if (build) html += '<p class="note">Build ' + esc(build[1]) + '</p>';
    html += '</div>';

    html += '<h2>Sources &amp; credits</h2><div class="card">';
    var credits = window.FV_CREDITS || [];
    if (!credits.length) {
      html += '<p class="note">No third-party data in this build.</p>';
    } else {
      credits.forEach(function (c) {
        html +=
          '<div class="credit">' +
          '<b>' + esc(c.name) + '</b>' +
          (c.authors ? '<span>' + esc(c.authors) + '</span>' : '') +
          '<span class="row-meta">' + esc(c.license || '') + (c.use ? ' · ' + esc(c.use) : '') + '</span>' +
          (c.url ? '<a class="link" href="' + esc(c.url) + '" target="_blank" rel="noopener">' + esc(c.url) + '</a>' : '') +
          '</div>';
      });
    }
    html += '<p class="note">Example sentences carry their own licence and source in the word card. Pronunciation uses your system\'s speech synthesis; no audio files are bundled.</p>';
    html += '</div>';

    return html;
  }

  VIEWS.settings = function () {
    return '<div class="page"><h1>Settings</h1>' + settingsBody() + '</div>';
  };

  /* The "Me" tab: progress and settings on one page, the way the original
     keeps learning records and preferences together. */
  VIEWS.me = function () {
    var s = store.state;
    var streak = s.streak.count || 0;
    return (
      '<div class="page"><div class="hero">' +
      '<div><h1>Me</h1><p class="sub">' + streak + ' day streak</p></div>' +
      '<div class="streak">' + ICON.flame + '<b>' + streak + '</b><span>days</span></div>' +
      '</div>' +
      FV.uiMain.statsBody() +
      '<h2>Settings</h2>' +
      settingsBody() +
      '</div>'
    );
  };

  ACTIONS.toggleSetting = function (d) {
    var cur = store.state.settings[d.key];
    store.set(d.key, !cur);
    FV.render();
  };

  ACTIONS.setSeg = function (d) {
    store.set(d.key, d.val);
    if (d.key === 'theme') FV.applyTheme(d.val);
    FV.render();
  };

  ACTIONS.testVoice = function () {
    FV.speech.say('Bonjour, voici un exemple.');
  };

  ACTIONS.exportBackup = function () {
    var text = store.exportJSON();
    var blob = new Blob([text], { type: 'application/json' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'lexis-fr-backup-' + FV.todayKey() + '.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 1000);
    store.save();
    FV.toast('Backup downloaded');
  };

  ACTIONS.importBackup = function () {
    var input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.onchange = function () {
      var f = input.files && input.files[0];
      if (!f) return;
      var reader = new FileReader();
      reader.onload = function () {
        FV.confirm('Replace everything in this browser with the backup?', function (ok) {
          if (!ok) return;
          try {
            store.importJSON(String(reader.result));
            FV.session.clearSaved();
            FV.applyTheme(store.state.settings.theme);
            FV.toast('Backup restored');
            FV.go('home');
          } catch (e) {
            FV.toast(e.message);
          }
        }, { ok: 'Restore' });
      };
      reader.readAsText(f);
    };
    input.click();
  };

  ACTIONS.resetAll = function () {
    FV.confirm('Erase all progress, notes, saved sentences and imported lists? This cannot be undone.', function (ok) {
      if (!ok) return;
      store.reset();
      FV.session.clearSaved();
      FV.applyTheme(store.state.settings.theme);
      FV.toast('Everything erased');
      FV.go('home');
    }, { danger: true, ok: 'Erase' });
  };

  /* -------------------------------------------------------------- search */

  function searchIndex(q) {
    var out = [];
    var seen = {};
    var forms = window.FV_FORMS || {};
    var low = String(q || '').toLowerCase().trim();
    if (!low) return out;

    function push(id) {
      if (!id || seen[id]) return;
      var w = store.entry(id);
      if (!w) return;
      seen[id] = 1;
      out.push(w);
    }

    /* Exact form match first — this is what makes an inflected word in a
       sentence findable. */
    if (forms[low]) push(forms[low]);
    if (forms[q]) push(forms[q]);

    store.list.forEach(function (w) {
      if (out.length >= 60) return;
      if (w.fr.toLowerCase().indexOf(low) === 0) push(w.id);
    });
    store.list.forEach(function (w) {
      if (out.length >= 60) return;
      if ((w.en || []).join(' ').toLowerCase().indexOf(low) >= 0) push(w.id);
    });
    store.list.forEach(function (w) {
      if (out.length >= 60) return;
      if (w.fr.toLowerCase().indexOf(low) > 0) push(w.id);
    });
    return out;
  }

  VIEWS.search = function () {
    var q = (FV.route.params && FV.route.params.q) || '';
    var results = q.trim() ? searchIndex(q.trim()) : [];
    var extra = q.trim() && FV.dict ? FV.dict.match(q.trim()) : [];
    var html = '<div class="page"><h1>Search</h1>' +
      '<input class="input" id="searchInput" placeholder="French or English" value="' + esc(q) + '" data-input-act="doSearch" autocomplete="off">' +
      '<p class="sub">' + (q.trim() ? results.length + extra.length + ' results' : 'Type a French word, an inflected form, or an English meaning.') + '</p>';

    if (!q.trim() && FV.dict) {
      var dc = FV.dict.count();
      html += '<div class="card dict-promo"><h3>Grammar dictionary</h3>' +
        '<p class="note">' + dc.functionWords + ' function words · ' + dc.pairs +
        ' contrast pairs · ' + dc.notes + ' word patterns, with the rules a word list leaves out.</p>' +
        '<button class="btn sm" data-go="dictionary">Browse the dictionary</button></div>';
    }

    html += '<div class="list dense">';
    results.forEach(function (w) {
      html +=
        '<div class="row-item">' +
        '<button class="row-main search-row" data-act="openDict" data-id="' + esc(w.id) + '">' +
        '<b lang="fr">' + esc(w.fr) + '</b>' +
        '<span>' + esc((w.en || []).slice(0, 2).join('; ')) + '</span>' +
        '<span class="row-meta">' + esc(w.pos || '') + '</span>' +
        '</button>' +
        '<div class="row-actions">' +
        '<button class="icon-btn" data-act="detail" data-id="' + esc(w.id) + '" title="Study card" aria-label="Study card">' + ICON.more + '</button>' +
        '</div></div>';
    });
    extra.forEach(function (x) {
      var rec = FV.dict.resolve(x.id);
      if (!rec) return;
      html +=
        '<div class="row-item">' +
        '<button class="row-main search-row" data-act="openDict" data-id="' + esc(x.id) + '">' +
        '<b lang="fr">' + esc(rec.fr) + '</b>' +
        '<span>' + esc(rec.gloss || (rec.gram && rec.gram.senses && rec.gram.senses[0] && rec.gram.senses[0].gloss) || '') + '</span>' +
        '<span class="row-meta">' + esc(rec.pos) + '</span>' +
        '</button></div>';
    });
    html += '</div></div>';
    return html;
  };

  ACTIONS.doSearch = FV.debounce(function (d, el) {
    var pos = el.selectionStart;
    FV.go('search', { q: el.value });
    var again = document.getElementById('searchInput');
    if (again) {
      again.focus();
      try {
        again.setSelectionRange(pos, pos);
      } catch (e) {}
    }
  }, 180);

  /* -------------------------------------------------------------- detail */

  /* Wrap every word of a French sentence so it can be looked up, and mark the
     entry's own forms. This is the original's "tap a word in the example". */
  function tokenize(text, w) {
    var out = '';
    var re = /([A-Za-zÀ-ÿŒœÆ]+(?:['’][A-Za-zÀ-ÿŒœÆ]+)?)/g;
    var last = 0;
    var m;
    while ((m = re.exec(text))) {
      out += esc(text.slice(last, m.index));
      var tok = m[0];
      var isOwn = w && FV.sentenceHasForm(tok, w);
      out +=
        '<button class="tw' + (isOwn ? ' own' : '') + '" data-act="lookup" data-w="' + esc(tok) + '" lang="fr">' +
        esc(tok) + '</button>';
      last = m.index + tok.length;
    }
    return out + esc(text.slice(last));
  }

  VIEWS.detail = function () {
    var p = FV.route.params || {};
    var id = p.id;
    var w = store.entry(id);
    if (!w) return '<div class="page"><p class="empty">That word is not in the dictionary.</p></div>';
    var st = store.peek(id);
    var html = '<div class="page detail">';

    html +=
      '<div class="lnav">' +
      '<button class="icon-btn" data-act="back" title="Back" aria-label="Back">' + ICON.back + '</button>' +
      '<span class="lnav-count">' + esc(STAGE_LABEL_SHORT[st.stage] || '') + '</span>' +
      '<div class="lnav-right">' +
      '<button class="icon-btn' + (st.starred ? ' on' : '') + '" data-act="toggleStar" data-id="' + esc(id) + '" title="Notebook" aria-label="Notebook">' + (st.starred ? ICON.starOn : ICON.star) + '</button>' +
      '<button class="icon-btn" data-act="speak" data-text="' + esc(FV.headwordPlain(w)) + '" title="Pronounce" aria-label="Pronounce">' + ICON.speaker + '</button>' +
      '</div></div>';

    html += '<div class="dhead"><div class="dword" lang="fr">' + FV.headword(w) + '</div>';
    if (w.ipa) html += '<div class="lphonetic" lang="fr">/' + esc(w.ipa) + '/</div>';
    html += '<div class="dmeta">';
    if (w.pos) html += '<span class="tag">' + esc(w.pos) + '</span>';
    if (w.gender) html += '<span class="tag">' + (w.gender === 'f' ? 'feminine' : 'masculine') + '</span>';
    if (w.plural) html += '<span class="tag" lang="fr">pl. ' + esc(w.plural) + '</span>';
    if (w.cefr) html += '<span class="tag">' + esc(w.cefr) + '</span>';
    if (st.lapses) html += '<span class="tag warn">' + st.lapses + ' lapse' + (st.lapses > 1 ? 's' : '') + '</span>';
    html += '</div></div>';

    html += '<div class="card"><div class="lmeaning">' + esc((w.en || []).join('; ') || '—') + '</div>';
    if (w.frDef) html += '<div class="lfrdef" lang="fr">' + esc(w.frDef) + '</div>';
    html += '</div>';

    if (w.falseFriends && w.falseFriends.length) {
      html += '<div class="card warn"><h4>False friends</h4>' + w.falseFriends.map(function (f) {
        return '<p><b>' + esc(f.en) + '</b> — ' + esc(f.note || '') + '</p>';
      }).join('') + '</div>';
    }

    if (w.examples && w.examples.length) {
      html += '<div class="card"><h4>Examples</h4><p class="note">Tap a word — or select it — to look it up without leaving the page.</p>' +
        w.examples.map(function (e, i) {
        var key = w.id + '|' + i;
        var fav = store.isFav(key);
        return (
          '<div class="lex">' +
          '<p class="lex-fr" data-lookup="1">' + tokenize(e.fr, w) + '</p>' +
          (e.en && store.state.settings.showExampleTrans ? '<p class="lex-en">' + esc(e.en) + '</p>' : '') +
          '<div class="lex-actions">' +
          '<button class="chip" data-act="speak" data-text="' + esc(e.fr) + '">' + ICON.speaker + ' Listen</button>' +
          '<button class="chip' + (fav ? ' on' : '') + '" data-act="favSentence" data-key="' + esc(key) + '" data-fr="' + esc(e.fr) + '" data-en="' + esc(e.en || '') + '" data-word="' + esc(w.id) + '">' + ICON.quote + (fav ? ' Saved' : ' Save') + '</button>' +
          (e.src ? '<span class="lex-src">' + esc(e.src) + (e.lic ? ' · ' + esc(e.lic) : '') + '</span>' : '') +
          '</div></div>'
        );
      }).join('') + '</div>';
    }

    if (w.roots && w.roots.length) {
      html += '<div class="card"><h4>Roots</h4>' + w.roots.map(function (r) {
        return '<p class="lroot"><b lang="fr">' + esc(r.root) + '</b>' + (r.note ? ' — ' + esc(r.note) : '') + '</p>';
      }).join('') + '</div>';
    }

    if (w.syn && w.syn.length) {
      html += '<div class="card"><h4>Synonyms</h4><div class="chips">' +
        w.syn.slice(0, 10).map(function (x) {
          var hit = store.list.filter(function (d) { return d.fr.toLowerCase() === x.toLowerCase(); })[0];
          return hit
            ? '<button class="chip" data-act="detail" data-id="' + esc(hit.id) + '" lang="fr">' + esc(x) + '</button>'
            : '<span class="chip static" lang="fr">' + esc(x) + '</span>';
        }).join('') + '</div></div>';
    }
    if (w.ant && w.ant.length) {
      html += '<div class="card"><h4>Opposites</h4><div class="chips">' +
        w.ant.slice(0, 10).map(function (x) {
          var hit = store.list.filter(function (d) { return d.fr.toLowerCase() === x.toLowerCase(); })[0];
          return hit
            ? '<button class="chip" data-act="detail" data-id="' + esc(hit.id) + '" lang="fr">' + esc(x) + '</button>'
            : '<span class="chip static" lang="fr">' + esc(x) + '</span>';
        }).join('') + '</div></div>';
    }

    if (w.derivatives && w.derivatives.length) {
      var ds = w.derivatives.map(function (d) { return store.entry(d); }).filter(Boolean);
      if (ds.length) {
        html += '<div class="card"><h4>Word family</h4><div class="chips">' + ds.map(function (d) {
          return '<button class="chip" data-act="detail" data-id="' + esc(d.id) + '" lang="fr">' + esc(FV.headwordPlain(d)) + '</button>';
        }).join('') + '</div></div>';
      }
    }

    if (w.conjugation && w.conjugation.tenses) {
      html += '<div class="card"><h4>Conjugation' + (w.conjugation.aux === 'être' ? ' · être' : ' · avoir') + '</h4>' +
        (w.generated ? '<p class="note">Derived by rule — verify before trusting it.</p>' : '') +
        FV.conjTable(w) +
        (w.conjugation.derivedForms
          ? '<p class="note">Subjunctive, past historic, imperative and participles are generated from the stem by rule.</p>'
          : '') +
        '</div>';
    }

    if (w.forms && w.forms.length) {
      html += '<div class="card"><h4>Forms seen in real text</h4><div class="chips">' +
        w.forms.slice(0, 40).map(function (f) {
          return '<span class="chip static" lang="fr">' + esc(f) + '</span>';
        }).join('') + '</div></div>';
    }

    html += '<div class="card"><h4>Your note</h4>' +
      '<textarea class="input" id="noteInput" rows="3" placeholder="Anything that helps you remember it">' + esc(st.note || '') + '</textarea>' +
      '<div class="row gap"><button class="btn sm primary" data-act="saveNote" data-id="' + esc(id) + '">Save note</button>' +
      (st.note ? '<button class="btn sm ghost" data-act="clearNote" data-id="' + esc(id) + '">Clear</button>' : '') +
      '</div></div>';

    html += '<div class="card"><h4>Actions</h4><div class="row gap wrap">' +
      '<button class="btn sm" data-act="openDict" data-id="' + esc(id) + '">Dictionary</button>' +
      '<button class="btn sm" data-act="detailSpell" data-id="' + esc(id) + '">Spell it</button>' +
      (st.stage === 'known'
        ? '<button class="btn sm" data-act="toggleKnown" data-id="' + esc(id) + '">Put back in the schedule</button>'
        : '<button class="btn sm" data-act="toggleKnown" data-id="' + esc(id) + '">Mark as known</button>') +
      '<button class="btn sm ghost" data-act="relearn" data-id="' + esc(id) + '">Reset to not-started</button>' +
      '</div></div>';

    return html + '</div>';
  };

  var STAGE_LABEL_SHORT = {
    new: 'not started',
    learning: 'learning',
    review: 'reviewing',
    done: 'mastered',
    known: 'marked known'
  };

  ACTIONS.back = function () {
    FV.back();
  };

  /* --------------------------------------------------------- word popup

     In the original, selecting a word in an example opens a native lookup
     sheet instead of replacing the page. This is the web equivalent: tap a
     word, or select it, and a bottom sheet shows the entry. "Full entry"
     still goes to the dictionary page. */

  var POP = null;
  var POP_ID = null;
  var POP_SEEN = '';

  function popHost() {
    if (!POP) POP = document.getElementById('wordpop');
    return POP;
  }

  function findEntry(raw) {
    var text = String(raw || '').trim();
    if (!text) return null;
    var low = text.toLowerCase();
    var forms = window.FV_FORMS || {};
    var id = forms[low] || forms[text];
    if (id && store.entry(id)) return store.entry(id);
    var direct = store.list.filter(function (w) {
      return w.fr.toLowerCase() === low;
    });
    return direct.length ? direct[0] : null;
  }

  function popHtml(w, seen) {
    var st = store.peek(w.id);
    var html = '<div class="wordpop-card" role="dialog" aria-modal="true" aria-label="Word lookup">';
    html += '<div class="wp-head"><div class="wp-title">' +
      '<b class="wp-word" lang="fr">' + FV.headword(w) + '</b>' +
      (w.ipa ? '<span class="wp-ipa" lang="fr">/' + esc(w.ipa) + '/</span>' : '') +
      '</div><button class="icon-btn" data-act="wordPopClose" aria-label="Close">' + ICON.close + '</button></div>';
    if (seen && seen.toLowerCase() !== w.fr.toLowerCase()) {
      html += '<p class="wp-seen">In the text: <b lang="fr">' + esc(seen) + '</b></p>';
    }
    html += '<p class="wp-gloss">' + esc((w.en || []).slice(0, 3).join('; ') || w.frDef || '—') + '</p>';
    html += '<div class="wp-meta">' +
      (w.pos ? '<span class="tag">' + esc(w.pos) + '</span>' : '') +
      (w.gender ? '<span class="tag">' + (w.gender === 'f' ? 'feminine' : 'masculine') + '</span>' : '') +
      (w.cefr ? '<span class="tag">' + esc(w.cefr) + '</span>' : '') +
      '</div>';
    html += '<div class="wp-actions">' +
      '<button class="btn sm primary" data-act="wordPopOpen" data-id="' + esc(w.id) + '">Full entry</button>' +
      '<button class="btn sm' + (st.starred ? ' on' : '') + '" data-act="wordPopStar" data-id="' + esc(w.id) + '">' +
      (st.starred ? 'Saved' : 'Save word') + '</button>' +
      '<button class="btn sm ghost" data-act="speak" data-text="' + esc(FV.headwordPlain(w)) + '" aria-label="Pronounce">' +
      ICON.speaker + '</button>' +
      '</div></div>';
    return html;
  }

  FV.lookup = function (raw) {
    var w = findEntry(raw);
    if (!w) {
      FV.toast('“' + String(raw || '').trim() + '” is not in the dictionary');
      return null;
    }
    POP_ID = w.id;
    POP_SEEN = String(raw || '').trim();
    var host = popHost();
    if (!host) {
      FV.go('detail', { id: w.id });
      return w;
    }
    host.innerHTML = popHtml(w, POP_SEEN);
    host.classList.add('show');
    document.body.classList.add('pop-open');
    return w;
  };

  FV.closeWordPop = function () {
    var host = popHost();
    if (!host) return;
    host.classList.remove('show');
    host.innerHTML = '';
    document.body.classList.remove('pop-open');
    POP_ID = null;
  };

  FV.wordPopOpen = function () {
    var host = popHost();
    return !!host && host.classList.contains('show');
  };

  ACTIONS.lookup = function (d) {
    FV.lookup(d.w);
  };

  ACTIONS.wordPopClose = function () {
    FV.closeWordPop();
  };

  ACTIONS.wordPopOpen = function (d) {
    FV.closeWordPop();
    if (FV.actions.openDict) FV.actions.openDict({ id: d.id });
    else FV.go('dictEntry', { id: d.id });
  };

  ACTIONS.wordPopStar = function (d) {
    var st = store.word(d.id);
    st.starred = !st.starred;
    store.save();
    if (POP_ID === d.id) {
      var w = store.entry(d.id);
      var host = popHost();
      if (w && host) host.innerHTML = popHtml(w, POP_SEEN);
    }
    FV.toast(st.starred ? 'Added to notebook' : 'Removed from notebook');
  };

  /* Selecting text inside a sentence opens the same sheet. The token buttons
     inside examples cover a plain tap; this covers a deliberate selection. */
  function selectedWord() {
    var sel = window.getSelection && window.getSelection();
    if (!sel || sel.isCollapsed) return null;
    var text = String(sel.toString() || '').trim();
    if (!text || text.length > 60) return null;
    if (!/^[A-Za-zÀ-ÿŒœÆ'’\- ]+$/.test(text)) return null;
    var node = sel.anchorNode;
    var el = node && (node.nodeType === 3 ? node.parentElement : node);
    if (!el || !el.closest || !el.closest('[data-lookup]')) return null;
    return text.split(/\s+/)[0];
  }

  function selectionLookup() {
    setTimeout(function () {
      var raw = selectedWord();
      if (!raw) return;
      FV.lookup(raw);
      var sel = window.getSelection && window.getSelection();
      if (sel) sel.removeAllRanges();
    }, 220);
  }

  if (typeof document !== 'undefined') {
    document.addEventListener('mouseup', selectionLookup);
    document.addEventListener('touchend', selectionLookup);
    var bindPop = function () {
      var host = popHost();
      if (!host || host.dataset.bound) return;
      host.dataset.bound = '1';
      host.addEventListener('click', function (e) {
        if (e.target === host) {
          FV.closeWordPop();
          return;
        }
        var t = e.target.closest('[data-act]');
        if (!t) return;
        var fn = FV.actions[t.dataset.act];
        if (fn) fn(t.dataset, t, e);
      });
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bindPop);
    else bindPop();
  }

  ACTIONS.saveNote = function (d) {
    var el = document.getElementById('noteInput');
    if (!el) return;
    store.word(d.id).note = el.value.trim().slice(0, 2000);
    store.save();
    FV.toast('Note saved');
    FV.render();
  };

  ACTIONS.clearNote = function (d) {
    store.word(d.id).note = '';
    store.save();
    FV.render();
  };

  ACTIONS.detailSpell = function (d) {
    FV.session.startSpell([d.id], 'spell', {});
    FV.go('spell');
  };

  /* -------------------------------------------------------------- player */

  var MODES = [
    ['word', 'Word only'],
    ['word+meaning', 'Word + meaning'],
    ['word+sentence', 'Word + sentence'],
    ['word+meaning+sentence', 'Everything']
  ];

  var SOURCES = [
    ['today', 'Today'],
    ['book', 'This book'],
    ['starred', 'Notebook'],
    ['wrong', 'Mistakes']
  ];

  function playlistFor(source) {
    if (source === 'starred') {
      return Object.keys(store.state.words).filter(function (id) {
        return store.state.words[id].starred && store.entry(id);
      });
    }
    if (source === 'wrong') {
      return Object.keys(store.state.words).filter(function (id) {
        var st = store.state.words[id];
        return (st.wrong > 0 || st.lapses > 0) && store.entry(id);
      });
    }
    if (source === 'book') return store.wordsOf(store.state.bookId).slice(0, 200);
    var plan = sched.plan(store.state.bookId);
    var ids = plan.reviews.concat(plan.news);
    return ids.length ? ids : store.wordsOf(store.state.bookId).slice(0, 60);
  }

  VIEWS.player = function () {
    var P = FV.player.state;
    var w = FV.player.current();
    var html = '<div class="page player">';
    html +=
      '<div class="lnav">' +
      '<button class="icon-btn" data-act="playerClose" title="Close" aria-label="Close">' + ICON.close + '</button>' +
      '<span class="lnav-count">' + (P.ids.length ? P.pos + 1 + ' / ' + P.ids.length : '0') + '</span>' +
      '<div class="lnav-right">' +
      '<button class="icon-btn' + (P.shuffle ? ' on' : '') + '" data-act="playerShuffle" title="Shuffle" aria-label="Shuffle">' + ICON.shuffle + '</button>' +
      '<button class="icon-btn" data-act="playerRepeat" title="Repeat" aria-label="Repeat">' + ICON.repeat + '</button>' +
      '</div></div>';

    html += '<div class="card"><div class="field"><span>Playlist</span><div class="seg">' +
      SOURCES.map(function (s) {
        return '<button class="seg-btn' + (s[0] === P.source ? ' on' : '') + '" data-act="playerSource" data-val="' + s[0] + '">' + esc(s[1]) + '</button>';
      }).join('') + '</div></div></div>';

    html += '<div class="card pcard">' +
      (w
        ? '<div class="dword" lang="fr">' + FV.headword(w) + '</div>' +
          (w.ipa ? '<div class="lphonetic" lang="fr">/' + esc(w.ipa) + '/</div>' : '') +
          '<div class="lmeaning">' + esc((w.en || []).join('; ')) + '</div>' +
          (w.examples && w.examples.length
            ? '<p class="lex-fr" lang="fr">' + esc(w.examples[P.pos % w.examples.length].fr) + '</p>' +
              '<p class="lex-en">' + esc(w.examples[P.pos % w.examples.length].en || '') + '</p>'
            : '')
        : '<p class="empty">Nothing queued.</p>') +
      '</div>';

    html += '<div class="pcontrols">' +
      '<button class="icon-btn lg" data-act="playerPrev" aria-label="Previous">' + ICON.prev + '</button>' +
      '<button class="icon-btn xl" data-act="playerToggle" aria-label="' + (P.playing ? 'Pause' : 'Play') + '">' + (P.playing ? ICON.pause : ICON.play) + '</button>' +
      '<button class="icon-btn lg" data-act="playerNext" aria-label="Next">' + ICON.next + '</button>' +
      '</div>';

    html += '<div class="card"><div class="field"><span>Content</span><div class="seg">' +
      MODES.map(function (m) {
        return '<button class="seg-btn' + (m[0] === P.mode ? ' on' : '') + '" data-act="playerMode" data-val="' + m[0] + '">' + esc(m[1]) + '</button>';
      }).join('') + '</div></div>' +
      '<p class="note">Repeat: <b>' + esc(P.repeat) + '</b>. Playback uses your system voice, so it stops if the page is hidden — the screen is kept awake while it plays.</p>' +
      '</div>';

    return html + '</div>';
  };

  ACTIONS.playerToggle = function () {
    var P = FV.player.state;
    if (P.playing) FV.player.pause();
    else FV.player.play();
    FV.render();
  };
  ACTIONS.playerNext = function () {
    FV.player.next();
    FV.render();
  };
  ACTIONS.playerPrev = function () {
    FV.player.prev();
    FV.render();
  };
  ACTIONS.playerMode = function (d) {
    FV.player.setMode(d.val);
    FV.render();
  };
  ACTIONS.playerRepeat = function () {
    var order = ['off', 'one', 'all'];
    var P = FV.player.state;
    FV.player.setRepeat(order[(order.indexOf(P.repeat) + 1) % order.length]);
    FV.render();
  };
  ACTIONS.playerShuffle = function () {
    var P = FV.player.state;
    FV.player.start(P.ids, { source: P.source, shuffle: !P.shuffle, mode: P.mode, repeat: P.repeat });
    FV.render();
  };
  ACTIONS.playerSource = function (d) {
    var ids = playlistFor(d.val);
    if (!ids.length) {
      FV.toast('Nothing in that playlist yet');
      return;
    }
    var P = FV.player.state;
    FV.player.start(ids, { source: d.val, mode: P.mode, repeat: P.repeat });
    FV.render();
  };
  ACTIONS.playerClose = function () {
    FV.player.stop();
    FV.go('home');
  };

  /* ---------------------------------------------------------- skim mode */

  var SK = { ids: [], pos: 0 };

  function speakerBtn(text) {
    return (
      '<button class="lword-speaker" data-act="speak" data-text="' + esc(text) +
      '" title="Pronounce" aria-label="Pronounce">' + ICON.speaker + '</button>'
    );
  }

  VIEWS.swipe = function () {
    if (!SK.ids.length) {
      SK.ids = store.wordsOf(store.state.bookId).slice(0, 300);
      SK.pos = 0;
    }
    var id = SK.ids[SK.pos];
    var w = id ? store.entry(id) : null;
    if (!w) return '<div class="page"><p class="empty">Nothing to skim.</p></div>';
    var st = store.peek(id);
    var total = SK.ids.length;
    var html = '<div class="learn immersive skim">';
    html +=
      '<div class="lnav">' +
      '<button class="icon-btn" data-act="skimClose" aria-label="Close">' + ICON.close + '</button>' +
      '<span class="lnav-count">' + (SK.pos + 1) + ' / ' + total + '</span>' +
      '<div class="lnav-right">' +
      '<button class="icon-btn' + (st.starred ? ' on' : '') + '" data-act="toggleStar" data-id="' + esc(id) + '" aria-label="Notebook">' + (st.starred ? ICON.starOn : ICON.star) + '</button>' +
      '<button class="icon-btn" data-act="detail" data-id="' + esc(id) + '" aria-label="Details">' + ICON.more + '</button>' +
      '</div></div>';
    html += '<div class="lcard skimcard">' +
      '<div class="lword"><div class="lword-main"><div class="lword-text" lang="fr">' + FV.headword(w) + '</div>' +
      speakerBtn(FV.headwordPlain(w)) + '</div>' + (w.ipa ? '<div class="lphonetic" lang="fr">/' + esc(w.ipa) + '/</div>' : '') + '</div>' +
      '<div class="lanswer"><div class="lmeaning">' + esc((w.en || []).join('; ')) + '</div>' +
      (w.frDef ? '<div class="lfrdef" lang="fr">' + esc(w.frDef) + '</div>' : '') +
      '</div>' +
      (w.examples && w.examples.length
        ? '<p class="lex-fr" lang="fr">' + esc(w.examples[0].fr) + '</p><p class="lex-en">' + esc(w.examples[0].en || '') + '</p>'
        : '') +
      '</div>';
    html +=
      '<div class="lbar">' +
      '<button class="lbtn reveal" data-act="skimLeft">Not yet<kbd>←</kbd></button>' +
      '<button class="lbtn know" data-act="skimRight">Got it<kbd>→</kbd></button>' +
      '</div>' +
      '<p class="lnote">Skimming does not touch your review schedule. “Not yet” adds the word to your notebook; “Got it” marks it known.</p>';
    return html + '</div>';
  };

  function skimStep(dir) {
    var id = SK.ids[SK.pos];
    if (!id) return;
    if (dir > 0) sched.markKnown(id);
    else store.word(id).starred = true;
    store.save();
    if (SK.pos + 1 < SK.ids.length) SK.pos += 1;
    else {
      FV.toast('End of the book');
      SK.ids = [];
      FV.go('home');
    }
  }

  ACTIONS.skimLeft = function () {
    skimStep(-1);
    FV.render();
  };
  ACTIONS.skimRight = function () {
    skimStep(1);
    FV.render();
  };
  ACTIONS.skimClose = function () {
    SK.ids = [];
    FV.go('home');
  };

  FV.uiAux = { tokenize: tokenize, searchIndex: searchIndex, playlistFor: playlistFor };
})();
