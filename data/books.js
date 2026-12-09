/* Book definitions. Books are selectors over the dictionary; the store orders
   each book's words by frequency and cuts them into units of 20.

   The CEFR bands are this project's own inference from corpus frequency, not
   an official grading — see data/credits.js.

   Two decisions shape the order:

   - Function words (articles, prepositions, pronouns, conjunctions) are not
     vocabulary cards. Sorting purely by frequency put "être, de, je, avoir,
     pas, ne" at the top of the first unit, which is unusable. They are learnt
     in context; the books carry content words only.
   - The default is the A2 band, not the easiest one: someone who asks for A2
     does not want to start at "pomme". */
(function () {
  var FUNCTION = { art: 1, prep: 1, pron: 1, conj: 1, num: 1, interj: 1 };

  /* Grammatical adverbs and particles that are learnt in a sentence, not from
     a card. "pas" as a vocabulary item is a waste of a round. */
  var PARTICLES = {
    pas: 1, ne: 1, n: 1, plus: 1, moins: 1, très: 1, si: 1, oui: 1, non: 1,
    y: 1, en: 1, ce: 1, cet: 1, cette: 1, ces: 1, mon: 1, ton: 1, son: 1,
    ma: 1, ta: 1, sa: 1, mes: 1, tes: 1, ses: 1, notre: 1, votre: 1,
    nos: 1, vos: 1, leurs: 1, du: 1, des: 1, au: 1, aux: 1, quel: 1,
    quelle: 1, quels: 1, quelles: 1, chaque: 1, quelque: 1
  };

  function content(w) {
    if (!w || FUNCTION[w.pos]) return false;
    return !PARTICLES[String(w.fr || '').toLowerCase()];
  }

  window.FV_BOOKS = [
    {
      id: 'a2',
      name: 'CEFR A2 — Everyday life',
      desc: 'The second thousand content words — where an A2 learner actually is',
      select: function (w) {
        return w.cefr === 'A2' && content(w);
      }
    },
    {
      id: 'a1',
      name: 'CEFR A1 — First words',
      desc: 'The first thousand content words, for a clean start',
      select: function (w) {
        return w.cefr === 'A1' && content(w);
      }
    },
    {
      id: 'core',
      name: 'A1 + A2',
      desc: 'Both bands together, most frequent first',
      select: function (w) {
        return (w.cefr === 'A1' || w.cefr === 'A2') && content(w);
      }
    },
    {
      id: 'verbs',
      name: 'Core verbs',
      desc: 'Every verb with its five tenses and its past participle',
      select: function (w) {
        return w.pos === 'v';
      }
    },
    {
      id: 'nouns',
      name: 'Nouns with their gender',
      desc: 'Nouns only — the book to drill le / la / l\' on',
      select: function (w) {
        return w.pos === 'n';
      }
    },
    {
      id: 'faux',
      name: 'False friends',
      desc: 'French words that look English and are not',
      select: function (w) {
        return !!(w.falseFriends && w.falseFriends.length);
      }
    },
    {
      id: 'all',
      name: 'Everything',
      desc: 'The whole dictionary, most frequent first',
      select: function () {
        return true;
      }
    }
  ];
})();
