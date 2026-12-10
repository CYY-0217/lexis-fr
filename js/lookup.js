/* Pull-down lookup drawer.

   The handle only exists on a study card. Before the card is answered it is
   locked and explains why; after the answer it opens this searchable drawer.
   Opening, searching and closing never grade, advance or reschedule. */
(function () {
  'use strict';

  var FV = window.FV;
  var store = FV.store;
  var esc = FV.esc;
  var ICON = FV.ICON;
  var ACTIONS = (FV.actions = FV.actions || {});

  var LK = { open: false, view: 'list', id: null, query: '' };
  var host = null;
  var pull = { el: null, surface: null, startY: 0, dy: 0, active: false, justDragged: false };

  function drawer() {
    if (!host) host = document.getElementById('lookup');
    return host;
  }

  function currentWord() {
    var S = FV.session.current;
    if (!S || S.mode !== 'study') return '';
    var id = S.readonly && S.prevId ? S.prevId : S.queue[0];
    var w = id && store.entry(id);
    return w ? w.fr : '';
  }

  function selectedText() {
    var sel = window.getSelection && window.getSelection();
    if (!sel || sel.isCollapsed) return '';
    var text = String(sel.toString() || '').trim();
    if (!text || text.length > 40) return '';
    if (!/^[A-Za-zÀ-ÿŒœÆ'’\-]+$/.test(text)) return '';
    var node = sel.anchorNode;
    var el = node && (node.nodeType === 3 ? node.parentElement : node);
    if (!el || !el.closest || !el.closest('.lcard')) return '';
    return text;
  }

  function exactId(text) {
    var low = String(text || '').trim().toLowerCase();
    if (!low) return null;
    var forms = window.FV_FORMS || {};
    if (forms[low] && store.entry(forms[low])) return forms[low];
    var direct = store.list.filter(function (w) {
      return w.fr.toLowerCase() === low;
    });
    return direct.length ? direct[0].id : null;
  }

  function listHtml() {
    if (!LK.query) return '<p class="empty">Type a French or English word.</p>';
    var words = FV.uiAux.searchIndex(LK.query).slice(0, 25);
    if (!words.length) {
      return '<p class="empty">No match in this dictionary. It holds the 2000 A1–A2 core words.</p>';
    }
    return (
      '<p class="lk-count">' + words.length + ' result' + (words.length === 1 ? '' : 's') +
      (words.length === 25 ? ' · first 25' : '') + '</p>' +
      '<div class="lk-list">' +
      words.map(function (w) {
        return (
          '<button class="lk-row" data-act="lkPick" data-id="' + esc(w.id) + '">' +
          '<span class="lk-row-main"><b lang="fr">' + FV.headword(w) + '</b>' +
          '<span>' + esc((w.en || []).slice(0, 2).join('; ')) + '</span></span>' +
          '<span class="lk-meta">' + esc(w.pos || '') + '</span>' +
          '</button>'
        );
      }).join('') +
      '</div>'
    );
  }

  function detailHtml() {
    var w = LK.id && store.entry(LK.id);
    if (!w) return listHtml();
    var st = store.peek(w.id);
    var html = '<div class="lk-detail">';
    html += '<div class="lk-wordhead"><b lang="fr">' + FV.headword(w) + '</b>' +
      (w.ipa ? '<span class="lk-ipa" lang="fr">/' + esc(w.ipa) + '/</span>' : '') + '</div>';
    html += '<div class="lk-tags">' +
      (w.pos ? '<span class="tag">' + esc(w.pos) + '</span>' : '') +
      (w.gender ? '<span class="tag">' + (w.gender === 'f' ? 'feminine' : 'masculine') + '</span>' : '') +
      (w.cefr ? '<span class="tag">' + esc(w.cefr) + '</span>' : '') +
      '</div>';
    html += '<p class="lk-gloss">' + esc((w.en || []).slice(0, 3).join('; ') || w.frDef || '—') + '</p>';
    html += '<div class="lk-actions">' +
      '<button class="btn sm primary" data-act="lkFull" data-id="' + esc(w.id) + '">Full entry</button>' +
      '<button class="btn sm' + (st.starred ? ' on' : '') + '" data-act="lkSave" data-id="' + esc(w.id) + '">' +
      (st.starred ? 'Saved' : 'Save word') + '</button>' +
      '<button class="btn sm ghost" data-act="speak" data-text="' + esc(FV.headwordPlain(w)) + '" aria-label="Pronounce">' +
      ICON.speaker + '</button>' +
      (LK.query ? '<button class="btn sm ghost" data-act="lkBack">Back to results</button>' : '') +
      '</div></div>';
    return html;
  }

  function body() {
    var b = document.getElementById('lkBody');
    if (!b) return;
    b.innerHTML = LK.view === 'detail' ? detailHtml() : listHtml();
  }

  /* iOS keeps the layout viewport at full height when the keyboard opens;
     the visual viewport is the part actually on screen. Pin the sheet to it
     so the input does not jump above the notch or hide behind the keyboard. */
  function syncViewport() {
    var h = drawer();
    if (!h) return;
    var vv = window.visualViewport;
    h.style.top = (vv ? vv.offsetTop : 0) + 'px';
    h.style.left = (vv ? vv.offsetLeft : 0) + 'px';
    h.style.width = (vv ? vv.width : window.innerWidth) + 'px';
    h.style.height = (vv ? vv.height : window.innerHeight) + 'px';
    h.style.bottom = 'auto';
  }

  function onViewport() {
    if (LK.open) syncViewport();
  }

  function bindViewport(on) {
    if (on === !!LK.vpBound) return;
    LK.vpBound = on;
    if (window.visualViewport) {
      if (on) {
        window.visualViewport.addEventListener('resize', onViewport);
        window.visualViewport.addEventListener('scroll', onViewport);
      } else {
        window.visualViewport.removeEventListener('resize', onViewport);
        window.visualViewport.removeEventListener('scroll', onViewport);
      }
    }
    if (on) window.addEventListener('resize', onViewport);
    else window.removeEventListener('resize', onViewport);
  }

  function render() {
    var h = drawer();
    if (!h) return;
    h.innerHTML =
      '<div class="lookup-card" role="dialog" aria-modal="true" aria-label="Look up a word">' +
      '<div class="lk-head">' +
      '<input id="lkInput" class="input" type="text" placeholder="French or English" autocomplete="off" ' +
      'autocapitalize="off" autocorrect="off" spellcheck="false" value="' + esc(LK.query) + '" aria-label="Search the dictionary">' +
      '<button class="icon-btn" data-act="lkClose" aria-label="Close">' + ICON.close + '</button>' +
      '</div>' +
      '<div class="lk-body" id="lkBody">' + (LK.view === 'detail' ? detailHtml() : listHtml()) + '</div>' +
      '</div>';
  }

  function open(prefill) {
    if (!FV.session.canLookup()) {
      FV.toast('Answer first — the dictionary unlocks after you grade this card', 2600);
      return false;
    }
    if (FV.closeWordPop) FV.closeWordPop();
    var text = String(prefill || selectedText() || currentWord() || '').trim();
    LK.open = true;
    LK.query = text;
    LK.view = 'list';
    LK.id = null;
    var exact = exactId(text);
    if (exact) {
      LK.view = 'detail';
      LK.id = exact;
    }
    render();
    var h = drawer();
    if (h) h.classList.add('show');
    document.body.classList.add('pop-open');
    bindViewport(true);
    syncViewport();
    /* The keyboard animates in after focus; keep the sheet pinned while it
       settles instead of chasing the layout once. */
    setTimeout(syncViewport, 80);
    setTimeout(syncViewport, 320);
    return true;
  }

  function close() {
    var h = drawer();
    if (h) {
      h.classList.remove('show');
      h.innerHTML = '';
      h.style.top = '';
      h.style.left = '';
      h.style.width = '';
      h.style.height = '';
      h.style.bottom = '';
    }
    bindViewport(false);
    LK.open = false;
    LK.id = null;
    if (!(FV.wordPopOpen && FV.wordPopOpen())) document.body.classList.remove('pop-open');
  }

  FV.openLookup = open;
  FV.closeLookup = close;
  FV.lookupOpen = function () {
    return !!LK.open;
  };

  /* --------------------------------------------------------------- actions */

  ACTIONS.pullLookup = function () {
    if (pull.justDragged) {
      pull.justDragged = false;
      return;
    }
    if (!FV.session.canLookup()) {
      FV.toast('Answer first — the dictionary unlocks after you grade this card', 2600);
      return;
    }
    FV.openLookup();
  };

  ACTIONS.lkClose = function () {
    FV.closeLookup();
  };

  ACTIONS.lkPick = function (d) {
    LK.id = d.id;
    LK.view = 'detail';
    body();
  };

  ACTIONS.lkBack = function () {
    LK.view = 'list';
    LK.id = null;
    body();
  };

  ACTIONS.lkSave = function (d) {
    var st = store.word(d.id);
    st.starred = !st.starred;
    store.save();
    body();
    FV.toast(st.starred ? 'Added to notebook' : 'Removed from notebook');
  };

  ACTIONS.lkFull = function (d) {
    FV.closeLookup();
    if (FV.actions.openDict) FV.actions.openDict({ id: d.id });
    else FV.go('dictEntry', { id: d.id });
  };

  /* --------------------------------------------------------------- events */

  function bind() {
    var h = drawer();
    if (h && !h.dataset.bound) {
      h.dataset.bound = '1';
      h.addEventListener('click', function (e) {
        if (e.target === h) {
          FV.closeLookup();
          return;
        }
        var t = e.target.closest('[data-act]');
        if (!t) return;
        var fn = FV.actions[t.dataset.act];
        if (fn) fn(t.dataset, t, e);
      });
      h.addEventListener('input', function (e) {
        if (!e.target || e.target.id !== 'lkInput') return;
        LK.query = e.target.value;
        LK.view = 'list';
        LK.id = null;
        body();
      });
      h.addEventListener('keydown', function (e) {
        /* Escape is handled once, at document level, before the study-card
           Escape handler. Handling it here too would let the session quit. */
        if (e.key === 'Enter' && e.target && e.target.id === 'lkInput') {
          var first = FV.uiAux.searchIndex(e.target.value)[0];
          if (first) {
            LK.id = first.id;
            LK.view = 'detail';
            body();
          }
        }
      });
    }

    /* The handle is the only drag surface — the card itself must keep
       scrolling normally. */
    document.addEventListener('pointerdown', function (e) {
      if (e.button !== undefined && e.button !== 0) return;
      var handle = e.target.closest && e.target.closest('.pull-handle');
      var surface = null;
      var visual = null;
      if (handle) {
        surface = handle;
        visual = handle;
      } else if (store.state.settings.pullLookup !== false && FV.session.canLookup()) {
        /* Swiping down on the card itself should also work, but only when the
           page is at the top — otherwise it is a normal scroll gesture. */
        var card = e.target.closest('.lcard');
        var sc = document.scrollingElement || document.documentElement;
        var atTop = (window.scrollY || sc.scrollTop || 0) <= 1;
        var blocked = !!e.target.closest('button, input, textarea, .tw, .opt, .acc, a');
        if (card && atTop && !blocked) {
          surface = card;
          visual = document.querySelector('.pull-handle');
        }
      }
      if (!surface) return;
      pull.surface = surface;
      pull.el = visual;
      pull.ready = FV.session.canLookup();
      pull.startY = e.clientY;
      pull.dy = 0;
      pull.active = true;
      if (visual) visual.classList.add('dragging');
      try {
        surface.setPointerCapture(e.pointerId);
      } catch (err) {}
    }, { passive: false });

    document.addEventListener('pointermove', function (e) {
      if (!pull.active) return;
      var dy = Math.max(0, e.clientY - pull.startY);
      pull.dy = dy;
      if (pull.el) {
        var move = pull.ready ? Math.min(dy, 92) : Math.min(dy * 0.25, 22);
        pull.el.style.transform = 'translateY(' + move + 'px)';
      }
      if (dy > 8) e.preventDefault();
    }, { passive: false });

    function release() {
      if (!pull.active) return;
      var visual = pull.el;
      var ready = pull.ready;
      var threshold = ready ? 56 : 14;
      var dragged = pull.dy > 6;
      pull.active = false;
      pull.el = null;
      pull.surface = null;
      if (visual) {
        visual.classList.remove('dragging');
        visual.style.transform = '';
      }
      if (dragged) {
        /* Suppress the click that follows a drag, and clear the flag even if
           no click arrives. */
        pull.justDragged = true;
        setTimeout(function () {
          pull.justDragged = false;
        }, 500);
      }
      if (pull.dy >= threshold) {
        if (ready) FV.openLookup();
        else FV.toast('Answer first — the dictionary unlocks after you grade this card', 2600);
      }
      pull.dy = 0;
    }

    document.addEventListener('pointerup', release);
    document.addEventListener('pointercancel', release);
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind);
    else bind();
  }
})();
