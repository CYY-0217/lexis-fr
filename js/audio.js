/* Speech and the 随身听-style audio player.

   No audio files are shipped: pronunciation goes through the browser's
   Web Speech API (fr-FR). That keeps the app free of audio licensing, but it
   also means playback cannot survive the page being backgrounded — browsers
   stop speech synthesis when the tab is hidden. The player therefore holds a
   wake lock while it plays, and the UI says so. */
(function () {
  'use strict';

  var FV = window.FV;
  var store = FV.store;

  var synth = window.speechSynthesis || null;
  var UTT = typeof SpeechSynthesisUtterance !== 'undefined' ? SpeechSynthesisUtterance : null;
  var voices = [];
  var token = 0;

  function loadVoices() {
    if (!synth) return;
    try {
      voices = synth.getVoices() || [];
    } catch (e) {
      voices = [];
    }
  }
  if (synth) {
    loadVoices();
    if (typeof synth.addEventListener === 'function') {
      synth.addEventListener('voiceschanged', loadVoices);
    } else {
      synth.onvoiceschanged = loadVoices;
    }
  }

  function frenchVoices() {
    return voices.filter(function (v) {
      return /^fr(-|_|$)/i.test(v.lang || '');
    });
  }

  function pickVoice() {
    var want = store.state.settings.ttsVoice;
    if (want) {
      var hit = voices.filter(function (v) {
        return v.name === want;
      });
      if (hit.length) return hit[0];
    }
    var fr = frenchVoices();
    if (!fr.length) return null;
    /* Prefer a local voice: it works offline and starts faster. */
    var local = fr.filter(function (v) {
      return v.localService;
    });
    return (local.length ? local : fr)[0];
  }

  var speech = {
    supported: !!synth,
    voices: function () {
      return voices.slice();
    },
    frenchVoices: frenchVoices,

    say: function (text, opts) {
      if (!synth || !UTT || !text) return null;
      opts = opts || {};
      try {
        synth.cancel();
      } catch (e) {}
      var u = new UTT(String(text));
      u.lang = opts.lang || 'fr-FR';
      var v = pickVoice();
      if (v) u.voice = v;
      u.rate = opts.rate || store.state.settings.ttsRate || 0.9;
      u.pitch = opts.pitch || 1;
      if (opts.onend) u.onend = opts.onend;
      if (opts.onerror) u.onerror = opts.onerror;
      synth.speak(u);
      return u;
    },

    stop: function () {
      if (!synth) return;
      try {
        synth.cancel();
      } catch (e) {}
    }
  };

  FV.speech = speech;

  /* ------------------------------------------------------------ player */

  var P = {
    ids: [],
    pos: 0,
    playing: false,
    mode: 'word+meaning',
    repeat: 'off',
    shuffle: false,
    sleepAt: 0,
    source: '',
    onchange: null
  };

  var wakeLock = null;
  var timer = null;

  function emit() {
    if (typeof P.onchange === 'function') P.onchange(P);
  }

  async function acquireWake() {
    if (!navigator.wakeLock || wakeLock) return;
    try {
      wakeLock = await navigator.wakeLock.request('screen');
      wakeLock.addEventListener('release', function () {
        wakeLock = null;
      });
    } catch (e) {
      wakeLock = null;
    }
  }

  function releaseWake() {
    if (wakeLock) {
      try {
        wakeLock.release();
      } catch (e) {}
      wakeLock = null;
    }
  }

  function currentEntry() {
    return store.entry(P.ids[P.pos]) || null;
  }

  /* Build the utterance sequence for one item, per the content mode. */
  function scriptFor(w) {
    var out = [];
    if (!w) return out;
    out.push({ text: FV.headwordPlain(w), lang: 'fr-FR' });
    if (P.mode.indexOf('meaning') >= 0) {
      var g = w.en && w.en.length ? w.en.join(', ') : w.frDef || '';
      if (g) out.push({ text: g, lang: 'en-US', rate: 1 });
    }
    if (P.mode.indexOf('sentence') >= 0 && w.examples && w.examples.length) {
      var ex = w.examples[P.pos % w.examples.length] || w.examples[0];
      if (ex && ex.fr) out.push({ text: ex.fr, lang: 'fr-FR' });
    }
    return out;
  }

  function clearTimer() {
    if (timer) {
      clearTimeout(timer);
      timer = null;
    }
  }

  function speakStep(i, myToken) {
    if (myToken !== token || !P.playing) return;
    var w = currentEntry();
    if (!w) {
      stop();
      return;
    }
    var script = scriptFor(w);
    if (i >= script.length) {
      advance(myToken);
      return;
    }
    var item = script[i];
    var advanced = false;
    var next = function () {
      if (advanced) return;
      advanced = true;
      clearTimer();
      speakStep(i + 1, myToken);
    };
    /* Some engines never fire onend; a generous timeout keeps the playlist
       from stalling forever. */
    timer = setTimeout(next, Math.max(4000, item.text.length * 90));
    speech.say(item.text, { lang: item.lang, rate: item.rate, onend: next, onerror: next });
  }

  function advance(myToken) {
    if (myToken !== token) return;
    if (P.repeat === 'one') {
      speakStep(0, myToken);
      return;
    }
    if (P.pos + 1 < P.ids.length) {
      P.pos += 1;
      emit();
      speakStep(0, myToken);
      return;
    }
    if (P.repeat === 'all' && P.ids.length) {
      P.pos = 0;
      emit();
      speakStep(0, myToken);
      return;
    }
    stop();
  }

  function play() {
    if (!P.ids.length) return;
    P.playing = true;
    token += 1;
    var myToken = token;
    acquireWake();
    emit();
    speakStep(0, myToken);
    if (P.sleepAt) {
      clearTimeout(P.sleepTimer);
      P.sleepTimer = setTimeout(function () {
        stop();
        FV.toast('Sleep timer stopped playback');
      }, Math.max(0, P.sleepAt - Date.now()));
    }
  }

  function pause() {
    P.playing = false;
    token += 1;
    clearTimer();
    clearTimeout(P.sleepTimer);
    speech.stop();
    releaseWake();
    emit();
  }

  function stop() {
    pause();
    P.pos = 0;
    P.playing = false;
    emit();
  }

  FV.player = {
    state: P,
    start: function (ids, opts) {
      opts = opts || {};
      pause();
      P.ids = (ids || []).filter(function (id) {
        return !!store.entry(id);
      });
      P.source = opts.source || '';
      if (opts.shuffle) P.ids = FV.shuffle(P.ids);
      P.shuffle = !!opts.shuffle;
      P.mode = opts.mode || P.mode;
      P.repeat = opts.repeat || P.repeat;
      P.pos = 0;
      P.sleepAt = opts.sleepMinutes ? Date.now() + opts.sleepMinutes * 60000 : 0;
      if (!P.ids.length) {
        FV.toast('Nothing to listen to');
        return false;
      }
      play();
      return true;
    },
    play: play,
    pause: pause,
    stop: stop,
    next: function () {
      if (!P.ids.length) return;
      P.pos = (P.pos + 1) % P.ids.length;
      emit();
      if (P.playing) {
        token += 1;
        speakStep(0, token);
      }
    },
    prev: function () {
      if (!P.ids.length) return;
      P.pos = (P.pos - 1 + P.ids.length) % P.ids.length;
      emit();
      if (P.playing) {
        token += 1;
        speakStep(0, token);
      }
    },
    setMode: function (m) {
      P.mode = m;
      emit();
    },
    setRepeat: function (r) {
      P.repeat = r;
      emit();
    },
    current: currentEntry,
    scriptFor: scriptFor
  };
})();
