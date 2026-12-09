/* Hand-written grammar layer for the dictionary and the grammar review.
   This is the part no corpus can generate: the rules a learner actually
   trips over. Entries are keyed by word id where the word exists in
   data/words.js, or by a g_ id for function words that never became cards.
   Every entry carries at least one drill; drills are multiple choice and
   never touch the word schedule. */
(function () {
  'use strict';

  window.FV_GRAMMAR = {
    groups: [
      {
        id: 'det',
        name: 'Articles & determiners',
        ids: ['le', 'un', 'des', 'du', 'ce#art', 'mon', 'tout', 'chaque', 'aucun', 'leur']
      },
      {
        id: 'prep',
        name: 'Prepositions',
        ids: ['à', 'de', 'en', 'dans', 'sur', 'sous', 'avec', 'chez', 'pour', 'par', 'vers',
          'entre', 'depuis', 'pendant', 'avant', 'après', 'contre', 'sans', 'selon', 'malgré']
      },
      {
        id: 'pron',
        name: 'Pronouns',
        ids: ['qui', 'que#pron', 'dont', 'où', 'y', 'en#pron', 'lui', 'leur#pron']
      },
      {
        id: 'conj',
        name: 'Conjunctions',
        ids: ['et', 'ou', 'mais', 'donc', 'g_or', 'ni', 'car', 'si#conj', 'quand', 'comme',
          'parce que', 'puisque', 'lorsque']
      },
      {
        id: 'adv',
        name: 'Negation & adverbs',
        ids: ['ne', 'pas', 'rien', 'jamais', 'personne', 'plus', 'très', 'trop', 'assez',
          'bien', 'mal', 'déjà', 'encore', 'toujours', 'oui', 'si']
      }
    ],

    entries: {
      /* ---------------------------------------------------- determiners */

      le: {
        pos: 'definite article',
        senses: [
          { label: 'specific thing', gloss: 'the', ex: { fr: 'Le livre est sur la table.', en: 'The book is on the table.' } },
          { label: 'rate / unit', gloss: 'a, per', ex: { fr: 'Trois euros le kilo.', en: 'Three euros a kilo.' } }
        ],
        notes: [
          { kind: 'warn', title: 'Elision', text: 'Before a vowel or a silent h, le and la become l’: l’eau, l’homme. Le and la do not elide before an aspirated h: le héros.' },
          { kind: 'tip', title: 'No article for professions', text: 'After être, a profession normally has no article: elle est médecin, not elle est une médecin.' }
        ],
        patterns: ['le / la / les + noun', 'l’ + vowel'],
        drills: [
          { fr: '___ école est fermée.', en: 'The school is closed.', answer: 'L’', options: ['L’', 'Le', 'La', 'Les'], explain: 'école is feminine and starts with a vowel, so l’.' },
          { fr: 'Elle est ___ médecin.', en: 'She is a doctor.', answer: 'médecin', options: ['médecin', 'une médecin', 'la médecin', 'des médecin'], explain: 'No article after être + profession.' }
        ]
      },
      un: {
        pos: 'indefinite article / number',
        senses: [
          { label: 'one of many', gloss: 'a, an', ex: { fr: 'Elle cherche un appartement.', en: 'She is looking for an apartment.' } },
          { label: 'number', gloss: 'one', ex: { fr: 'Il reste un gâteau.', en: 'There is one cake left.' } }
        ],
        notes: [
          { kind: 'tip', title: 'Feminine', text: 'Use une with feminine nouns: un livre, une table. Before a vowel, no elision: un ami, une amie.' }
        ],
        patterns: ['un / une + noun'],
        drills: [
          { fr: 'C’est ___ idée intéressante.', en: 'That is an interesting idea.', answer: 'une', options: ['une', 'un', 'la', 'des'], explain: 'idée is feminine, so une.' }
        ]
      },
      des: {
        pos: 'indefinite plural',
        senses: [
          { label: 'an unspecified plural', gloss: 'some', ex: { fr: 'J’ai acheté des pommes.', en: 'I bought some apples.' } },
          { label: 'contraction of de + les', gloss: 'of the', ex: { fr: 'Les toits des maisons.', en: 'The roofs of the houses.' } }
        ],
        notes: [
          { kind: 'warn', title: 'Two different des', text: 'The plural of un/une is des (some). The contraction of de + les is also des (of the). Context decides: des amis = some friends; les amis des voisins = the neighbours’ friends.' },
          { kind: 'tip', title: 'After a negative', text: 'In a negative sentence, des usually becomes de: je n’ai pas de pommes.' }
        ],
        patterns: ['des + plural noun', 'de + les → des'],
        drills: [
          { fr: 'Elle a ___ amis à Paris.', en: 'She has some friends in Paris.', answer: 'des', options: ['des', 'de', 'les', 'du'], explain: 'An unspecified plural takes des.' }
        ]
      },
      du: {
        pos: 'partitive / contraction',
        senses: [
          { label: 'partitive', gloss: 'some (of a mass)', ex: { fr: 'Je bois du café.', en: 'I drink coffee.' } },
          { label: 'de + le', gloss: 'of the, from the', ex: { fr: 'La porte du garage.', en: 'The garage door.' } }
        ],
        notes: [
          { kind: 'warn', title: 'Mass nouns', text: 'Use du / de la / de l’ for an unspecified quantity of something uncountable: du pain, de la soupe, de l’eau. Do not use des.' },
          { kind: 'tip', title: 'Negative', text: 'The partitive becomes de after a negation: je ne bois pas de café.' }
        ],
        patterns: ['du / de la / de l’ + mass noun'],
        drills: [
          { fr: 'Il achète ___ pain (some bread).', en: 'He is buying some bread.', answer: 'du', options: ['du', 'des', 'le', 'de'], explain: 'pain is masculine and uncountable, so the partitive du.' }
        ]
      },
      'ce#art': {
        pos: 'demonstrative determiner',
        fr: 'ce',
        senses: [
          { label: 'pointing at', gloss: 'this, that', ex: { fr: 'Ce livre est à moi.', en: 'This book is mine.' } }
        ],
        notes: [
          { kind: 'tip', title: 'Four forms', text: 'ce + masculine consonant (ce film), cet + masculine vowel (cet homme), cette + feminine (cette idée), ces + plural (ces livres).' },
          { kind: 'warn', title: 'Not a pronoun', text: 'Ce before a noun is a determiner. Alone before être it is a pronoun: c’est vrai.' }
        ],
        patterns: ['ce / cet / cette / ces + noun'],
        drills: [
          { fr: '___ homme est mon voisin.', en: 'This man is my neighbour.', answer: 'Cet', options: ['Cet', 'Ce', 'Cette', 'Ces'], explain: 'homme starts with a vowel, so cet.' }
        ]
      },
      mon: {
        pos: 'possessive determiner',
        senses: [
          { label: 'belonging to me', gloss: 'my', ex: { fr: 'Mon frère habite ici.', en: 'My brother lives here.' } }
        ],
        notes: [
          { kind: 'tip', title: 'Agrees with the noun, not the owner', text: 'mon / ton / son agree with the thing owned: mon père, ma mère. Before a feminine vowel, use mon for sound: mon amie.' }
        ],
        patterns: ['mon / ma / mes + noun'],
        drills: [
          { fr: '___ amie est médecin.', en: 'My friend (female) is a doctor.', answer: 'Mon', options: ['Mon', 'Ma', 'Mes', 'Mienne'], explain: 'amie is feminine but starts with a vowel, so mon amie.' }
        ]
      },
      tout: {
        pos: 'quantifier',
        senses: [
          { label: 'the whole', gloss: 'all, every, the whole', ex: { fr: 'Tout le monde est là.', en: 'Everyone is here.' } },
          { label: 'adverb', gloss: 'quite, completely', ex: { fr: 'Elle est tout étonnée.', en: 'She is completely surprised.' } }
        ],
        notes: [
          { kind: 'warn', title: 'Four forms', text: 'tout + masculine singular, toute + feminine singular, tous + masculine plural (pronounced [tu]), toutes + feminine plural. The -s of tous is silent unless it is a pronoun.' },
          { kind: 'tip', title: 'Tout le monde', text: 'tout le monde = everybody and takes a third-person singular verb: tout le monde sait.' }
        ],
        patterns: ['tout / toute / tous / toutes + noun', 'tout + adjective'],
        drills: [
          { fr: '___ les étudiants sont arrivés.', en: 'All the students have arrived.', answer: 'Tous', options: ['Tous', 'Tout', 'Toutes', 'Toute'], explain: 'étudiants is masculine plural, so tous.' }
        ]
      },
      chaque: {
        pos: 'determiner',
        senses: [
          { label: 'every one, taken separately', gloss: 'each, every', ex: { fr: 'Chaque jour compte.', en: 'Every day counts.' } }
        ],
        notes: [
          { kind: 'warn', title: 'Always singular', text: 'chaque + singular noun, never chaque jours. For a plural idea use tous les: tous les jours.' }
        ],
        patterns: ['chaque + singular noun'],
        drills: [
          { fr: 'Elle travaille ___ samedi.', en: 'She works every Saturday.', answer: 'chaque', options: ['chaque', 'chaques', 'tous', 'toutes'], explain: 'chaque is invariable and takes a singular noun.' }
        ]
      },
      aucun: {
        pos: 'determiner / pronoun',
        senses: [
          { label: 'not one', gloss: 'no, none', ex: { fr: 'Je n’ai aucun doute.', en: 'I have no doubt.' } }
        ],
        notes: [
          { kind: 'warn', title: 'Needed with ne', text: 'In a full sentence, aucun is paired with ne: je n’ai aucun ami. In answer to a question, ne can be omitted: aucun.' },
          { kind: 'tip', title: 'Gender', text: 'aucun + masculine, aucune + feminine. It is singular, even when it means none of several.' }
        ],
        patterns: ['ne + verb + aucun / aucune + noun'],
        drills: [
          { fr: 'Je n’ai ___ idée.', en: 'I have no idea.', answer: 'aucune', options: ['aucune', 'aucun', 'pas', 'rien'], explain: 'idée is feminine, so aucune.' }
        ]
      },
      leur: {
        pos: 'possessive determiner',
        senses: [
          { label: 'belonging to them', gloss: 'their', ex: { fr: 'Leur maison est grande.', en: 'Their house is big.' } }
        ],
        notes: [
          { kind: 'warn', title: 'leur or leurs', text: 'leur agrees with the noun: leur maison (one house), leurs maisons (several houses). It never agrees with the owners.' }
        ],
        patterns: ['leur / leurs + noun'],
        drills: [
          { fr: 'Ils ont vendu ___ voiture.', en: 'They sold their car.', answer: 'leur', options: ['leur', 'leurs', 'leur#pron', 'ses'], explain: 'One car, so singular leur.' }
        ]
      },

      /* ----------------------------------------------------- prepositions */

      à: {
        pos: 'preposition',
        senses: [
          { label: 'direction / place', gloss: 'to, at, in', ex: { fr: 'Je vais à Paris.', en: 'I am going to Paris.' } },
          { label: 'means / manner', gloss: 'by, with', ex: { fr: 'un voyage à vélo', en: 'a trip by bike' } },
          { label: 'purpose', gloss: 'for, to', ex: { fr: 'une tasse à café', en: 'a coffee cup' } }
        ],
        notes: [
          { kind: 'warn', title: 'Contractions', text: 'à + le = au, à + les = aux. It does not contract with la or l’: à la gare, à l’école.' },
          { kind: 'tip', title: 'City vs country', text: 'Use à with cities (à Lyon) and en with feminine countries (en France). Masculine countries take au: au Canada.' }
        ],
        patterns: ['à + place', 'à + infinitive', 'au / aux'],
        drills: [
          { fr: 'Nous allons ___ cinéma.', en: 'We are going to the cinema.', answer: 'au', options: ['au', 'à', 'aux', 'à la'], explain: 'à + le contracts to au.' },
          { fr: 'Elle habite ___ France.', en: 'She lives in France.', answer: 'en', options: ['en', 'à', 'au', 'dans'], explain: 'France is feminine, so en.' }
        ]
      },
      de: {
        pos: 'preposition',
        senses: [
          { label: 'origin', gloss: 'from', ex: { fr: 'Je viens de Paris.', en: 'I come from Paris.' } },
          { label: 'possession / relation', gloss: 'of', ex: { fr: 'le livre de Marie', en: 'Marie’s book' } },
          { label: 'contents / material', gloss: 'of', ex: { fr: 'une tasse de thé', en: 'a cup of tea' } }
        ],
        notes: [
          { kind: 'warn', title: 'Contractions', text: 'de + le = du, de + les = des. No contraction with la or l’: de la ville, de l’eau.' },
          { kind: 'tip', title: 'de or à?', text: 'de marks origin, possession and content; à marks destination, location and purpose. venir de Paris, aller à Paris.' }
        ],
        patterns: ['de + noun', 'de + infinitive', 'du / de la / des'],
        drills: [
          { fr: 'La porte ___ garage est ouverte.', en: 'The garage door is open.', answer: 'du', options: ['du', 'de', 'des', 'de la'], explain: 'de + le contracts to du.' }
        ]
      },
      en: {
        pos: 'preposition / pronoun',
        senses: [
          { label: 'place', gloss: 'in, to', ex: { fr: 'J’habite en France.', en: 'I live in France.' } },
          { label: 'manner / material', gloss: 'by, in', ex: { fr: 'voyager en train', en: 'to travel by train' } },
          { label: 'while doing', gloss: 'by, while', ex: { fr: 'en mangeant', en: 'while eating' } },
          { label: 'pronoun: some / of it', gloss: 'some, of it', ex: { fr: 'Tu veux du pain ? J’en veux.', en: 'Do you want bread? I want some.' } }
        ],
        notes: [
          { kind: 'warn', title: 'No article after en', text: 'en + noun has no article: en France, en voiture, en anglais. Do not say en la France.' },
          { kind: 'tip', title: 'Feminine countries and regions', text: 'en + feminine country (en Italie), au + masculine (au Japon), aux + plural (aux États-Unis).' }
        ],
        patterns: ['en + feminine country', 'en + means of transport', 'en + present participle', 'en + partitive pronoun'],
        drills: [
          { fr: 'Il voyage ___ train.', en: 'He travels by train.', answer: 'en', options: ['en', 'à', 'dans', 'avec'], explain: 'Means of transport take en without an article.' }
        ]
      },
      dans: {
        pos: 'preposition',
        senses: [
          { label: 'inside', gloss: 'in, inside', ex: { fr: 'Les clés sont dans le tiroir.', en: 'The keys are in the drawer.' } },
          { label: 'time ahead', gloss: 'in', ex: { fr: 'Dans dix minutes.', en: 'In ten minutes.' } }
        ],
        notes: [
          { kind: 'warn', title: 'dans or en?', text: 'dans = inside a physical space or a period from now (dans deux jours). en = a length of time taken (en deux heures = in two hours’ time, finishing it).' }
        ],
        patterns: ['dans + enclosed space', 'dans + time from now'],
        drills: [
          { fr: 'Le chat est enfermé ___ la boîte.', en: 'The cat is shut in the box.', answer: 'dans', options: ['dans', 'en', 'à', 'sur'], explain: 'Inside a container takes dans.' }
        ]
      },
      sur: {
        pos: 'preposition',
        senses: [
          { label: 'on top of', gloss: 'on', ex: { fr: 'Le livre est sur la table.', en: 'The book is on the table.' } },
          { label: 'about', gloss: 'on, about', ex: { fr: 'un livre sur Paris', en: 'a book about Paris' } }
        ],
        notes: [
          { kind: 'tip', title: 'Ratio', text: 'sur also expresses a ratio: trois sur dix = three out of ten.' }
        ],
        patterns: ['sur + surface', 'sur + topic'],
        drills: [
          { fr: 'Il a écrit un article ___ ce sujet.', en: 'He wrote an article on this subject.', answer: 'sur', options: ['sur', 'dans', 'à', 'de'], explain: 'A text about a topic takes sur.' }
        ]
      },
      sous: {
        pos: 'preposition',
        senses: [
          { label: 'under', gloss: 'under, beneath', ex: { fr: 'Le chat est sous la chaise.', en: 'The cat is under the chair.' } }
        ],
        notes: [
          { kind: 'tip', title: 'Opposite of sur', text: 'sous = under; sur = on. Sous is also used figuratively: sous la pluie = in the rain.' }
        ],
        patterns: ['sous + noun'],
        drills: [
          { fr: 'Les clés sont ___ le journal (under).', en: 'The keys are under the newspaper.', answer: 'sous', options: ['sous', 'sur', 'dans', 'chez'], explain: 'Underneath is sous.' }
        ]
      },
      avec: {
        pos: 'preposition',
        senses: [
          { label: 'together with', gloss: 'with', ex: { fr: 'Je viens avec mon frère.', en: 'I am coming with my brother.' } },
          { label: 'using', gloss: 'with', ex: { fr: 'écrire avec un stylo', en: 'to write with a pen' } }
        ],
        notes: [
          { kind: 'warn', title: 'with people or tools', text: 'avec works for people and tools. For a means of transport, use en or à: en train, à vélo, not avec le train.' }
        ],
        patterns: ['avec + person', 'avec + tool'],
        drills: [
          { fr: 'Elle est venue ___ sa sœur.', en: 'She came with her sister.', answer: 'avec', options: ['avec', 'chez', 'à', 'par'], explain: 'Accompanied by a person takes avec.' }
        ]
      },
      chez: {
        pos: 'preposition',
        senses: [
          { label: 'at someone’s place', gloss: 'at …’s home, to …’s place', ex: { fr: 'Je vais chez Marie.', en: 'I am going to Marie’s place.' } },
          { label: 'among', gloss: 'among, in the world of', ex: { fr: 'chez les Romains', en: 'among the Romans' } }
        ],
        notes: [
          { kind: 'warn', title: 'People, not buildings', text: 'chez + a person (chez le médecin, chez moi). For a shop or building use à: à la boulangerie, not chez la boulangerie.' },
          { kind: 'tip', title: 'Pronouns', text: 'chez moi / toi / lui / elle / nous / vous / eux / elles.' }
        ],
        patterns: ['chez + person', 'chez + stress pronoun'],
        drills: [
          { fr: 'Nous dînons ___ Paul ce soir.', en: 'We are having dinner at Paul’s tonight.', answer: 'chez', options: ['chez', 'à', 'dans', 'avec'], explain: 'At a person’s home takes chez.' }
        ]
      },
      pour: {
        pos: 'preposition',
        senses: [
          { label: 'intended for', gloss: 'for', ex: { fr: 'Ce cadeau est pour toi.', en: 'This present is for you.' } },
          { label: 'purpose', gloss: 'in order to, to', ex: { fr: 'Je suis venu pour aider.', en: 'I came to help.' } },
          { label: 'planned duration', gloss: 'for', ex: { fr: 'Je pars pour deux semaines.', en: 'I am leaving for two weeks.' } }
        ],
        notes: [
          { kind: 'warn', title: 'pour or pendant?', text: 'pour = planned or intended duration (pour deux semaines). pendant = the duration something actually lasts (pendant deux semaines).' },
          { kind: 'tip', title: 'pour + infinitive', text: 'pour + infinitive expresses purpose: pour réussir. More formal: afin de + infinitive.' }
        ],
        patterns: ['pour + noun', 'pour + infinitive'],
        drills: [
          { fr: 'J’étudie ___ devenir médecin.', en: 'I am studying to become a doctor.', answer: 'pour', options: ['pour', 'par', 'pendant', 'depuis'], explain: 'Purpose before an infinitive takes pour.' }
        ]
      },
      par: {
        pos: 'preposition',
        senses: [
          { label: 'agent', gloss: 'by', ex: { fr: 'Le livre a été écrit par Hugo.', en: 'The book was written by Hugo.' } },
          { label: 'way through', gloss: 'through, via', ex: { fr: 'par la fenêtre', en: 'through the window' } }
        ],
        notes: [
          { kind: 'warn', title: 'par or pour?', text: 'par introduces the agent of a passive verb or a route (par la fenêtre). pour introduces the recipient or purpose (pour toi).' }
        ],
        patterns: ['passive + par + agent', 'par + route'],
        drills: [
          { fr: 'La lettre a été écrite ___ ma sœur.', en: 'The letter was written by my sister.', answer: 'par', options: ['par', 'pour', 'de', 'avec'], explain: 'The agent of a passive verb takes par.' }
        ]
      },
      vers: {
        pos: 'preposition',
        senses: [
          { label: 'direction', gloss: 'toward', ex: { fr: 'Il marche vers la gare.', en: 'He is walking toward the station.' } },
          { label: 'approximate time', gloss: 'around', ex: { fr: 'vers midi', en: 'around noon' } }
        ],
        notes: [
          { kind: 'tip', title: 'vers or à?', text: 'vers = in the direction of, not necessarily arriving. à = at the destination.' }
        ],
        patterns: ['vers + direction', 'vers + time'],
        drills: [
          { fr: 'Elle est arrivée ___ huit heures (around).', en: 'She arrived around eight.', answer: 'vers', options: ['vers', 'à', 'dans', 'pour'], explain: 'An approximate time takes vers.' }
        ]
      },
      entre: {
        pos: 'preposition',
        senses: [
          { label: 'between two', gloss: 'between', ex: { fr: 'Entre toi et moi.', en: 'Between you and me.' } }
        ],
        notes: [
          { kind: 'warn', title: 'entre or parmi?', text: 'entre = between two things. parmi = among many: parmi les étudiants.' },
          { kind: 'tip', title: 'Pronouns', text: 'After entre, use stress pronouns: entre eux, entre elle et moi.' }
        ],
        patterns: ['entre + noun / pronoun'],
        drills: [
          { fr: 'Le salon est ___ la cuisine et la chambre.', en: 'The living room is between the kitchen and the bedroom.', answer: 'entre', options: ['entre', 'parmi', 'dans', 'sous'], explain: 'Between two rooms takes entre.' }
        ]
      },
      depuis: {
        pos: 'preposition',
        senses: [
          { label: 'starting point, still true', gloss: 'since, for', ex: { fr: 'J’habite ici depuis 2020.', en: 'I have lived here since 2020.' } }
        ],
        notes: [
          { kind: 'warn', title: 'Present tense in French', text: 'French uses the present with depuis where English uses the perfect: j’apprends le français depuis deux ans = I have been learning French for two years.' },
          { kind: 'tip', title: 'depuis or pendant?', text: 'depuis = still going on. pendant = finished period: j’ai vécu à Lyon pendant deux ans.' }
        ],
        patterns: ['depuis + point in time', 'depuis + duration'],
        drills: [
          { fr: 'Elle travaille ici ___ trois ans.', en: 'She has worked here for three years.', answer: 'depuis', options: ['depuis', 'pendant', 'pour', 'dans'], explain: 'Still true now, so depuis with the present.' }
        ]
      },
      pendant: {
        pos: 'preposition',
        senses: [
          { label: 'duration', gloss: 'during, for', ex: { fr: 'J’ai dormi pendant deux heures.', en: 'I slept for two hours.' } }
        ],
        notes: [
          { kind: 'warn', title: 'Finished period', text: 'pendant describes a period that is over. For a period still going on, use depuis.' }
        ],
        patterns: ['pendant + duration', 'pendant + event'],
        drills: [
          { fr: 'Nous avons parlé ___ une heure.', en: 'We talked for an hour.', answer: 'pendant', options: ['pendant', 'depuis', 'pour', 'en'], explain: 'A finished duration takes pendant.' }
        ]
      },
      avant: {
        pos: 'preposition / adverb',
        senses: [
          { label: 'earlier than', gloss: 'before', ex: { fr: 'avant le dîner', en: 'before dinner' } }
        ],
        notes: [
          { kind: 'warn', title: 'Three structures', text: 'avant + noun (avant le repas); avant de + infinitive (avant de partir); avant que + subjunctive (avant qu’il parte).' },
          { kind: 'tip', title: 'Adverb', text: 'avant alone means beforehand: je le savais avant.' }
        ],
        patterns: ['avant + noun', 'avant de + infinitive', 'avant que + subjunctive'],
        drills: [
          { fr: 'Lave-toi les mains ___ manger.', en: 'Wash your hands before eating.', answer: 'avant de', options: ['avant de', 'avant', 'avant que', 'après de'], explain: 'Same subject + infinitive needs avant de.' }
        ]
      },
      après: {
        pos: 'preposition / adverb',
        senses: [
          { label: 'later than', gloss: 'after', ex: { fr: 'après le repas', en: 'after the meal' } }
        ],
        notes: [
          { kind: 'warn', title: 'Past participle, not infinitive', text: 'après + avoir/être + past participle: après avoir mangé. Do not say après manger in careful French.' },
          { kind: 'tip', title: 'après que', text: 'après que takes the indicative, not the subjunctive: après qu’il est parti.' }
        ],
        patterns: ['après + noun', 'après avoir / être + past participle'],
        drills: [
          { fr: '___ avoir mangé, il est sorti.', en: 'After eating, he went out.', answer: 'Après', options: ['Après', 'Avant', 'Depuis', 'Pendant'], explain: 'A completed action before the main verb takes après + past participle.' }
        ]
      },
      contre: {
        pos: 'preposition',
        senses: [
          { label: 'opposition', gloss: 'against', ex: { fr: 'contre le mur', en: 'against the wall' } }
        ],
        notes: [
          { kind: 'tip', title: 'par contre', text: 'par contre = on the other hand. It is different from contre = against.' }
        ],
        patterns: ['contre + noun'],
        drills: [
          { fr: 'Il est assis ___ la fenêtre.', en: 'He is sitting against the window.', answer: 'contre', options: ['contre', 'sur', 'dans', 'vers'], explain: 'Leaning or positioned against takes contre.' }
        ]
      },
      sans: {
        pos: 'preposition',
        senses: [
          { label: 'absence', gloss: 'without', ex: { fr: 'un café sans sucre', en: 'a coffee without sugar' } }
        ],
        notes: [
          { kind: 'warn', title: 'sans + infinitive', text: 'sans + infinitive means without doing: sans dire un mot. The subject is usually the same as the main verb.' },
          { kind: 'tip', title: 'No ne', text: 'sans is already negative; do not add ne: sans argent, not sans ne argent.' }
        ],
        patterns: ['sans + noun', 'sans + infinitive'],
        drills: [
          { fr: 'Il est parti ___ dire au revoir.', en: 'He left without saying goodbye.', answer: 'sans', options: ['sans', 'sans de', 'ne', 'sauf'], explain: 'without doing = sans + infinitive.' }
        ]
      },
      selon: {
        pos: 'preposition',
        senses: [
          { label: 'according to', gloss: 'according to', ex: { fr: 'selon moi', en: 'according to me' } }
        ],
        notes: [
          { kind: 'tip', title: 'No article', text: 'selon + noun usually has no article: selon la loi, selon lui. It is common in formal and written French.' }
        ],
        patterns: ['selon + noun / pronoun'],
        drills: [
          { fr: '___ la météo, il va pleuvoir.', en: 'According to the forecast, it is going to rain.', answer: 'Selon', options: ['Selon', 'Pour', 'Avec', 'Chez'], explain: 'according to = selon.' }
        ]
      },
      malgré: {
        pos: 'preposition',
        senses: [
          { label: 'despite', gloss: 'despite, in spite of', ex: { fr: 'malgré la pluie', en: 'despite the rain' } }
        ],
        notes: [
          { kind: 'warn', title: 'malgré + noun', text: 'malgré takes a noun, not que: malgré la pluie. For a clause use bien que + subjunctive: bien qu’il pleuve.' }
        ],
        patterns: ['malgré + noun'],
        drills: [
          { fr: '___ le froid, ils sont sortis.', en: 'Despite the cold, they went out.', answer: 'Malgré', options: ['Malgré', 'Bien que', 'Même', 'Sans'], explain: 'A noun follows, so malgré.' }
        ]
      },

      /* --------------------------------------------------------- pronouns */

      qui: {
        pos: 'relative / interrogative pronoun',
        senses: [
          { label: 'subject of the verb', gloss: 'who, which, that', ex: { fr: 'L’homme qui parle est mon oncle.', en: 'The man who is speaking is my uncle.' } }
        ],
        notes: [
          { kind: 'warn', title: 'qui or que?', text: 'qui is the subject of the following verb (qui parle); que is the object (que je vois). After a preposition, people take qui: avec qui.' }
        ],
        patterns: ['noun + qui + verb'],
        drills: [
          { fr: 'Le train ___ arrive est en retard.', en: 'The train that is arriving is late.', answer: 'qui', options: ['qui', 'que', 'dont', 'où'], explain: 'The relative pronoun is the subject of arrive, so qui.' }
        ]
      },
      'que#pron': {
        pos: 'relative / interrogative pronoun',
        fr: 'que',
        senses: [
          { label: 'object of the verb', gloss: 'whom, which, what', ex: { fr: 'Le livre que je lis.', en: 'The book that I am reading.' } }
        ],
        notes: [
          { kind: 'warn', title: 'Elision', text: 'que becomes qu’ before a vowel: le livre qu’il lit. In relative clauses, que is the object of the verb that follows.' },
          { kind: 'tip', title: 'que or dont?', text: 'Use que for a direct object (que je vois); use dont when the verb needs de (dont je parle).' }
        ],
        patterns: ['noun + que + subject + verb'],
        drills: [
          { fr: 'La personne ___ tu cherches est partie.', en: 'The person you are looking for has left.', answer: 'que', options: ['que', 'qui', 'dont', 'où'], explain: 'chercher takes a direct object, so que.' }
        ]
      },
      dont: {
        pos: 'relative pronoun',
        senses: [
          { label: 'possession', gloss: 'whose, of which', ex: { fr: 'L’homme dont le fils est malade.', en: 'The man whose son is ill.' } },
          { label: 'replaces de + noun', gloss: 'of which, about which', ex: { fr: 'Le livre dont je t’ai parlé.', en: 'The book I told you about.' } },
          { label: 'what', gloss: 'what', ex: { fr: 'C’est ce dont j’ai besoin.', en: 'That is what I need.' } }
        ],
        notes: [
          { kind: 'warn', title: 'Replaces de + noun', text: 'parler de ce livre → le livre dont je parle. If the verb takes de, the relative pronoun is dont, not que.' },
          { kind: 'warn', title: 'Not for place', text: 'For a place use d’où: la ville d’où je viens. Dont never means “where”.' }
        ],
        patterns: ['noun + dont + subject + verb'],
        drills: [
          { fr: 'Voici l’auteur ___ je t’ai parlé.', en: 'Here is the author I told you about.', answer: 'dont', options: ['dont', 'que', 'qui', 'd’où'], explain: 'parler de → dont.' },
          { fr: 'La ville ___ je viens est petite.', en: 'The town I come from is small.', answer: 'd’où', options: ['d’où', 'dont', 'que', 'qui'], explain: 'Origin of a place takes d’où, not dont.' }
        ]
      },
      où: {
        pos: 'relative / interrogative pronoun',
        senses: [
          { label: 'place', gloss: 'where', ex: { fr: 'La maison où j’habite.', en: 'The house where I live.' } },
          { label: 'time', gloss: 'when', ex: { fr: 'Le jour où je suis né.', en: 'The day I was born.' } }
        ],
        notes: [
          { kind: 'warn', title: 'où or ou?', text: 'où has a grave accent and means where or when. ou without an accent means or.' },
          { kind: 'tip', title: 'After a preposition', text: 'd’où = from where; par où = which way. Où can be relative or interrogative: Où vas-tu ?' }
        ],
        patterns: ['place + où + clause', 'time + où + clause'],
        drills: [
          { fr: 'C’est la ville ___ je suis né.', en: 'That is the town where I was born.', answer: 'où', options: ['où', 'ou', 'dont', 'que'], explain: 'Place takes où with an accent.' }
        ]
      },
      y: {
        pos: 'adverbial pronoun',
        senses: [
          { label: 'to / at a place', gloss: 'there', ex: { fr: 'Je vais à Paris. J’y vais.', en: 'I am going to Paris. I am going there.' } },
          { label: 'to / at a thing', gloss: 'to it, at it', ex: { fr: 'Je pense à mon travail. J’y pense.', en: 'I think about my work. I think about it.' } }
        ],
        notes: [
          { kind: 'warn', title: 'Not for people', text: 'y replaces à + a place or thing. For people use lui or leur: je pense à Marie → je pense à elle / je lui pense.' },
          { kind: 'tip', title: 'Position', text: 'y goes before the verb: j’y vais, il y pense. In the perfect tense it goes before the auxiliary: j’y suis allé.' }
        ],
        patterns: ['y + verb', 'subject + y + auxiliary + past participle'],
        drills: [
          { fr: 'Tu vas à la gare ? Oui, j’___ vais.', en: 'Are you going to the station? Yes, I am going there.', answer: 'y', options: ['y', 'en', 'le', 'lui'], explain: 'à + place is replaced by y.' }
        ]
      },
      'en#pron': {
        pos: 'adverbial pronoun',
        fr: 'en',
        senses: [
          { label: 'some / of it', gloss: 'some, of it, of them', ex: { fr: 'Des pommes ? J’en veux.', en: 'Apples? I want some.' } },
          { label: 'from a place', gloss: 'from there', ex: { fr: 'Il revient de Paris. Il en revient.', en: 'He is coming back from Paris. He is coming back from there.' } }
        ],
        notes: [
          { kind: 'warn', title: 'en or y?', text: 'en replaces de + noun (quantity, origin, topic); y replaces à + place or thing. J’en parle (de ce sujet), j’y pense (à ce sujet).' },
          { kind: 'tip', title: 'Quantity', text: 'With a quantity, en is required and the quantity stays at the end: j’en ai trois.' }
        ],
        patterns: ['en + verb', 'quantity + en'],
        drills: [
          { fr: 'Tu as des frères ? Oui, j’___ ai deux.', en: 'Do you have brothers? Yes, I have two.', answer: 'en', options: ['en', 'y', 'les', 'leur'], explain: 'A quantity of a noun is replaced by en.' }
        ]
      },
      lui: {
        pos: 'indirect object pronoun',
        senses: [
          { label: 'to him / to her', gloss: 'him, her (indirect)', ex: { fr: 'Je lui parle.', en: 'I am talking to him.' } }
        ],
        notes: [
          { kind: 'warn', title: 'lui is indirect', text: 'lui replaces à + a person, singular: je parle à Paul → je lui parle. For a direct object use le / la: je le vois.' },
          { kind: 'tip', title: 'Stress pronoun', text: 'lui is also a stress pronoun after a preposition: avec lui, chez lui.' }
        ],
        patterns: ['subject + lui + verb'],
        drills: [
          { fr: 'Je téléphone à Marie. Je ___ téléphone.', en: 'I am calling Marie. I am calling her.', answer: 'lui', options: ['lui', 'la', 'elle', 'leur'], explain: 'téléphoner à → indirect, so lui.' }
        ]
      },
      'leur#pron': {
        pos: 'indirect object pronoun',
        fr: 'leur',
        senses: [
          { label: 'to them', gloss: 'them (indirect)', ex: { fr: 'Je leur parle.', en: 'I am talking to them.' } }
        ],
        notes: [
          { kind: 'warn', title: 'leur or leurs?', text: 'The pronoun leur is invariable: je leur parle. The determiner leurs takes an s with a plural noun: leurs enfants.' }
        ],
        patterns: ['subject + leur + verb'],
        drills: [
          { fr: 'Les enfants ont faim. Je ___ donne du pain.', en: 'The children are hungry. I give them some bread.', answer: 'leur', options: ['leur', 'leurs', 'les', 'lui'], explain: 'donner à + plural people → leur, invariable.' }
        ]
      },

      /* ------------------------------------------------------ conjunctions */

      et: {
        pos: 'conjunction',
        senses: [
          { label: 'addition', gloss: 'and', ex: { fr: 'Toi et moi.', en: 'You and me.' } }
        ],
        notes: [
          { kind: 'tip', title: 'Pronunciation', text: 'et is pronounced [e], like é. Do not confuse it with est (is).' }
        ],
        patterns: ['A et B'],
        drills: [
          { fr: 'Marie ___ Paul sont arrivés.', en: 'Marie and Paul have arrived.', answer: 'et', options: ['et', 'est', 'ou', 'mais'], explain: 'and = et, pronounced [e].' }
        ]
      },
      ou: {
        pos: 'conjunction',
        senses: [
          { label: 'choice', gloss: 'or', ex: { fr: 'Thé ou café ?', en: 'Tea or coffee?' } }
        ],
        notes: [
          { kind: 'warn', title: 'ou or où?', text: 'ou without an accent = or. où with an accent = where.' }
        ],
        patterns: ['A ou B'],
        drills: [
          { fr: 'Tu veux du thé ___ du café ?', en: 'Do you want tea or coffee?', answer: 'ou', options: ['ou', 'où', 'et', 'ni'], explain: 'A choice takes ou, no accent.' }
        ]
      },
      mais: {
        pos: 'conjunction',
        senses: [
          { label: 'contrast', gloss: 'but', ex: { fr: 'J’aime le thé, mais pas le café.', en: 'I like tea, but not coffee.' } }
        ],
        notes: [
          { kind: 'tip', title: 'mais or comme?', text: 'mais contrasts; comme introduces a reason or comparison.' }
        ],
        patterns: ['clause + mais + clause'],
        drills: [
          { fr: 'Il est petit ___ fort.', en: 'He is small but strong.', answer: 'mais', options: ['mais', 'et', 'ou', 'donc'], explain: 'Contrast takes mais.' }
        ]
      },
      donc: {
        pos: 'conjunction',
        senses: [
          { label: 'consequence', gloss: 'therefore, so', ex: { fr: 'Je pense, donc je suis.', en: 'I think, therefore I am.' } }
        ],
        notes: [
          { kind: 'tip', title: 'donc or alors?', text: 'donc is logical consequence (therefore). alors is more conversational (so, then).' }
        ],
        patterns: ['clause + donc + clause'],
        drills: [
          { fr: 'Il pleut, ___ je reste à la maison.', en: 'It is raining, so I am staying home.', answer: 'donc', options: ['donc', 'mais', 'car', 'ni'], explain: 'A consequence takes donc.' }
        ]
      },
      g_or: {
        fr: 'or',
        pos: 'conjunction',
        senses: [
          { label: 'contrast, now', gloss: 'yet, and yet', ex: { fr: 'Il est tard, or il n’est pas rentré.', en: 'It is late, yet he has not come home.' } }
        ],
        notes: [
          { kind: 'warn', title: 'Not the noun', text: 'or the conjunction means yet. The noun or means gold. They are spelled the same.' }
        ],
        patterns: ['clause + or + clause'],
        drills: [
          { fr: 'Tout était prêt, ___ personne n’est venu.', en: 'Everything was ready, yet nobody came.', answer: 'or', options: ['or', 'où', 'donc', 'car'], explain: 'A contrast in formal narration takes or.' }
        ]
      },
      ni: {
        pos: 'conjunction',
        senses: [
          { label: 'neither / nor', gloss: 'neither, nor', ex: { fr: 'Je ne bois ni thé ni café.', en: 'I drink neither tea nor coffee.' } }
        ],
        notes: [
          { kind: 'warn', title: 'ne … ni … ni', text: 'ni replaces pas in a negative list: je n’aime ni le thé ni le café. Do not say ne … pas … ni.' }
        ],
        patterns: ['ne + verb + ni A ni B'],
        drills: [
          { fr: 'Elle ne mange ___ viande ___ poisson.', en: 'She eats neither meat nor fish.', answer: 'ni', options: ['ni', 'ou', 'et', 'pas'], explain: 'ne … ni … ni lists two excluded things.' }
        ]
      },
      car: {
        pos: 'conjunction',
        senses: [
          { label: 'reason, formal', gloss: 'because, for', ex: { fr: 'Je reste, car il pleut.', en: 'I am staying, because it is raining.' } }
        ],
        notes: [
          { kind: 'tip', title: 'car or parce que?', text: 'car is formal and written; parce que is the everyday word and answers pourquoi.' }
        ],
        patterns: ['clause + car + clause'],
        drills: [
          { fr: 'Il est parti tôt, ___ il avait un train.', en: 'He left early, because he had a train.', answer: 'car', options: ['car', 'donc', 'mais', 'ni'], explain: 'A reason in formal style takes car.' }
        ]
      },
      'si#conj': {
        pos: 'conjunction',
        fr: 'si',
        senses: [
          { label: 'condition', gloss: 'if', ex: { fr: 'Si tu viens, je serai content.', en: 'If you come, I will be happy.' } },
          { label: 'indirect question', gloss: 'whether', ex: { fr: 'Je ne sais pas si elle vient.', en: 'I do not know whether she is coming.' } }
        ],
        notes: [
          { kind: 'warn', title: 'No future after si', text: 'si + present, then future: si tu viens, je serai là. Never si tu viendras.' },
          { kind: 'tip', title: 'si or si?', text: 'si can also mean so (si grand) or yes after a negative question. Context decides.' }
        ],
        patterns: ['si + present, future', 'si + imperfect, conditional'],
        drills: [
          { fr: 'Je ne sais pas ___ elle vient.', en: 'I do not know whether she is coming.', answer: 'si', options: ['si', 'quand', 'comme', 'parce que'], explain: 'An indirect question takes si = whether.' }
        ]
      },
      quand: {
        pos: 'conjunction',
        senses: [
          { label: 'time', gloss: 'when', ex: { fr: 'Quand je rentre, je mange.', en: 'When I get home, I eat.' } }
        ],
        notes: [
          { kind: 'warn', title: 'quand or si?', text: 'quand = when, for a fact or habit. si = if, for a condition. Quand il pleut, je reste (habit); s’il pleut, je resterai (condition).' }
        ],
        patterns: ['quand + clause'],
        drills: [
          { fr: '___ est-ce que tu arrives ?', en: 'When are you arriving?', answer: 'Quand', options: ['Quand', 'Si', 'Comme', 'Car'], explain: 'A direct time question takes quand.' }
        ]
      },
      comme: {
        pos: 'conjunction',
        senses: [
          { label: 'comparison', gloss: 'like, as', ex: { fr: 'Il court comme un fou.', en: 'He runs like a madman.' } },
          { label: 'reason at the start', gloss: 'since, as', ex: { fr: 'Comme il pleuvait, nous sommes restés.', en: 'Since it was raining, we stayed.' } }
        ],
        notes: [
          { kind: 'tip', title: 'Position matters', text: 'comme + reason normally opens the sentence. comme = like in a comparison: comme moi.' }
        ],
        patterns: ['comme + noun', 'comme + clause'],
        drills: [
          { fr: '___ il était malade, il est resté au lit.', en: 'Since he was ill, he stayed in bed.', answer: 'Comme', options: ['Comme', 'Si', 'Quand', 'Donc'], explain: 'A reason at the start takes comme.' }
        ]
      },
      'parce que': {
        pos: 'conjunction',
        senses: [
          { label: 'reason', gloss: 'because', ex: { fr: 'Je reste parce qu’il pleut.', en: 'I am staying because it is raining.' } }
        ],
        notes: [
          { kind: 'warn', title: 'Elision', text: 'parce que becomes parce qu’ before a vowel: parce qu’il pleut.' },
          { kind: 'tip', title: 'Answers pourquoi', text: 'parce que is the normal answer to pourquoi. car and puisque are more formal or presuppose the reason.' }
        ],
        patterns: ['clause + parce que + clause'],
        drills: [
          { fr: 'Il est absent ___ il est malade.', en: 'He is absent because he is ill.', answer: 'parce qu’', options: ['parce qu’', 'parce que', 'pour', 'comme'], explain: 'il starts with a vowel, so parce qu’il.' }
        ]
      },
      puisque: {
        pos: 'conjunction',
        senses: [
          { label: 'given that', gloss: 'since, as', ex: { fr: 'Puisque tu es là, aide-moi.', en: 'Since you are here, help me.' } }
        ],
        notes: [
          { kind: 'tip', title: 'Presupposed fact', text: 'puisque presents the reason as already known to the listener. parce que simply gives new information.' }
        ],
        patterns: ['puisque + clause'],
        drills: [
          { fr: '___ tu connais la réponse, dis-la.', en: 'Since you know the answer, say it.', answer: 'Puisque', options: ['Puisque', 'Parce que', 'Si', 'Quand'], explain: 'A reason both speakers already know takes puisque.' }
        ]
      },
      lorsque: {
        pos: 'conjunction',
        senses: [
          { label: 'time, formal', gloss: 'when', ex: { fr: 'Lorsqu’il arrive, tout le monde se lève.', en: 'When he arrives, everyone stands up.' } }
        ],
        notes: [
          { kind: 'tip', title: 'Register', text: 'lorsque is the written equivalent of quand. It elides to lorsqu’ before a vowel.' }
        ],
        patterns: ['lorsque + clause'],
        drills: []
      },

      /* ------------------------------------------------ negation & adverbs */

      ne: {
        pos: 'negation particle',
        senses: [
          { label: 'first half of a negative', gloss: '(not translated alone)', ex: { fr: 'Je ne sais pas.', en: 'I do not know.' } }
        ],
        notes: [
          { kind: 'warn', title: 'ne … pas', text: 'Standard negation is ne + verb + pas. In speech, ne is often dropped: je sais pas. In writing, keep it.' },
          { kind: 'tip', title: 'Before a vowel', text: 'ne becomes n’: je n’aime pas.' }
        ],
        patterns: ['ne + verb + pas / rien / jamais / personne / plus'],
        drills: [
          { fr: 'Je ___ comprends pas.', en: 'I do not understand.', answer: 'ne', options: ['ne', 'n’', 'pas', 'rien'], explain: 'comprends starts with a consonant, so ne.' }
        ]
      },
      pas: {
        pos: 'negation adverb',
        senses: [
          { label: 'negation', gloss: 'not', ex: { fr: 'Elle n’est pas là.', en: 'She is not here.' } }
        ],
        notes: [
          { kind: 'warn', title: 'pas de', text: 'After a negation, an indefinite article or partitive becomes de: je n’ai pas de pain. The definite article stays: je n’aime pas le pain.' }
        ],
        patterns: ['ne + verb + pas', 'ne + verb + pas de + noun'],
        drills: [
          { fr: 'Je n’ai pas ___ argent.', en: 'I have no money.', answer: 'd’', options: ['d’', 'de l’', 'des', 'du'], explain: 'The partitive becomes de after pas; before a vowel, d’argent.' }
        ]
      },
      rien: {
        pos: 'negative pronoun',
        senses: [
          { label: 'nothing', gloss: 'nothing', ex: { fr: 'Je ne vois rien.', en: 'I see nothing.' } }
        ],
        notes: [
          { kind: 'warn', title: 'Ne is required', text: 'rien is used with ne: je ne vois rien. In a short answer, ne can be dropped: rien.' },
          { kind: 'tip', title: 'rien de', text: 'rien de + adjective: rien de grave = nothing serious.' }
        ],
        patterns: ['ne + verb + rien'],
        drills: [
          { fr: 'Il n’a ___ dit.', en: 'He said nothing.', answer: 'rien', options: ['rien', 'pas', 'personne', 'jamais'], explain: 'Nothing = rien with ne.' }
        ]
      },
      jamais: {
        pos: 'negative adverb',
        senses: [
          { label: 'never', gloss: 'never', ex: { fr: 'Je ne fume jamais.', en: 'I never smoke.' } }
        ],
        notes: [
          { kind: 'warn', title: 'Ever in questions', text: 'In a question, jamais can mean ever without ne: Tu es déjà allé à Paris ? — Jamais.' },
          { kind: 'tip', title: 'ne … jamais', text: 'jamais replaces pas: je ne fume jamais, not je ne fume pas jamais.' }
        ],
        patterns: ['ne + verb + jamais'],
        drills: [
          { fr: 'Elle n’est ___ allée en France.', en: 'She has never been to France.', answer: 'jamais', options: ['jamais', 'pas', 'rien', 'personne'], explain: 'never = jamais with ne.' }
        ]
      },
      personne: {
        pos: 'negative pronoun',
        senses: [
          { label: 'nobody', gloss: 'nobody, no one', ex: { fr: 'Personne n’est venu.', en: 'Nobody came.' } }
        ],
        notes: [
          { kind: 'warn', title: 'Subject or object', text: 'As a subject, personne comes first and ne follows: personne n’est venu. As an object, it follows the verb: je ne vois personne.' },
          { kind: 'tip', title: 'personne = person', text: 'personne without ne is a noun meaning person: une personne.' }
        ],
        patterns: ['personne + ne + verb', 'ne + verb + personne'],
        drills: [
          { fr: '___ n’est venu à la fête.', en: 'Nobody came to the party.', answer: 'Personne', options: ['Personne', 'Rien', 'Aucun', 'Pas'], explain: 'Nobody as subject: personne + ne.' }
        ]
      },
      plus: {
        pos: 'adverb',
        senses: [
          { label: 'comparative', gloss: 'more', ex: { fr: 'Il est plus grand que moi.', en: 'He is taller than me.' } },
          { label: 'negative: no longer', gloss: 'no more, no longer', ex: { fr: 'Je ne fume plus.', en: 'I no longer smoke.' } }
        ],
        notes: [
          { kind: 'warn', title: 'Pronunciation', text: 'The negative plus is pronounced [ply] and the s is silent. The comparative plus is pronounced [plys] when it stands alone, [ply] before a consonant.' },
          { kind: 'tip', title: 'ne … plus', text: 'ne … plus means no longer. Do not add pas.' }
        ],
        patterns: ['plus + adjective + que', 'ne + verb + plus'],
        drills: [
          { fr: 'Il n’habite ___ ici.', en: 'He no longer lives here.', answer: 'plus', options: ['plus', 'pas', 'jamais', 'rien'], explain: 'No longer = ne … plus.' }
        ]
      },
      très: {
        pos: 'adverb',
        senses: [
          { label: 'degree', gloss: 'very', ex: { fr: 'très grand', en: 'very tall' } }
        ],
        notes: [
          { kind: 'warn', title: 'Adjectives and adverbs only', text: 'très modifies adjectives and adverbs, not verbs. For verbs use beaucoup: il travaille beaucoup, not il travaille très.' }
        ],
        patterns: ['très + adjective / adverb'],
        drills: [
          { fr: 'Elle est ___ intelligente (very).', en: 'She is very intelligent.', answer: 'très', options: ['très', 'trop', 'beaucoup', 'assez de'], explain: 'very + adjective = très.' }
        ]
      },
      trop: {
        pos: 'adverb',
        senses: [
          { label: 'excess', gloss: 'too, too much', ex: { fr: 'Il est trop tard.', en: 'It is too late.' } }
        ],
        notes: [
          { kind: 'warn', title: 'trop or très?', text: 'très = very (neutral). trop = too (excessive), often with a negative judgement: trop cher = too expensive.' }
        ],
        patterns: ['trop + adjective', 'trop de + noun'],
        drills: [
          { fr: 'Ce café est ___ chaud pour moi.', en: 'This coffee is too hot for me.', answer: 'trop', options: ['trop', 'très', 'assez', 'plus'], explain: 'Excessive = trop.' }
        ]
      },
      assez: {
        pos: 'adverb',
        senses: [
          { label: 'sufficiency', gloss: 'enough, quite', ex: { fr: 'Il est assez grand.', en: 'He is quite tall.' } }
        ],
        notes: [
          { kind: 'tip', title: 'assez de', text: 'Before a noun use assez de: assez de temps. Before an adjective, assez alone: assez grand.' }
        ],
        patterns: ['assez + adjective', 'assez de + noun'],
        drills: [
          { fr: 'Nous avons ___ temps.', en: 'We have enough time.', answer: 'assez de', options: ['assez de', 'assez', 'très de', 'trop'], explain: 'enough + noun = assez de.' }
        ]
      },
      bien: {
        pos: 'adverb',
        senses: [
          { label: 'manner', gloss: 'well', ex: { fr: 'Elle chante bien.', en: 'She sings well.' } },
          { label: 'intensifier', gloss: 'indeed, quite', ex: { fr: 'C’est bien lui.', en: 'It really is him.' } }
        ],
        notes: [
          { kind: 'warn', title: 'bien or bon?', text: 'bien is an adverb (works well); bon is an adjective (a good meal). After a verb of state, bon can be an adjective: c’est bon.' }
        ],
        patterns: ['verb + bien', 'bien + adjective'],
        drills: [
          { fr: 'Il travaille ___ (well).', en: 'He works well.', answer: 'bien', options: ['bien', 'bon', 'meilleur', 'mieux'], explain: 'Modifying a verb takes the adverb bien.' }
        ]
      },
      mal: {
        pos: 'adverb',
        senses: [
          { label: 'manner', gloss: 'badly', ex: { fr: 'Il dort mal.', en: 'He sleeps badly.' } }
        ],
        notes: [
          { kind: 'warn', title: 'mal or mauvais?', text: 'mal is an adverb (badly); mauvais is an adjective (bad). Il travaille mal / c’est un mauvais travail.' }
        ],
        patterns: ['verb + mal'],
        drills: [
          { fr: 'Elle chante ___ (badly).', en: 'She sings badly.', answer: 'mal', options: ['mal', 'mauvais', 'pire', 'moins'], explain: 'Modifying a verb takes mal.' }
        ]
      },
      déjà: {
        pos: 'adverb',
        senses: [
          { label: 'before now', gloss: 'already', ex: { fr: 'Il est déjà parti.', en: 'He has already left.' } }
        ],
        notes: [
          { kind: 'tip', title: 'déjà or encore?', text: 'déjà = already; encore = still or again. Il est déjà parti (already); il est encore là (still).' }
        ],
        patterns: ['already + verb'],
        drills: [
          { fr: 'J’ai ___ mangé (already).', en: 'I have already eaten.', answer: 'déjà', options: ['déjà', 'encore', 'toujours', 'jamais'], explain: 'already = déjà.' }
        ]
      },
      encore: {
        pos: 'adverb',
        senses: [
          { label: 'still', gloss: 'still', ex: { fr: 'Il est encore là.', en: 'He is still here.' } },
          { label: 'again / more', gloss: 'again, more', ex: { fr: 'Encore un café ?', en: 'Another coffee?' } }
        ],
        notes: [
          { kind: 'tip', title: 'encore or toujours?', text: 'encore = still or again (a state continuing or repeating). toujours = always, or still in a neutral sense.' }
        ],
        patterns: ['encore + noun', 'verb + encore'],
        drills: [
          { fr: 'Tu veux ___ du gâteau ? (more)', en: 'Do you want more cake?', answer: 'encore', options: ['encore', 'déjà', 'jamais', 'plus'], explain: 'More of the same = encore.' }
        ]
      },
      toujours: {
        pos: 'adverb',
        senses: [
          { label: 'all the time', gloss: 'always', ex: { fr: 'Il est toujours en retard.', en: 'He is always late.' } }
        ],
        notes: [
          { kind: 'tip', title: 'Still', text: 'toujours can also mean still: il est toujours malade = he is still ill. Context decides between always and still.' }
        ],
        patterns: ['toujours + verb'],
        drills: [
          { fr: 'Elle arrive ___ à l’heure (always).', en: 'She always arrives on time.', answer: 'toujours', options: ['toujours', 'souvent', 'déjà', 'encore'], explain: 'always = toujours.' }
        ]
      },
      oui: {
        pos: 'adverb',
        senses: [
          { label: 'agreement', gloss: 'yes', ex: { fr: 'Tu viens ? Oui.', en: 'Are you coming? Yes.' } }
        ],
        notes: [
          { kind: 'warn', title: 'si after a negative', text: 'After a negative question, French answers yes with si, not oui: Tu ne viens pas ? — Si, je viens.' }
        ],
        patterns: ['oui / non / si'],
        drills: [
          { fr: 'Tu ne viens pas ? — ___ , je viens.', en: 'You are not coming? — Yes, I am.', answer: 'Si', options: ['Si', 'Oui', 'Non', 'Aussi'], explain: 'A yes that contradicts a negative statement is si.' }
        ]
      },
      si: {
        pos: 'adverb',
        senses: [
          { label: 'degree', gloss: 'so, such', ex: { fr: 'Il est si grand !', en: 'He is so tall!' } }
        ],
        notes: [
          { kind: 'tip', title: 'Three si', text: 'si = so (si grand), si = if (si tu viens), si = yes after a negative (si).' }
        ],
        patterns: ['si + adjective'],
        drills: [
          { fr: 'Il est ___ grand qu’il ne peut pas entrer.', en: 'He is so tall that he cannot get in.', answer: 'si', options: ['si', 'très', 'trop', 'aussi'], explain: 'so … that = si … que.' }
        ]
      },

      /* ---------------------------------------- content words with a pattern */

      content: {
        notes: [{ kind: 'warn', title: 'Preposition', text: 'content de + noun or infinitive: content du résultat, content de partir. Never content à.' }],
        patterns: ['content de + noun', 'content de + infinitive'],
        drills: [{ fr: 'Je suis content ___ te voir.', en: 'I am glad to see you.', answer: 'de', options: ['de', 'à', 'pour', 'avec'], explain: 'content de + infinitive.' }]
      },
      inquiet: {
        notes: [{ kind: 'warn', title: 'de or pour', text: 'inquiet de + cause (inquiet de ton silence); inquiet pour + person or health (inquiet pour sa santé).' }],
        patterns: ['inquiet de + noun', 'inquiet pour + person'],
        drills: [{ fr: 'Elle est inquiète ___ sa santé.', en: 'She is worried about his health.', answer: 'pour', options: ['pour', 'de', 'à', 'sur'], explain: 'Worry about a person’s health takes pour.' }]
      },
      fier: {
        notes: [{ kind: 'warn', title: 'Preposition', text: 'fier de + noun or infinitive: fier de toi, fier d’avoir réussi.' }],
        patterns: ['fier de + noun'],
        drills: [{ fr: 'Je suis fier ___ toi.', en: 'I am proud of you.', answer: 'de', options: ['de', 'à', 'pour', 'sur'], explain: 'proud of = fier de.' }]
      },
      plein: {
        notes: [{ kind: 'tip', title: 'plein de', text: 'plein de + noun = full of, a lot of: plein d’idées. In careful writing, rempli de is more formal.' }],
        patterns: ['plein de + noun'],
        drills: [{ fr: 'Il a plein ___ idées.', en: 'He has lots of ideas.', answer: 'd’', options: ['d’', 'de', 'des', 'à'], explain: 'plein de + vowel → plein d’idées.' }]
      },
      prêt: {
        notes: [{ kind: 'warn', title: 'à or de', text: 'prêt à + infinitive = ready to do (prêt à partir). prêt de is not used for this; it can mean near in older style.' }],
        patterns: ['prêt à + infinitive'],
        drills: [{ fr: 'Es-tu prêt ___ partir ?', en: 'Are you ready to leave?', answer: 'à', options: ['à', 'de', 'pour', 'en'], explain: 'ready to do = prêt à + infinitive.' }]
      },
      difficile: {
        notes: [{ kind: 'warn', title: 'à or de', text: 'difficile à + infinitive when the subject is the thing (ce livre est difficile à lire); il est difficile de + infinitive in an impersonal sentence.' }],
        patterns: ['difficile à + infinitive', 'il est difficile de + infinitive'],
        drills: [{ fr: 'Ce texte est difficile ___ comprendre.', en: 'This text is difficult to understand.', answer: 'à', options: ['à', 'de', 'pour', 'en'], explain: 'The thing is the subject, so difficile à.' }]
      },
      facile: {
        notes: [{ kind: 'warn', title: 'à or de', text: 'Same pattern as difficile: ce problème est facile à résoudre; il est facile de comprendre.' }],
        patterns: ['facile à + infinitive'],
        drills: [{ fr: 'Cette recette est facile ___ suivre.', en: 'This recipe is easy to follow.', answer: 'à', options: ['à', 'de', 'pour', 'avec'], explain: 'The recipe is the subject, so facile à.' }]
      },
      heureux: {
        notes: [{ kind: 'warn', title: 'Preposition', text: 'heureux de + noun/infinitive: heureux de te voir. heureux que + subjunctive: heureux que tu sois là.' }],
        patterns: ['heureux de + infinitive', 'heureux que + subjunctive'],
        drills: [{ fr: 'Je suis heureux ___ te connaître.', en: 'I am happy to meet you.', answer: 'de', options: ['de', 'à', 'pour', 'que'], explain: 'happy to do = heureux de + infinitive.' }]
      },
      triste: {
        notes: [{ kind: 'tip', title: 'Preposition', text: 'triste de + noun/infinitive: triste de partir. triste que + subjunctive: triste qu’il parte.' }],
        patterns: ['triste de + infinitive'],
        drills: [{ fr: 'Elle est triste ___ partir.', en: 'She is sad to leave.', answer: 'de', options: ['de', 'à', 'pour', 'en'], explain: 'sad to do = triste de.' }]
      },
      désolé: {
        notes: [{ kind: 'warn', title: 'Preposition', text: 'désolé de + noun/infinitive: désolé de te déranger. In speech, désolé alone is enough.' }],
        patterns: ['désolé de + infinitive'],
        drills: [{ fr: 'Je suis désolé ___ être en retard.', en: 'I am sorry to be late.', answer: 'd’', options: ['d’', 'de', 'à', 'pour'], explain: 'désolé de + vowel → d’être.' }]
      },
      sûr: {
        notes: [{ kind: 'warn', title: 'Preposition', text: 'sûr de + noun/infinitive: sûr de lui, sûr de réussir. sûr que + indicative when affirmative.' }],
        patterns: ['sûr de + noun'],
        drills: [{ fr: 'Je suis sûr ___ mon choix.', en: 'I am sure of my choice.', answer: 'de', options: ['de', 'à', 'dans', 'pour'], explain: 'sure of = sûr de.' }]
      },
      certain: {
        notes: [{ kind: 'tip', title: 'Preposition', text: 'certain de + noun: certain de son succès. certain que + indicative: je suis certain qu’il vient.' }],
        patterns: ['certain de + noun'],
        drills: [{ fr: 'Elle est certaine ___ avoir raison.', en: 'She is certain she is right.', answer: 'd’', options: ['d’', 'de', 'à', 'pour'], explain: 'certain de + vowel → d’avoir.' }]
      },
      capable: {
        notes: [{ kind: 'warn', title: 'Preposition', text: 'capable de + noun/infinitive: capable de tout, capable de mentir.' }],
        patterns: ['capable de + infinitive'],
        drills: [{ fr: 'Il est capable ___ tout.', en: 'He is capable of anything.', answer: 'de', options: ['de', 'à', 'pour', 'en'], explain: 'capable of = capable de.' }]
      },
      envie: {
        notes: [{ kind: 'warn', title: 'avoir envie de', text: 'avoir envie de + noun/infinitive = to feel like: j’ai envie de dormir. The article is part of the expression.' }],
        patterns: ['avoir envie de + noun / infinitive'],
        drills: [{ fr: 'J’ai envie ___ dormir.', en: 'I feel like sleeping.', answer: 'de', options: ['de', 'à', 'pour', 'avec'], explain: 'avoir envie de + infinitive.' }]
      },
      besoin: {
        notes: [{ kind: 'warn', title: 'avoir besoin de', text: 'avoir besoin de + noun/infinitive = to need: j’ai besoin d’aide, besoin de partir.' }],
        patterns: ['avoir besoin de + noun'],
        drills: [{ fr: 'Nous avons besoin ___ aide.', en: 'We need help.', answer: 'd’', options: ['d’', 'de', 'à', 'des'], explain: 'besoin de + vowel → d’aide.' }]
      },
      peur: {
        notes: [{ kind: 'warn', title: 'avoir peur de', text: 'avoir peur de + noun/infinitive = to be afraid of: peur du noir, peur de tomber.' }],
        patterns: ['avoir peur de + noun'],
        drills: [{ fr: 'Elle a peur ___ chiens.', en: 'She is afraid of dogs.', answer: 'des', options: ['des', 'de', 'aux', 'les'], explain: 'de + les → des chiens.' }]
      },
      raison: {
        notes: [{ kind: 'warn', title: 'avoir raison', text: 'avoir raison = to be right (no article). avoir raison de + infinitive = to be right to do. For a reason: la raison de.' }],
        patterns: ['avoir raison', 'avoir raison de + infinitive'],
        drills: [{ fr: 'Tu as ___ d’être inquiet (right).', en: 'You are right to be worried.', answer: 'raison', options: ['raison', 'tort', 'le raison', 'une raison'], explain: 'avoir raison de + infinitive.' }]
      },
      moyen: {
        notes: [{ kind: 'tip', title: 'le moyen de', text: 'un moyen de + infinitive = a way to: un moyen de réussir. Also au moyen de = by means of.' }],
        patterns: ['un moyen de + infinitive'],
        drills: [{ fr: 'C’est un moyen ___ apprendre.', en: 'It is a way to learn.', answer: 'd’', options: ['d’', 'de', 'à', 'pour'], explain: 'moyen de + vowel → d’apprendre.' }]
      },
      occasion: {
        notes: [{ kind: 'tip', title: 'avoir l’occasion de', text: 'avoir l’occasion de + infinitive = to have the chance to. Also à l’occasion = if the opportunity arises.' }],
        patterns: ['avoir l’occasion de + infinitive'],
        drills: [{ fr: 'J’ai eu l’occasion ___ lui parler.', en: 'I had the chance to talk to him.', answer: 'de', options: ['de', 'à', 'pour', 'd’'], explain: 'occasion de + consonant → de lui parler.' }]
      },
      possibilité: {
        notes: [{ kind: 'tip', title: 'possibilité de', text: 'la possibilité de + infinitive = the possibility of doing. Also il est possible de.' }],
        patterns: ['la possibilité de + infinitive'],
        drills: [{ fr: 'Il y a une possibilité ___ réussir.', en: 'There is a possibility of succeeding.', answer: 'de', options: ['de', 'à', 'pour', 'd’'], explain: 'possibilité de + infinitive.' }]
      },
      problème: {
        notes: [{ kind: 'tip', title: 'de or avec', text: 'un problème de + abstract cause (problème de temps); un problème avec + person or thing (problème avec mon voisin).' }],
        patterns: ['problème de + noun', 'problème avec + noun'],
        drills: [{ fr: 'J’ai un problème ___ ordinateur.', en: 'I have a problem with my computer.', answer: 'avec', options: ['avec', 'de', 'à', 'dans'], explain: 'A problem with a device takes avec.' }]
      },
      idée: {
        notes: [{ kind: 'tip', title: 'idée de', text: 'l’idée de + noun/infinitive = the idea of. avoir idée que + clause = to have the impression that.' }],
        patterns: ['l’idée de + infinitive'],
        drills: [{ fr: 'L’idée ___ partir me plaît.', en: 'The idea of leaving appeals to me.', answer: 'de', options: ['de', 'à', 'pour', 'd’'], explain: 'idée de + infinitive.' }]
      },
      façon: {
        notes: [{ kind: 'tip', title: 'façon de', text: 'la façon de + infinitive = the way to. More formal: la manière de. Both take de.' }],
        patterns: ['la façon de + infinitive'],
        drills: [{ fr: 'C’est une façon ___ voir les choses.', en: 'It is a way of seeing things.', answer: 'de', options: ['de', 'à', 'pour', 'd’'], explain: 'façon de + infinitive.' }]
      },
      manière: {
        notes: [{ kind: 'tip', title: 'manière de', text: 'la manière de + infinitive = the way to. de manière à + infinitive = so as to.' }],
        patterns: ['la manière de + infinitive', 'de manière à + infinitive'],
        drills: [{ fr: 'Il a une manière ___ faire.', en: 'He has a way of doing things.', answer: 'de', options: ['de', 'à', 'pour', 'd’'], explain: 'manière de + infinitive.' }]
      },
      temps: {
        notes: [{ kind: 'tip', title: 'Time expressions', text: 'avoir le temps de + infinitive = to have time to. à temps = in time. en même temps = at the same time.' }],
        patterns: ['avoir le temps de + infinitive', 'à temps'],
        drills: [{ fr: 'Je n’ai pas le temps ___ cuisiner.', en: 'I do not have time to cook.', answer: 'de', options: ['de', 'à', 'pour', 'd’'], explain: 'le temps de + infinitive.' }]
      },
      fois: {
        notes: [{ kind: 'tip', title: 'Counted occurrences', text: 'une fois = once, deux fois = twice. à la fois = at the same time. la première fois que + clause.' }],
        patterns: ['une fois', 'à la fois', 'la première fois que'],
        drills: [{ fr: 'Je l’ai vu deux ___.', en: 'I saw him twice.', answer: 'fois', options: ['fois', 'temps', 'ans', 'heures'], explain: 'Counted occurrences use fois.' }]
      },
      compte: {
        notes: [{ kind: 'warn', title: 'Three expressions', text: 'se rendre compte de = to realise; tenir compte de = to take into account; rendre compte de = to report on. All take de.' }],
        patterns: ['se rendre compte de', 'tenir compte de', 'rendre compte de'],
        drills: [{ fr: 'Il ne se rend pas compte ___ danger.', en: 'He does not realise the danger.', answer: 'du', options: ['du', 'de', 'le', 'au'], explain: 'compte de + le → du danger.' }]
      },
      attention: {
        notes: [{ kind: 'warn', title: 'faire attention à', text: 'faire attention à = to pay attention to / watch out for. The noun is feminine: une attention.' }],
        patterns: ['faire attention à + noun'],
        drills: [{ fr: 'Fais attention ___ la marche.', en: 'Watch out for the step.', answer: 'à', options: ['à', 'de', 'pour', 'sur'], explain: 'faire attention à.' }]
      },
      part: {
        notes: [{ kind: 'tip', title: 'Expressions', text: 'de la part de = on behalf of; à part = apart from; prendre part à = take part in.' }],
        patterns: ['de la part de', 'à part', 'prendre part à'],
        drills: [{ fr: 'C’est un cadeau ___ ta sœur (from).', en: 'It is a present from your sister.', answer: 'de la part de', options: ['de la part de', 'à part', 'de', 'pour'], explain: 'On behalf of / from someone = de la part de.' }]
      },
      suite: {
        notes: [{ kind: 'tip', title: 'Expressions', text: 'tout de suite = immediately; par la suite = later; à la suite de = following.' }],
        patterns: ['tout de suite', 'par la suite'],
        drills: [{ fr: 'Viens ici ___ !', en: 'Come here right away!', answer: 'tout de suite', options: ['tout de suite', 'par la suite', 'à la suite', 'de suite'], explain: 'Immediately = tout de suite.' }]
      },
      place: {
        notes: [{ kind: 'tip', title: 'Expressions', text: 'à la place de = instead of; sur place = on the spot; avoir lieu = to take place (different noun).' }],
        patterns: ['à la place de', 'sur place'],
        drills: [{ fr: 'Prends le thé ___ du café.', en: 'Have tea instead of coffee.', answer: 'à la place', options: ['à la place', 'sur place', 'en place', 'de place'], explain: 'instead of = à la place de.' }]
      },
      droit: {
        notes: [{ kind: 'warn', title: 'avoir le droit de', text: 'avoir le droit de + infinitive = to be allowed to. The article is required: le droit.' }],
        patterns: ['avoir le droit de + infinitive'],
        drills: [{ fr: 'Tu as le droit ___ partir.', en: 'You are allowed to leave.', answer: 'de', options: ['de', 'à', 'pour', 'd’'], explain: 'le droit de + infinitive.' }]
      },
      devoir: {
        notes: [{ kind: 'warn', title: 'Verb or noun', text: 'devoir + infinitive = must; le devoir = duty. The past participle dû takes a circumflex in the masculine singular.' }],
        patterns: ['devoir + infinitive'],
        drills: [{ fr: 'Il ___ partir maintenant.', en: 'He must leave now.', answer: 'doit', options: ['doit', 'dois', 'devrais', 'doive'], explain: 'il + devoir = doit.' }]
      },
      pouvoir: {
        notes: [{ kind: 'tip', title: 'pouvoir + infinitive', text: 'pouvoir + infinitive = can, to be able to. The noun le pouvoir = power.' }],
        patterns: ['pouvoir + infinitive'],
        drills: [{ fr: 'Elle ___ venir demain.', en: 'She can come tomorrow.', answer: 'peut', options: ['peut', 'peux', 'pouvoir', 'pourrais'], explain: 'elle + pouvoir = peut.' }]
      },
      vouloir: {
        notes: [{ kind: 'tip', title: 'Politeness', text: 'vouloir bien = to be willing; je voudrais = I would like (polite). vouloir que + subjunctive.' }],
        patterns: ['vouloir + infinitive', 'vouloir que + subjunctive'],
        drills: [{ fr: 'Il ___ que tu viennes.', en: 'He wants you to come.', answer: 'veut', options: ['veut', 'veux', 'voulu', 'voudrais'], explain: 'vouloir que + subjunctive; il veut.' }]
      },
      falloir: {
        notes: [{ kind: 'warn', title: 'Impersonal', text: 'falloir exists only as il faut. il faut + infinitive = one must; il faut que + subjunctive.' }],
        patterns: ['il faut + infinitive', 'il faut que + subjunctive'],
        drills: [{ fr: '___ faut partir.', en: 'We must leave.', answer: 'Il', options: ['Il', 'Elle', 'On', 'Ce'], explain: 'The only present form is il faut.' }]
      },
      valoir: {
        notes: [{ kind: 'tip', title: 'valoir mieux', text: 'valoir mieux = to be better: il vaut mieux partir. The present is il vaut.' }],
        patterns: ['il vaut mieux + infinitive'],
        drills: [{ fr: 'Il ___ mieux attendre.', en: 'It is better to wait.', answer: 'vaut', options: ['vaut', 'vault', 'vaut mieux', 'valoir'], explain: 'il vaut mieux + infinitive.' }]
      }
    }
  };
})();
