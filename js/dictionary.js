/* Collins-style dictionary: browse page, entry page, and the merge between
   the corpus data (words.js) and the hand-written grammar layer (grammar.js,
   pairs.js). Card only — it never touches the schedule. */
(function () {
  'use strict';

  var FV = window.FV;
  var store = FV.store;
  var esc = FV.esc;
  var ICON = FV.ICON;
  var G = window.FV_GRAMMAR || { entries: {}, pairs: {}, groups: [], pairGroups: [] };
  var VIEWS = (FV.views = FV.views || {});
  var ACTIONS = (FV.actions = FV.actions || {});

  function pairOf(id) {
    return (G.pairs && G.pairs[id]) || null;
  }

  function gramOf(id) {
    return (G.entries && G.entries[id]) || null;
  }

  /* One shape for three sources: a word, a hand-written entry, a pair. */
  function resolve(id) {
    var p = pairOf(id);
    var g = gramOf(id);
    var w = store.entry(id);
    if (!p && !g && !w) return null;
    return {
      id: id,
      pair: p,
      gram: g,
      word: w,
      fr: p ? p.fr : (g && g.fr) || (w && w.fr) || id,
      pos: p ? p.pos : (g && g.pos) || (w && w.pos) || '',
      ipa: (g && g.ipa) || (w && w.ipa) || '',
      gloss: p ? p.gloss : ''
    };
  }

  function entryIds() {
    var out = [];
    var seen = {};
    function add(id) {
      if (!id || seen[id] || !resolve(id)) return;
      seen[id] = 1;
      out.push(id);
    }
    (G.groups || []).forEach(function (grp) {
      (grp.ids || []).forEach(add);
    });
    Object.keys(G.entries || {}).forEach(add);
    Object.keys(G.pairs || {}).forEach(add);
    return out;
  }

  var FUNCTION_IDS = (function () {
    var set = {};
    (G.groups || []).forEach(function (g) {
      (g.ids || []).forEach(function (id) {
        set[id] = 1;
      });
    });
    return set;
  })();

  function noteIds() {
    return Object.keys(G.entries || {}).filter(function (id) {
      return !FUNCTION_IDS[id] && resolve(id);
    });
  }

  /* ------------------------------------------------------------- matching */

  function textOf(rec) {
    var bits = [rec.fr, rec.pos, rec.gloss];
    var p = rec.pair;
    var g = rec.gram;
    var w = rec.word;
    if (p) {
      (p.uses || []).forEach(function (u) {
        bits.push(u.form, u.gloss, u.ex && u.ex.fr, u.ex && u.ex.en);
      });
      if (p.note) bits.push(p.note.title, p.note.text);
    }
    if (g) {
      (g.senses || []).forEach(function (s) {
        bits.push(s.label, s.gloss, s.ex && s.ex.fr, s.ex && s.ex.en);
      });
      (g.notes || []).forEach(function (n) {
        bits.push(n.title, n.text);
      });
      bits = bits.concat(g.patterns || []);
    }
    if (w) {
      bits = bits.concat(w.en || []);
    }
    return bits.filter(Boolean).join(' ').toLowerCase();
  }

  function matches(id, q) {
    var rec = resolve(id);
    if (!rec) return false;
    return textOf(rec).indexOf(q) >= 0;
  }

  /* Extra search rows: pairs and standalone function words. A word that has
     a grammar note is already returned by the normal word search, so it is
     not repeated here. */
  function match(q) {
    var low = String(q || '').toLowerCase().trim();
    if (!low) return [];
    var out = [];
    Object.keys(G.pairs || {}).forEach(function (id) {
      if (matches(id, low)) out.push({ kind: 'pair', id: id });
    });
    Object.keys(G.entries || {}).forEach(function (id) {
      if (store.entry(id)) return;
      if (matches(id, low)) out.push({ kind: 'entry', id: id });
    });
    return out;
  }

  /* -------------------------------------------------------------- helpers */

  function firstNote(id) {
    var g = gramOf(id);
    var p = pairOf(id);
    if (p && p.gloss) return p.gloss;
    if (p && p.uses && p.uses.length) return p.uses.map(function (u) {
      return u.gloss;
    }).join(' / ');
    if (g && g.senses && g.senses.length) return g.senses[0].gloss;
    var w = store.entry(id);
    if (w && w.en && w.en.length) return w.en.slice(0, 2).join('; ');
    if (g && g.notes && g.notes.length) return g.notes[0].title;
    return '';
  }

  function row(id, sub) {
    var rec = resolve(id);
    if (!rec) return '';
    return (
      '<div class="row-item">' +
      '<button class="row-main" data-act="openDict" data-id="' + esc(id) + '">' +
      '<b lang="fr">' + esc(rec.fr) + '</b>' +
      '<span>' + esc(sub || firstNote(id)) + '</span>' +
      '<span class="row-meta">' + esc(rec.pos) + '</span>' +
      '</button></div>'
    );
  }

  function chips(ids) {
    return ids
      .map(function (id) {
        var rec = resolve(id);
        if (!rec) return '';
        return '<button class="chip" data-act="openDict" data-id="' + esc(id) + '" lang="fr">' + esc(rec.fr) + '</button>';
      })
      .join('');
  }

  /* Noun gender by suffix, computed from this dictionary rather than asserted. */
  var SUFFIXES = [
    ['tion', 'f'], ['sion', 'f'], ['té', 'f'], ['ure', 'f'], ['ette', 'f'],
    ['ance', 'f'], ['ence', 'f'], ['esse', 'f'], ['ie', 'f'], ['euse', 'f'],
    ['ment', 'm'], ['age', 'm'], ['isme', 'm'], ['eau', 'm'], ['ier', 'm'],
    ['oir', 'm'], ['in', 'm'], ['on', 'm'], ['et', 'm'], ['at', 'm']
  ];

  function suffixTip(w) {
    if (!w || w.pos !== 'n' || !w.gender) return '';
    var low = String(w.fr || '').toLowerCase();
    for (var i = 0; i < SUFFIXES.length; i++) {
      var suf = SUFFIXES[i][0];
      var g = SUFFIXES[i][1];
      if (low.length <= suf.length + 2 || low.slice(-suf.length) !== suf) continue;
      var total = 0;
      var same = 0;
      store.list.forEach(function (x) {
        if (x.pos !== 'n' || !x.gender) return;
        var f = String(x.fr || '').toLowerCase();
        if (f.slice(-suf.length) !== suf) return;
        total += 1;
        if (x.gender === g) same += 1;
      });
      if (total < 8) continue;
      var pct = Math.round((same / total) * 100);
      var follows = w.gender === g;
      return (
        '<div class="dnote tip"><span class="ni">💡</span><div>' +
        '<b>Suffix clue</b><p>' + same + ' of ' + total + ' nouns ending in <code>-' + suf +
        '</code> are ' + (g === 'f' ? 'feminine' : 'masculine') + ' (' + pct + '%). ' +
        (follows ? 'This one follows the pattern.' : 'This one is an exception.') +
        '</p></div></div>'
      );
    }
    return '';
  }

  function formsTable(w) {
    if (!w || w.pos !== 'adj' || !FV.conjugate) return '';
    var f = FV.conjugate.adjectiveForms(w.fr);
    if (!f) return '';
    return (
      '<details class="dfold"><summary>Forms</summary>' +
      '<table class="dforms"><thead><tr><th></th><th>singular</th><th>plural</th></tr></thead><tbody>' +
      '<tr><th>masc.</th><td lang="fr">' + esc(f.ms) + '</td><td lang="fr">' + esc(f.mp) + '</td></tr>' +
      '<tr><th>fem.</th><td lang="fr">' + esc(f.fs) + '</td><td lang="fr">' + esc(f.fp) + '</td></tr>' +
      '</tbody></table></details>'
    );
  }

  function inflection(w) {
    if (!w) return '';
    var bits = [];
    if (w.pos === 'n') {
      if (w.article) bits.push(w.article + (w.article.slice(-1) === "'" ? '' : ' ') + w.fr);
      if (w.gender) bits.push(w.gender === 'f' ? 'feminine' : 'masculine');
      if (w.plural) bits.push('pl. ' + w.plural);
    } else if (w.pos === 'adj') {
      var f = FV.conjugate && FV.conjugate.adjectiveForms(w.fr);
      if (f) {
        bits.push('f. ' + f.fs);
        bits.push('m.pl. ' + f.mp);
        bits.push('f.pl. ' + f.fp);
      }
    } else if (w.pos === 'v' && w.conjugation) {
      if (w.conjugation.aux) bits.push('aux. ' + w.conjugation.aux);
      if (w.conjugation.pp) bits.push('pp. ' + w.conjugation.pp);
    }
    return bits.length ? '<p class="dinf">' + bits.map(function (b) {
      return '<span>' + esc(b) + '</span>';
    }).join('') + '</p>' : '';
  }

  function notesHtml(rec) {
    var list = [];
    if (rec.pair && rec.pair.note) list.push(rec.pair.note);
    if (rec.gram && rec.gram.notes) list = list.concat(rec.gram.notes);
    return list
      .map(function (n) {
        var warn = n.kind === 'warn';
        return (
          '<div class="dnote ' + (warn ? 'warn' : 'tip') + '">' +
          '<span class="ni">' + (warn ? '⚠' : '💡') + '</span>' +
          '<div><b>' + esc(n.title || '') + '</b><p>' + esc(n.text || '') + '</p></div></div>'
        );
      })
      .join('');
  }

  function sensesHtml(rec) {
    var list = [];
    if (rec.pair) {
      list = (rec.pair.uses || []).map(function (u) {
        return { label: u.form, gloss: u.gloss, ex: u.ex };
      });
    } else if (rec.gram && rec.gram.senses && rec.gram.senses.length) {
      list = rec.gram.senses;
    } else if (rec.word && rec.word.en) {
      list = rec.word.en.map(function (g) {
        return { gloss: g };
      });
    }
    if (!list.length) return '';
    return (
      '<ol class="senses">' +
      list
        .map(function (s, i) {
          return (
            '<li class="sense"><span class="sn">' + (i + 1) + '.</span><div class="sbody">' +
            (s.label ? '<span class="slabel">' + esc(s.label) + '</span> ' : '') +
            '<b>' + esc(s.gloss || '') + '</b>' +
            (s.ex
              ? '<p class="sex"><span lang="fr">' + esc(s.ex.fr) + '</span>' +
                (s.ex.en ? '<span class="str">' + esc(s.ex.en) + '</span>' : '') + '</p>'
              : '') +
            '</div></li>'
          );
        })
        .join('') +
      '</ol>'
    );
  }

  function patternsHtml(rec) {
    var pats = (rec.gram && rec.gram.patterns) || [];
    if (!pats.length) return '';
    return (
      '<div class="dpat"><h4>Patterns</h4><div class="chips">' +
      pats.map(function (p) {
        return '<span class="chip static" lang="fr">' + esc(p) + '</span>';
      }).join('') +
      '</div></div>'
    );
  }

  function pairsForWord(w) {
    if (!w) return [];
    return Object.keys(G.pairs || {}).filter(function (id) {
      var p = G.pairs[id];
      var first = String(p.fr || '').split(/[ \/]/)[0];
      return first === w.fr;
    });
  }

  function renderEntry(rec) {
    var w = rec.word;
    var html = '<div class="dentry card">';

    html += '<div class="dhead"><span class="dword" lang="fr">' + esc(rec.fr) + '</span>';
    if (rec.ipa) html += '<span class="dipa" lang="fr">/' + esc(rec.ipa) + '/</span>';
    html += '</div>';
    if (rec.pos) html += '<div class="dpos">' + esc(rec.pos) + '</div>';
    if (w) html += inflection(w);

    if (rec.pair) {
      html += '<p class="dgloss">' + esc(rec.pair.gloss || '') + '</p>';
    }

    html += sensesHtml(rec);
    html += notesHtml(rec);
    html += patternsHtml(rec);
    if (w) html += suffixTip(w);

    var related = [];
    if (rec.pair && rec.pair.related) related = related.concat(rec.pair.related);
    if (rec.gram && rec.gram.related) related = related.concat(rec.gram.related);
    var wordPairs = w ? pairsForWord(w) : [];
    wordPairs.forEach(function (id) {
      if (related.indexOf(id) < 0) related.push(id);
    });
    if (related.length) {
      html += '<div class="drel"><h4>Related patterns</h4><div class="chips">' + chips(related) + '</div></div>';
    }

    if (w && w.examples && w.examples.length && FV.studyView) {
      html += FV.studyView.examplesHtml(w, 4);
    }

    if (w && ((w.syn && w.syn.length) || (w.ant && w.ant.length))) {
      var syn = (w.syn || []).slice(0, 8);
      var ant = (w.ant || []).slice(0, 8);
      html += '<div class="drel"><h4>Synonyms</h4><div class="chips">' +
        syn.map(function (x) {
          var hit = store.list.filter(function (d) {
            return d.fr.toLowerCase() === x.toLowerCase();
          })[0];
          return hit
            ? '<button class="chip" data-act="openDict" data-id="' + esc(hit.id) + '" lang="fr">' + esc(x) + '</button>'
            : '<span class="chip static" lang="fr">' + esc(x) + '</span>';
        }).join('') + '</div>';
      if (ant.length) {
        html += '<h4>Opposites</h4><div class="chips">' +
          ant.map(function (x) {
            var hit = store.list.filter(function (d) {
              return d.fr.toLowerCase() === x.toLowerCase();
            })[0];
            return hit
              ? '<button class="chip" data-act="openDict" data-id="' + esc(hit.id) + '" lang="fr">' + esc(x) + '</button>'
              : '<span class="chip static" lang="fr">' + esc(x) + '</span>';
          }).join('') + '</div>';
      }
      html += '</div>';
    }

    if (w) html += formsTable(w);

    if (w && w.conjugation && w.conjugation.tenses) {
      html += '<details class="dfold"><summary>Conjugation' +
        (w.conjugation.aux === 'être' ? ' · être' : ' · avoir') + '</summary>' +
        (w.generated ? '<p class="note">Derived by rule — verify before trusting it.</p>' : '') +
        FV.conjTable(w) + '</details>';
    }

    var actions = '';
    /* Function words are reference-only; they are not vocabulary cards. */
    var FUNCTION_POS = { art: 1, prep: 1, pron: 1, conj: 1, num: 1, interj: 1 };
    if (w && !FUNCTION_POS[w.pos]) {
      actions += '<button class="btn sm" data-act="detail" data-id="' + esc(rec.id) + '">Study card</button>';
    }
    actions += '<button class="btn sm ghost" data-act="speak" data-text="' + esc(w ? FV.headwordPlain(w) : rec.fr) + '">' + ICON.speaker + ' Pronounce</button>';
    html += '<div class="row gap wrap dactions">' + actions + '</div>';

    return html + '</div>';
  }

  /* ---------------------------------------------------------------- views */

  VIEWS.dictEntry = function (params) {
    var rec = resolve((params && params.id) || '');
    if (!rec) return '<div class="page"><p class="empty">That entry is not in the dictionary.</p></div>';
    var html = '<div class="page dictentry">';
    html +=
      '<div class="lnav">' +
      '<button class="icon-btn" data-act="back" title="Back" aria-label="Back">' + ICON.back + '</button>' +
      '<span class="lnav-count">Dictionary</span>' +
      '<div class="lnav-right">' +
      '<button class="icon-btn" data-act="speak" data-text="' +
      esc(rec.word ? FV.headwordPlain(rec.word) : rec.fr) + '" title="Pronounce" aria-label="Pronounce">' + ICON.speaker + '</button>' +
      '<button class="icon-btn" data-go="search" title="Search" aria-label="Search">' + ICON.search + '</button>' +
      '</div></div>';
    html += renderEntry(rec);
    html += '<p class="lnote">Dictionary entries are reference cards. They never change your review schedule.</p>';
    return html + '</div>';
  };

  VIEWS.dictionary = function (params) {
    var q = String((params && params.q) || '').trim().toLowerCase();
    var totalPairs = Object.keys(G.pairs || {}).length;
    var totalFn = (G.groups || []).reduce(function (n, g) {
      return n + (g.ids || []).length;
    }, 0);
    var notes = noteIds();

    var html = '<div class="page dictionary">';
    html += '<h1>Dictionary</h1>';
    html += '<p class="sub">Function words and verb patterns, with the rules a word list cannot show. ' +
      totalFn + ' function words, ' + totalPairs + ' contrast pairs, ' + notes.length + ' word patterns.</p>';
    html += '<input class="input" id="dictFilter" placeholder="Filter: penser, dont, depuis, merci…" value="' +
      esc((params && params.q) || '') + '" data-input-act="filterDict" autocomplete="off">';

    html += '<div class="dnav chips">' +
      '<a class="chip" href="#dict-pairs">Contrast pairs</a>' +
      '<a class="chip" href="#dict-function">Function words</a>' +
      '<a class="chip" href="#dict-words">Word patterns</a>' +
      '</div>';

    var shown = 0;
    var pairHtml = '';

    (G.pairGroups || []).forEach(function (grp) {
      var ids = Object.keys(G.pairs || {}).filter(function (id) {
        return G.pairs[id].group === grp.id && (!q || matches(id, q));
      });
      if (!ids.length) return;
      shown += ids.length;
      pairHtml += '<h3 class="dsub">' + esc(grp.name) + '</h3><div class="list dense">' +
        ids.map(function (id) { return row(id); }).join('') + '</div>';
    });
    if (pairHtml) html += '<h2 id="dict-pairs">Contrast pairs</h2>' + pairHtml;

    var fnHtml = '';
    (G.groups || []).forEach(function (grp) {
      var ids = (grp.ids || []).filter(function (id) {
        return !q || matches(id, q);
      });
      if (!ids.length) return;
      shown += ids.length;
      fnHtml += '<h3 class="dsub">' + esc(grp.name) + '</h3><div class="list dense">' +
        ids.map(function (id) { return row(id); }).join('') + '</div>';
    });
    if (fnHtml) html += '<h2 id="dict-function">Function words</h2>' + fnHtml;

    var noteRows = notes.filter(function (id) {
      return !q || matches(id, q);
    });
    if (noteRows.length) {
      shown += noteRows.length;
      html += '<h2 id="dict-words">Word patterns</h2><div class="list dense">' + noteRows.map(function (id) {
        var g = gramOf(id);
        var sub = g && g.notes && g.notes.length ? g.notes[0].title : firstNote(id);
        return row(id, sub);
      }).join('') + '</div>';
    }

    if (!shown) {
      html += '<p class="empty">Nothing matches “' + esc((params && params.q) || '') + '”.</p>';
    }

    return html + '</div>';
  };

  /* -------------------------------------------------------------- actions */

  ACTIONS.openDict = function (d) {
    FV.go('dictEntry', { id: d.id });
  };

  ACTIONS.filterDict = FV.debounce(function (d, el) {
    var pos = el.selectionStart;
    FV.go('dictionary', { q: el.value });
    var again = document.getElementById('dictFilter');
    if (again) {
      again.focus();
      try {
        again.setSelectionRange(pos, pos);
      } catch (e) {}
    }
  }, 180);

  FV.dict = {
    resolve: resolve,
    match: match,
    ids: entryIds,
    count: function () {
      return {
        pairs: Object.keys(G.pairs || {}).length,
        functionWords: (G.groups || []).reduce(function (n, g) {
          return n + (g.ids || []).length;
        }, 0),
        notes: noteIds().length
      };
    }
  };
})();
