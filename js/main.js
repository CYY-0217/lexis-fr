/* Router, delegated events, keyboard, service worker, boot.

   The Alt+Space trap from v1 is fixed here: the shortcut is matched before
   anything else can consume the space bar, so stepping back never grades the
   card that is on screen. */
(function () {
  'use strict';

  var FV = window.FV;
  var store = FV.store;
  var esc = FV.esc;

  var view = document.getElementById('view');
  var tabbar = document.getElementById('tabbar');
  var status = document.getElementById('status');
  var renderDepth = 0;

  var IMMERSIVE = {
    study: 1, spell: 1, dictate: 1, spellDone: 1, conj: 1, gender: 1,
    falsefriend: 1, quiz: 1, swipe: 1, groupEnd: 1
  };

  FV.route = { view: 'home', params: {} };
  FV.backTo = 'home';
  /* A real stack, not one slot: dictionary -> entry -> study card -> back
     has to return through the entry with its id, not to a blank page. */
  var navStack = [];
  FV.navStack = navStack;

  function show(v, params) {
    FV.route = { view: v, params: params || {} };
    FV.render();
    window.scrollTo(0, 0);
  }

  function announce(text) {
    if (!status || !text) return;
    status.textContent = '';
    setTimeout(function () {
      status.textContent = text;
    }, 30);
  }

  function syncTabs() {
    var v = FV.route.view;
    var immersive = !!IMMERSIVE[v];
    document.body.classList.toggle('immersive', immersive);
    if (tabbar) tabbar.hidden = immersive;
    var mapped = {
      detail: FV.backTo, study: 'home', spell: 'home', dictate: 'home',
      spellDone: 'home', conj: 'home', gender: 'home', falsefriend: 'home', quiz: 'home',
      search: 'home', words: 'books', swipe: 'home', stats: 'me', settings: 'me'
    }[v] || v;
    if (!tabbar) return;
    [].forEach.call(tabbar.querySelectorAll('.tab'), function (b) {
      b.classList.toggle('on', b.dataset.go === mapped);
    });
  }

  function focusInput() {
    var S = FV.session.current;
    var id = null;
    if (S && (S.mode === 'spell' || S.mode === 'dictate')) id = S.mode === 'spell' ? 'spellInput' : 'dictateInput';
    else if (S && S.q && (S.q.type === 'conj' || S.q.type === 'form')) id = S.q.type === 'conj' ? 'conjInput' : 'formInput';
    var el = id && document.getElementById(id);
    if (el && !el.disabled) el.focus();
  }

  function post() {
    syncTabs();
    focusInput();
    var S = FV.session.current;
    if (S && S.mode === 'study' && store.state.settings.autoSpeak && !S.readonly) {
      var id = S.queue[0];
      var w = id ? store.entry(id) : null;
      if (w && !(S.q && S.q.type === 'reverse' && !S.revealed)) {
        FV.speech.say(FV.headwordPlain(w));
      }
    }
    if (S && S.mode === 'study') {
      var cid = S.readonly && S.prevId ? S.prevId : S.queue[0];
      var cw = cid ? store.entry(cid) : null;
      if (cw) announce(FV.headwordPlain(cw) + '. ' + ((cw.en || []).join('; ') || ''));
    }
  }

  FV.render = function () {
    renderDepth += 1;
    var depth = renderDepth;
    var fn = FV.views[FV.route.view] || FV.views.home;
    var html;
    try {
      html = fn(FV.route.params);
    } catch (e) {
      html = '<div class="page"><div class="card"><h3>Something went wrong</h3><p class="note">' +
        esc(e && e.message ? e.message : String(e)) + '</p>' +
        '<button class="btn" data-go="home">Back to Today</button></div></div>';
      if (window.console) console.error(e);
    }
    if (depth === renderDepth && typeof html === 'string') {
      view.innerHTML = html || '';
      post();
    }
    renderDepth -= 1;
  };

  FV.go = function (v, params) {
    if (FV.route.view !== 'detail') FV.backTo = FV.route.view;
    if (FV.route.view) {
      navStack.push({ view: FV.route.view, params: FV.route.params || {} });
      if (navStack.length > 30) navStack.shift();
    }
    show(v, params);
  };

  FV.back = function () {
    var prev = navStack.pop();
    if (!prev) {
      show('home', {});
      return;
    }
    show(prev.view, prev.params);
  };

  FV.actions.detail = function (d) {
    FV.backTo = FV.route.view === 'detail' ? FV.backTo : FV.route.view;
    FV.go('detail', { id: d.id });
  };

  /* ------------------------------------------------------- delegated events */

  view.addEventListener('click', function (e) {
    var go = e.target.closest('[data-go]');
    if (go && view.contains(go)) {
      FV.go(go.dataset.go);
      return;
    }
    var t = e.target.closest('[data-act]');
    if (!t || !view.contains(t)) return;
    var fn = FV.actions[t.dataset.act];
    if (fn) fn(t.dataset, t, e);
  });

  view.addEventListener('input', function (e) {
    var t = e.target;
    if (!t.dataset || !t.dataset.inputAct) return;
    var fn = FV.actions[t.dataset.inputAct];
    if (fn) fn(t.dataset, t, e);
  });

  view.addEventListener('change', function (e) {
    var t = e.target;
    if (!t.dataset || !t.dataset.chg) return;
    var kind = t.dataset.chg;
    if (kind === 'setting') {
      store.set(t.dataset.key, t.value);
    } else if (kind === 'voice') {
      store.set('ttsVoice', t.value);
    } else if (kind === 'unitFrom' || kind === 'unitTo') {
      store.state[kind] = FV.clamp(Math.round(Number(t.value) || 0), kind === 'unitFrom' ? 1 : 0, 9999);
      store.save();
    }
  });

  if (tabbar) {
    tabbar.addEventListener('click', function (e) {
      var b = e.target.closest('.tab');
      if (!b) return;
      var go = b.dataset.go;
      var S = FV.session.current;
      if (S && S.mode === 'study') {
        FV.confirm('Leaving ends this round. Continue?', function (ok) {
          if (!ok) return;
          FV.session.quit();
          if (go === 'player' && !FV.player.state.ids.length) FV.actions.startListen();
          FV.go(go);
        });
        return;
      }
      if (go === 'player' && !FV.player.state.ids.length) {
        FV.actions.startListen();
        return;
      }
      FV.go(go);
    });
  }

  /* The search button lives in the top bar, outside #view, so it needs its own
     delegated handler — otherwise it is dead. */
  document.addEventListener('click', function (e) {
    if (view.contains(e.target)) return;
    if (tabbar && tabbar.contains(e.target)) return;
    var go = e.target.closest('[data-go]');
    if (go) FV.go(go.dataset.go);
  });

  /* --------------------------------------------------------------- keyboard */

  function optionForIndex(S, i) {
    if (!S || !S.q || !S.q.options) return null;
    var o = S.q.options[i];
    if (o === undefined) return null;
    return typeof o === 'string' ? o : o.id;
  }

  document.addEventListener('keydown', function (e) {
    var tag = e.target.tagName;
    if (tag === 'TEXTAREA' || tag === 'SELECT') return;
    var v = FV.route.view;
    var S = FV.session.current;
    var key = (e.key || '').toLowerCase();

    /* Alt+Space first: in v1 the space bar was also the reveal key, so
       stepping back silently graded the card as "don't know". */
    if (e.altKey && key === ' ' && v === 'study' && S && S.mode === 'study') {
      e.preventDefault();
      FV.actions.prevWord();
      return;
    }
    if (e.altKey && key === 't' && (v === 'spell' || v === 'dictate')) {
      e.preventDefault();
      FV.actions.spellHint();
      return;
    }
    if (key === 'escape' && FV.lookupOpen && FV.lookupOpen()) {
      e.preventDefault();
      FV.closeLookup();
      return;
    }
    if (key === 'escape' && FV.wordPopOpen && FV.wordPopOpen()) {
      e.preventDefault();
      FV.closeWordPop();
      return;
    }
    /* With a dictionary sheet open, the card behind it must not take Q/W/
       Space grades. Input inside the sheet still types normally. */
    if ((FV.lookupOpen && FV.lookupOpen()) || (FV.wordPopOpen && FV.wordPopOpen())) {
      return;
    }
    if (key === 'escape') {
      if (v === 'study' || v === 'spell' || v === 'dictate' || v === 'conj' || v === 'gender' || v === 'falsefriend' || v === 'quiz') {
        e.preventDefault();
        FV.actions.quit();
      } else if (v === 'spellDone') {
        e.preventDefault();
        FV.actions.spellDone();
      } else if (v === 'swipe') {
        e.preventDefault();
        FV.actions.skimClose();
      } else if (v === 'player') {
        e.preventDefault();
        FV.actions.playerClose();
      } else if (v === 'detail' || v === 'dictEntry') {
        e.preventDefault();
        FV.actions.back();
      }
      return;
    }

    if (tag === 'INPUT') {
      if (e.key !== 'Enter') return;
      var id = e.target.id;
      if (id === 'spellInput' || id === 'dictateInput') {
        e.preventDefault();
        if (S && S.verdict) FV.actions.spellNext();
        else FV.actions.spellCheck();
      } else if (id === 'conjInput' || id === 'formInput') {
        e.preventDefault();
        if (S && S.verdict) FV.actions.nextWord();
        else FV.actions.drillSubmit();
      }
      return;
    }

    if (v === 'study' && S && S.mode === 'study') {
      var q = S.q;
      if (q && (q.type === 'listen' || q.type === 'gender' || q.type === 'falsefriend' || q.type === 'grammar')) {
        if (!S.verdict && /^[1-9]$/.test(key)) {
          var val = optionForIndex(S, Number(key) - 1);
          if (val !== null) {
            e.preventDefault();
            FV.actions.pickOption({ val: val });
          }
          return;
        }
        if (S.verdict && (key === ' ' || key === 'enter')) {
          e.preventDefault();
          FV.actions.nextWord();
        }
        return;
      }
      if (!S.revealed && !S.readonly) {
        if (key === 'q') {
          e.preventDefault();
          FV.actions.grade({ g: 'know' });
        } else if (key === 'w') {
          e.preventDefault();
          FV.actions.grade({ g: 'fuzzy' });
        } else if (key === ' ' || key === 'enter') {
          e.preventDefault();
          FV.actions.grade({ g: 'reveal' });
        }
        return;
      }
      if (key === ' ' || key === 'enter') {
        e.preventDefault();
        FV.actions.nextWord();
      } else if (key === 'e') {
        e.preventDefault();
        FV.actions.regret();
      }
      return;
    }

    if ((v === 'spell' || v === 'dictate') && S) {
      if (e.key === 'Enter') {
        e.preventDefault();
        if (S.verdict) FV.actions.spellNext();
        else FV.actions.spellCheck();
      }
      return;
    }

    if ((v === 'conj' || v === 'gender' || v === 'falsefriend' || v === 'quiz') && S) {
      if (S.verdict && (key === 'enter' || key === ' ')) {
        e.preventDefault();
        FV.actions.drillNext();
      } else if (!S.verdict && /^[1-9]$/.test(key)) {
        var v2 = optionForIndex(S, Number(key) - 1);
        if (v2 !== null) {
          e.preventDefault();
          FV.actions.pickOption({ val: v2 });
        }
      }
      return;
    }

    if (v === 'swipe') {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        FV.actions.skimLeft();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        FV.actions.skimRight();
      }
    }
  });

  /* ------------------------------------------------------------------ boot */

  function boot() {
    try {
      store.load();
    } catch (e) {
      if (window.console) console.error('store load failed', e);
    }
    FV.applyTheme(store.state.settings.theme);

    if (window.matchMedia) {
      var mq = window.matchMedia('(prefers-color-scheme: dark)');
      if (mq.addEventListener) {
        mq.addEventListener('change', function () {
          if (store.state.settings.theme === 'auto') FV.applyTheme('auto');
        });
      }
    }

    FV.player.state.onchange = function () {
      if (FV.route.view === 'player') FV.render();
    };

    FV.go('home');

    if ('serviceWorker' in navigator && /^https?:/.test(location.protocol)) {
      navigator.serviceWorker.register('./sw.js').catch(function () {});
    }
  }

  boot();
})();
