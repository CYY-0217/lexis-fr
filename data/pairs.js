/* Contrast pairs: the second half of the hand-written grammar layer.
   A pair is a dictionary entry in its own right — two (or more) forms that a
   learner keeps mixing up, with the contrast stated explicitly and one drill
   per form. Loaded after data/grammar.js. */
(function () {
  'use strict';

  var G = window.FV_GRAMMAR;
  if (!G) return;

  G.pairGroups = [
    { id: 'verbprep', name: 'Verb + preposition' },
    { id: 'infinitive', name: 'Verb + infinitive' },
    { id: 'wordpairs', name: 'Word pairs' },
    { id: 'timeplace', name: 'Time, place & function words' }
  ];

  G.pairs = {
    /* ------------------------------------------------ verb + preposition */

    p_penser: {
      fr: 'penser à / penser de',
      pos: 'verb + preposition',
      gloss: 'to think about / to think of',
      group: 'verbprep',
      uses: [
        { form: 'penser à', gloss: 'to think about, to keep in mind', ex: { fr: 'Je pense à toi.', en: 'I am thinking of you.' } },
        { form: 'penser de', gloss: 'to think of, to have an opinion about', ex: { fr: 'Qu’est-ce que tu penses de ce film ?', en: 'What do you think of this film?' } }
      ],
      note: { kind: 'warn', title: 'Memory vs opinion', text: 'penser à asks what is on your mind. penser de asks for an opinion and normally appears in a question: Qu’est-ce que tu penses de…? Do not say je pense de lui on its own.' },
      related: ['p_croire', 'p_parler'],
      drills: [
        { fr: 'Je pense ___ toi.', en: 'I am thinking of you.', answer: 'à', options: ['à', 'de', 'pour', 'sur'], explain: 'Someone on your mind takes penser à.' },
        { fr: 'Qu’est-ce que tu penses ___ ce livre ?', en: 'What do you think of this book?', answer: 'de', options: ['de', 'à', 'pour', 'avec'], explain: 'An opinion takes penser de.' }
      ]
    },

    p_jouer: {
      fr: 'jouer à / jouer de',
      pos: 'verb + preposition',
      gloss: 'to play a sport or game / to play an instrument',
      group: 'verbprep',
      uses: [
        { form: 'jouer à', gloss: 'to play a sport or a game', ex: { fr: 'Il joue au football.', en: 'He plays football.' } },
        { form: 'jouer de', gloss: 'to play a musical instrument', ex: { fr: 'Elle joue du piano.', en: 'She plays the piano.' } }
      ],
      note: { kind: 'warn', title: 'Sport or instrument', text: 'Sport and games take à (jouer au tennis, jouer aux cartes). Instruments take de (jouer du piano, jouer de la guitare). The article contracts: à + le = au, de + le = du.' },
      related: ['p_faire'],
      drills: [
        { fr: 'Elle joue ___ piano.', en: 'She plays the piano.', answer: 'du', options: ['du', 'au', 'le', 'de'], explain: 'Instrument: jouer de + le → du.' },
        { fr: 'Nous jouons ___ tennis.', en: 'We play tennis.', answer: 'au', options: ['au', 'du', 'le', 'à'], explain: 'Sport: jouer à + le → au.' }
      ]
    },

    p_merci: {
      fr: 'merci de / merci pour',
      pos: 'expression + preposition',
      gloss: 'thank you for doing / thank you for a thing',
      group: 'verbprep',
      uses: [
        { form: 'merci de + infinitive', gloss: 'thank you for doing something', ex: { fr: 'Merci de m’avoir aidé.', en: 'Thank you for helping me.' } },
        { form: 'merci pour + noun', gloss: 'thank you for a thing', ex: { fr: 'Merci pour ton aide.', en: 'Thank you for your help.' } }
      ],
      note: { kind: 'warn', title: 'Two shapes', text: 'Before an infinitive, use de: merci d’être venu. Before a noun, pour is the everyday choice: merci pour le cadeau. Merci de + noun also exists but sounds more formal.' },
      related: ['p_remercier'],
      drills: [
        { fr: 'Merci ___ ton aide.', en: 'Thank you for your help.', answer: 'pour', options: ['pour', 'de', 'à', 'avec'], explain: 'A noun normally takes merci pour.' },
        { fr: 'Merci ___ être venu.', en: 'Thank you for coming.', answer: 'd’', options: ['d’', 'de', 'pour', 'à'], explain: 'An infinitive takes merci de; before a vowel, d’être.' }
      ]
    },

    p_parler: {
      fr: 'parler à / parler de',
      pos: 'verb + preposition',
      gloss: 'to talk to / to talk about',
      group: 'verbprep',
      uses: [
        { form: 'parler à', gloss: 'to speak to someone', ex: { fr: 'Je parle à Marie.', en: 'I am talking to Marie.' } },
        { form: 'parler de', gloss: 'to talk about something', ex: { fr: 'Nous parlons de toi.', en: 'We are talking about you.' } }
      ],
      note: { kind: 'warn', title: 'Person or topic', text: 'parler à + person = address them. parler de + topic = discuss them. Je lui parle (I speak to him) vs j’en parle (I speak about it).' },
      related: ['p_dire', 'p_dire_parler'],
      drills: [
        { fr: 'Elle parle ___ son frère.', en: 'She is talking to her brother.', answer: 'à', options: ['à', 'de', 'avec', 'pour'], explain: 'The person addressed takes parler à.' },
        { fr: 'Ils parlent ___ la politique.', en: 'They talk about politics.', answer: 'de', options: ['de', 'à', 'sur', 'pour'], explain: 'The topic takes parler de.' }
      ]
    },

    p_croire: {
      fr: 'croire à / croire en',
      pos: 'verb + preposition',
      gloss: 'to believe in the existence of / to believe in, trust',
      group: 'verbprep',
      uses: [
        { form: 'croire à', gloss: 'to believe in (an idea, a method, a thing)', ex: { fr: 'Je crois à ce projet.', en: 'I believe in this project.' } },
        { form: 'croire en', gloss: 'to believe in (a person, a value, a god)', ex: { fr: 'Je crois en toi.', en: 'I believe in you.' } }
      ],
      note: { kind: 'warn', title: 'Thing or person', text: 'croire à + thing or idea (croire au progrès). croire en + person or transcendent value (croire en Dieu, croire en l’amour). croire que = to think that.' },
      related: ['p_penser'],
      drills: [
        { fr: 'Je crois ___ toi.', en: 'I believe in you.', answer: 'en', options: ['en', 'à', 'de', 'pour'], explain: 'Belief in a person takes croire en.' },
        { fr: 'Elle croit ___ ce projet.', en: 'She believes in this project.', answer: 'à', options: ['à', 'en', 'de', 'pour'], explain: 'Belief in an idea or project takes croire à.' }
      ]
    },

    p_tenir: {
      fr: 'tenir à / tenir de',
      pos: 'verb + preposition',
      gloss: 'to care about / to take after',
      group: 'verbprep',
      uses: [
        { form: 'tenir à', gloss: 'to care about, to insist on', ex: { fr: 'Je tiens à ce livre.', en: 'I care about this book.' } },
        { form: 'tenir de', gloss: 'to take after someone', ex: { fr: 'Il tient de son père.', en: 'He takes after his father.' } }
      ],
      note: { kind: 'warn', title: 'Care vs resemblance', text: 'tenir à = value, insist on (tenir à faire = insist on doing). tenir de = resemble, inherit from. The two are not interchangeable.' },
      related: ['p_penser'],
      drills: [
        { fr: 'Elle tient ___ son indépendance.', en: 'She values her independence.', answer: 'à', options: ['à', 'de', 'pour', 'sur'], explain: 'To value something takes tenir à.' },
        { fr: 'Il tient ___ sa mère.', en: 'He takes after his mother.', answer: 'de', options: ['de', 'à', 'avec', 'pour'], explain: 'Resemblance takes tenir de.' }
      ]
    },

    p_servir: {
      fr: 'servir à / servir de',
      pos: 'verb + preposition',
      gloss: 'to be used for / to serve as',
      group: 'verbprep',
      uses: [
        { form: 'servir à', gloss: 'to be used for, to be useful for', ex: { fr: 'Ce couteau sert à couper.', en: 'This knife is used for cutting.' } },
        { form: 'servir de', gloss: 'to serve as', ex: { fr: 'Cette pièce sert de bureau.', en: 'This room serves as an office.' } }
      ],
      note: { kind: 'warn', title: 'Purpose vs role', text: 'servir à + infinitive states a purpose. servir de + noun states a role or function. serviable = helpful is a different word.' },
      related: ['p_jouer'],
      drills: [
        { fr: 'Ce logiciel sert ___ traduire.', en: 'This software is used for translating.', answer: 'à', options: ['à', 'de', 'pour', 'en'], explain: 'A purpose takes servir à + infinitive.' },
        { fr: 'La table sert ___ bureau.', en: 'The table serves as a desk.', answer: 'de', options: ['de', 'à', 'pour', 'comme'], explain: 'A role takes servir de.' }
      ]
    },

    p_repondre: {
      fr: 'répondre à / répondre de',
      pos: 'verb + preposition',
      gloss: 'to answer / to vouch for',
      group: 'verbprep',
      uses: [
        { form: 'répondre à', gloss: 'to answer (a person, a question)', ex: { fr: 'Réponds à ma question.', en: 'Answer my question.' } },
        { form: 'répondre de', gloss: 'to vouch for, be responsible for', ex: { fr: 'Je réponds de lui.', en: 'I vouch for him.' } }
      ],
      note: { kind: 'warn', title: 'Answer vs responsibility', text: 'répondre à = answer. répondre de = vouch for someone or be accountable for something. There is no direct object: répondre à une question.' },
      related: ['p_demander'],
      drills: [
        { fr: 'Elle a répondu ___ la question.', en: 'She answered the question.', answer: 'à', options: ['à', 'de', 'pour', 'sur'], explain: 'Answering takes répondre à.' },
        { fr: 'Je réponds ___ mon frère.', en: 'I vouch for my brother.', answer: 'de', options: ['de', 'à', 'pour', 'avec'], explain: 'Vouching for someone takes répondre de.' }
      ]
    },

    p_dependre: {
      fr: 'dépendre de',
      pos: 'verb + preposition',
      gloss: 'to depend on',
      group: 'verbprep',
      uses: [{ form: 'dépendre de', gloss: 'to depend on', ex: { fr: 'Tout dépend de toi.', en: 'It all depends on you.' } }],
      note: { kind: 'warn', title: 'de, never à', text: 'dépendre always takes de: cela dépend du temps. Do not translate the English on with sur.' },
      related: ['p_venir'],
      drills: [{ fr: 'Cela dépend ___ temps.', en: 'It depends on the weather.', answer: 'du', options: ['du', 'au', 'de', 'le'], explain: 'dépendre de + le → du.' }]
    },

    p_agir: {
      fr: 's’agir de',
      pos: 'impersonal verb',
      gloss: 'to be about, to be a matter of',
      group: 'verbprep',
      uses: [{ form: 'il s’agit de', gloss: 'it is about, the question is', ex: { fr: 'Il s’agit d’un problème grave.', en: 'It is a serious problem.' } }],
      note: { kind: 'warn', title: 'Impersonal', text: 'Only il s’agit de exists. Il s’agit de + noun or infinitive. Do not use it for “to act”: that is agir.' },
      related: ['p_penser'],
      drills: [{ fr: 'Il s’agit ___ ton avenir.', en: 'It is about your future.', answer: 'de', options: ['de', 'à', 'pour', 'sur'], explain: 's’agir de + noun.' }]
    },

    p_occuper: {
      fr: 's’occuper de',
      pos: 'pronominal verb + preposition',
      gloss: 'to look after, to deal with',
      group: 'verbprep',
      uses: [{ form: 's’occuper de', gloss: 'to take care of, to handle', ex: { fr: 'Je m’occupe des enfants.', en: 'I look after the children.' } }],
      note: { kind: 'warn', title: 'Reflexive + de', text: 's’occuper de = deal with. occuper without se = occupy. The reflexive changes the meaning.' },
      related: ['p_interesser'],
      drills: [{ fr: 'Elle s’occupe ___ enfants.', en: 'She looks after the children.', answer: 'des', options: ['des', 'de', 'aux', 'les'], explain: 'de + les → des enfants.' }]
    },

    p_souvenir: {
      fr: 'se souvenir de / se rappeler',
      pos: 'verb pattern',
      gloss: 'to remember',
      group: 'verbprep',
      uses: [
        { form: 'se souvenir de', gloss: 'to remember (with de)', ex: { fr: 'Je me souviens de toi.', en: 'I remember you.' } },
        { form: 'se rappeler', gloss: 'to remember (direct object)', ex: { fr: 'Je me rappelle ton nom.', en: 'I remember your name.' } }
      ],
      note: { kind: 'warn', title: 'One takes de, one does not', text: 'se souvenir de + noun. se rappeler + direct object, without de (prescriptive). In speech you will hear se rappeler de, but the careful form is se rappeler quelque chose.' },
      related: ['p_oublier'],
      drills: [
        { fr: 'Je me souviens ___ toi.', en: 'I remember you.', answer: 'de', options: ['de', 'à', 'que', 'avec'], explain: 'se souvenir de.' },
        { fr: 'Je me rappelle ___ nom.', en: 'I remember your name.', answer: 'ton', options: ['ton', 'de ton', 'à ton', 'du'], explain: 'se rappeler takes a direct object, no de.' }
      ]
    },

    p_interesser: {
      fr: 's’intéresser à',
      pos: 'pronominal verb + preposition',
      gloss: 'to be interested in',
      group: 'verbprep',
      uses: [{ form: 's’intéresser à', gloss: 'to be interested in', ex: { fr: 'Je m’intéresse à l’art.', en: 'I am interested in art.' } }],
      note: { kind: 'warn', title: 'à, not dans', text: 's’intéresser à + noun. intéressant = interesting; intéressé = interested. Do not use pour.' },
      related: ['p_participer'],
      drills: [{ fr: 'Elle s’intéresse ___ musique.', en: 'She is interested in music.', answer: 'à la', options: ['à la', 'de la', 'pour la', 'dans la'], explain: 's’intéresser à + feminine noun → à la.' }]
    },

    p_participer: {
      fr: 'participer à',
      pos: 'verb + preposition',
      gloss: 'to take part in',
      group: 'verbprep',
      uses: [{ form: 'participer à', gloss: 'to take part in', ex: { fr: 'Il participe au marathon.', en: 'He takes part in the marathon.' } }],
      note: { kind: 'warn', title: 'à, not dans', text: 'participer à + activity. The noun is la participation à.' },
      related: ['p_assister'],
      drills: [{ fr: 'Nous participons ___ réunion.', en: 'We are taking part in the meeting.', answer: 'à la', options: ['à la', 'de la', 'dans la', 'pour la'], explain: 'participer à + feminine noun.' }]
    },

    p_assister: {
      fr: 'assister à',
      pos: 'verb + preposition',
      gloss: 'to attend',
      group: 'verbprep',
      uses: [{ form: 'assister à', gloss: 'to attend, to be present at', ex: { fr: 'J’ai assisté au concert.', en: 'I attended the concert.' } }],
      note: { kind: 'warn', title: 'False friend', text: 'assister à = attend, not assist. To help someone is aider. The preposition is à.' },
      related: ['p_participer'],
      drills: [{ fr: 'Elle a assisté ___ spectacle.', en: 'She attended the show.', answer: 'au', options: ['au', 'à', 'le', 'du'], explain: 'assister à + le → au.' }]
    },

    p_gouter: {
      fr: 'goûter à',
      pos: 'verb + preposition',
      gloss: 'to taste, to try',
      group: 'verbprep',
      uses: [{ form: 'goûter à', gloss: 'to taste a little of', ex: { fr: 'Goûte à ce gâteau.', en: 'Try this cake.' } }],
      note: { kind: 'tip', title: 'With or without à', text: 'goûter à + noun = try a little. goûter + noun is also used, especially for wine. Both are correct; à emphasises a small taste.' },
      related: ['p_jouer'],
      drills: [{ fr: 'Tu veux goûter ___ soupe ?', en: 'Do you want to taste the soup?', answer: 'à la', options: ['à la', 'de la', 'la', 'pour la'], explain: 'A small taste takes goûter à.' }]
    },

    p_aider: {
      fr: 'aider à',
      pos: 'verb + preposition',
      gloss: 'to help to',
      group: 'verbprep',
      uses: [{ form: 'aider à', gloss: 'to help (someone) to do', ex: { fr: 'Il m’aide à porter.', en: 'He helps me carry it.' } }],
      note: { kind: 'tip', title: 'Two objects', text: 'aider quelqu’un à faire quelque chose. The person is a direct object (je l’aide), the action takes à.' },
      related: ['p_apprendre'],
      drills: [{ fr: 'Elle m’aide ___ apprendre.', en: 'She helps me learn.', answer: 'à', options: ['à', 'de', 'pour', 'en'], explain: 'Help someone to do = aider à + infinitive.' }]
    },

    p_hesiter: {
      fr: 'hésiter à',
      pos: 'verb + preposition',
      gloss: 'to hesitate to',
      group: 'verbprep',
      uses: [{ form: 'hésiter à', gloss: 'to hesitate to do', ex: { fr: 'N’hésite pas à demander.', en: 'Do not hesitate to ask.' } }],
      note: { kind: 'warn', title: 'à, not de', text: 'hésiter à + infinitive. The noun is une hésitation.' },
      related: ['p_decider'],
      drills: [{ fr: 'N’hésitez pas ___ demander.', en: 'Do not hesitate to ask.', answer: 'à', options: ['à', 'de', 'pour', 'en'], explain: 'hésiter à + infinitive.' }]
    },

    p_reussir: {
      fr: 'réussir à',
      pos: 'verb + preposition',
      gloss: 'to succeed in, to manage to',
      group: 'verbprep',
      uses: [{ form: 'réussir à', gloss: 'to manage to do', ex: { fr: 'J’ai réussi à le convaincre.', en: 'I managed to convince him.' } }],
      note: { kind: 'warn', title: 'à + infinitive', text: 'réussir à faire = manage to do. réussir un examen = pass an exam, with a direct object and no preposition.' },
      related: ['p_arriver'],
      drills: [{ fr: 'Elle a réussi ___ finir.', en: 'She managed to finish.', answer: 'à', options: ['à', 'de', 'pour', 'en'], explain: 'Manage to do = réussir à.' }]
    },

    p_arriver: {
      fr: 'arriver à / arriver de',
      pos: 'verb + preposition',
      gloss: 'to manage to / to arrive from',
      group: 'verbprep',
      uses: [
        { form: 'arriver à', gloss: 'to manage to, to reach', ex: { fr: 'Je n’arrive pas à dormir.', en: 'I cannot manage to sleep.' } },
        { form: 'arriver de', gloss: 'to arrive from', ex: { fr: 'Le train arrive de Lyon.', en: 'The train is arriving from Lyon.' } }
      ],
      note: { kind: 'warn', title: 'Two meanings', text: 'arriver à + infinitive = manage to. arriver de + place = come from. arriver à + place = reach a place.' },
      related: ['p_reussir', 'p_venir'],
      drills: [
        { fr: 'Je n’arrive pas ___ ouvrir.', en: 'I cannot manage to open it.', answer: 'à', options: ['à', 'de', 'pour', 'en'], explain: 'Manage to = arriver à.' },
        { fr: 'Il arrive ___ Paris.', en: 'He is arriving from Paris.', answer: 'de', options: ['de', 'à', 'en', 'pour'], explain: 'Origin takes arriver de.' }
      ]
    },

    p_apprendre: {
      fr: 'apprendre à / apprendre de',
      pos: 'verb + preposition',
      gloss: 'to learn to / to learn from',
      group: 'verbprep',
      uses: [
        { form: 'apprendre à', gloss: 'to learn to do', ex: { fr: 'J’apprends à nager.', en: 'I am learning to swim.' } },
        { form: 'apprendre de', gloss: 'to learn from', ex: { fr: 'On apprend de ses erreurs.', en: 'We learn from our mistakes.' } }
      ],
      note: { kind: 'warn', title: 'Skill vs source', text: 'apprendre à + infinitive = learn a skill. apprendre de + noun = learn from a source or mistake. apprendre quelque chose à quelqu’un = teach someone something.' },
      related: ['p_aider'],
      drills: [
        { fr: 'Elle apprend ___ lire.', en: 'She is learning to read.', answer: 'à', options: ['à', 'de', 'pour', 'en'], explain: 'A skill takes apprendre à.' },
        { fr: 'Nous apprenons ___ nos erreurs.', en: 'We learn from our mistakes.', answer: 'de', options: ['de', 'à', 'avec', 'sur'], explain: 'A source takes apprendre de.' }
      ]
    },

    p_demander: {
      fr: 'demander à / demander de',
      pos: 'verb pattern',
      gloss: 'to ask someone / to ask someone to do',
      group: 'verbprep',
      uses: [
        { form: 'demander quelque chose à quelqu’un', gloss: 'to ask someone for something', ex: { fr: 'Je demande un conseil à mon père.', en: 'I ask my father for advice.' } },
        { form: 'demander à quelqu’un de faire', gloss: 'to ask someone to do something', ex: { fr: 'Je lui demande de venir.', en: 'I ask him to come.' } }
      ],
      note: { kind: 'warn', title: 'The person takes à', text: 'The person asked is an indirect object with à. The action is introduced by de. Do not say demander quelqu’un.' },
      related: ['p_dire', 'p_repondre'],
      drills: [
        { fr: 'Je demande de l’aide ___ mon voisin.', en: 'I ask my neighbour for help.', answer: 'à', options: ['à', 'de', 'pour', 'chez'], explain: 'Ask a person for something = demander à.' },
        { fr: 'Elle me demande ___ partir.', en: 'She asks me to leave.', answer: 'de', options: ['de', 'à', 'pour', 'que'], explain: 'Ask someone to do = demander de + infinitive.' }
      ]
    },

    p_dire: {
      fr: 'dire à / dire de',
      pos: 'verb pattern',
      gloss: 'to tell someone / to tell someone to do',
      group: 'verbprep',
      uses: [
        { form: 'dire quelque chose à quelqu’un', gloss: 'to say something to someone', ex: { fr: 'Je dis la vérité à Marie.', en: 'I tell Marie the truth.' } },
        { form: 'dire à quelqu’un de faire', gloss: 'to tell someone to do', ex: { fr: 'Il me dit de partir.', en: 'He tells me to leave.' } }
      ],
      note: { kind: 'warn', title: 'Person and action', text: 'The listener takes à (dire à quelqu’un). The instruction takes de + infinitive (dire de faire). dire que = say that.' },
      related: ['p_demander', 'p_dire_parler'],
      drills: [
        { fr: 'Elle dit bonjour ___ voisins.', en: 'She says hello to the neighbours.', answer: 'aux', options: ['aux', 'des', 'les', 'à'], explain: 'dire à + les → aux.' },
        { fr: 'Il m’a dit ___ attendre.', en: 'He told me to wait.', answer: 'd’', options: ['d’', 'de', 'à', 'pour'], explain: 'Tell someone to do = dire de; before a vowel, d’attendre.' }
      ]
    },

    p_permettre: {
      fr: 'permettre à / permettre de',
      pos: 'verb pattern',
      gloss: 'to allow someone / to make it possible to',
      group: 'verbprep',
      uses: [
        { form: 'permettre à quelqu’un de faire', gloss: 'to allow someone to do', ex: { fr: 'Il me permet de sortir.', en: 'He allows me to go out.' } },
        { form: 'permettre de faire', gloss: 'to make it possible to do', ex: { fr: 'Ce stage permet de progresser.', en: 'This internship makes it possible to improve.' } }
      ],
      note: { kind: 'warn', title: 'Person with à', text: 'The person allowed is indirect: permettre à quelqu’un de faire. Without a person, permettre de + infinitive.' },
      related: ['p_interdire'],
      drills: [
        { fr: 'Elle permet ___ enfants de jouer.', en: 'She allows the children to play.', answer: 'aux', options: ['aux', 'des', 'les', 'à'], explain: 'permettre à + les → aux enfants.' },
        { fr: 'Ce livre permet ___ comprendre.', en: 'This book makes it possible to understand.', answer: 'de', options: ['de', 'à', 'pour', 'd’'], explain: 'No person: permettre de + infinitive.' }
      ]
    },

    p_interdire: {
      fr: 'interdire à / interdire de',
      pos: 'verb pattern',
      gloss: 'to forbid someone / to forbid doing',
      group: 'verbprep',
      uses: [
        { form: 'interdire à quelqu’un de faire', gloss: 'to forbid someone to do', ex: { fr: 'On lui interdit de fumer.', en: 'He is forbidden to smoke.' } },
        { form: 'interdire de faire', gloss: 'to forbid doing', ex: { fr: 'Il est interdit de fumer.', en: 'Smoking is forbidden.' } }
      ],
      note: { kind: 'warn', title: 'Same shape as permettre', text: 'interdire à quelqu’un de faire. Without a person: interdire de + infinitive. The past participle is interdit.' },
      related: ['p_permettre'],
      drills: [
        { fr: 'Il est interdit ___ fumer.', en: 'Smoking is forbidden.', answer: 'de', options: ['de', 'à', 'pour', 'd’'], explain: 'Impersonal: interdire de + infinitive.' }
      ]
    },

    p_remercier: {
      fr: 'remercier de / remercier pour',
      pos: 'verb + preposition',
      gloss: 'to thank for doing / to thank for a thing',
      group: 'verbprep',
      uses: [
        { form: 'remercier de + infinitive', gloss: 'to thank someone for doing', ex: { fr: 'Je te remercie de m’avoir aidé.', en: 'Thank you for helping me.' } },
        { form: 'remercier pour + noun', gloss: 'to thank someone for a thing', ex: { fr: 'Je te remercie pour ton aide.', en: 'Thank you for your help.' } }
      ],
      note: { kind: 'tip', title: 'Same split as merci', text: 'de before an infinitive, pour before a noun is the natural choice. remercier quelqu’un de/pour quelque chose.' },
      related: ['p_merci', 'p_feliciter'],
      drills: [
        { fr: 'Je te remercie ___ ton cadeau.', en: 'Thank you for your present.', answer: 'pour', options: ['pour', 'de', 'à', 'd’'], explain: 'A noun takes remercier pour.' },
        { fr: 'Elle m’a remercié ___ être venu.', en: 'She thanked me for coming.', answer: 'd’', options: ['d’', 'de', 'pour', 'à'], explain: 'An infinitive takes remercier de; before a vowel, d’être.' }
      ]
    },

    p_feliciter: {
      fr: 'féliciter de / féliciter pour',
      pos: 'verb + preposition',
      gloss: 'to congratulate on',
      group: 'verbprep',
      uses: [
        { form: 'féliciter de + infinitive / noun', gloss: 'to congratulate on doing', ex: { fr: 'Je te félicite d’avoir réussi.', en: 'I congratulate you on succeeding.' } },
        { form: 'féliciter pour + noun', gloss: 'to congratulate for something', ex: { fr: 'Je te félicite pour ce prix.', en: 'I congratulate you on this prize.' } }
      ],
      note: { kind: 'tip', title: 'Both exist', text: 'pour is the everyday choice with a noun; de is common before an infinitive. Félicitations ! is the standalone noun.' },
      related: ['p_remercier'],
      drills: [
        { fr: 'Je te félicite ___ ton succès.', en: 'I congratulate you on your success.', answer: 'pour', options: ['pour', 'de', 'à', 'd’'], explain: 'A noun takes féliciter pour.' }
      ]
    },

    p_excuser: {
      fr: 's’excuser de / s’excuser pour',
      pos: 'verb + preposition',
      gloss: 'to apologise for',
      group: 'verbprep',
      uses: [
        { form: 's’excuser de + infinitive', gloss: 'to apologise for doing', ex: { fr: 'Je m’excuse de te déranger.', en: 'I apologise for disturbing you.' } },
        { form: 's’excuser pour + noun', gloss: 'to apologise for something', ex: { fr: 'Je m’excuse pour le retard.', en: 'I apologise for the delay.' } }
      ],
      note: { kind: 'warn', title: 'Reflexive', text: 'The verb is s’excuser. Without se, excuser means to excuse someone else: excusez-moi.' },
      related: ['p_remercier'],
      drills: [
        { fr: 'Je m’excuse ___ le retard.', en: 'I apologise for the delay.', answer: 'pour', options: ['pour', 'de', 'à', 'd’'], explain: 'A noun takes s’excuser pour.' }
      ]
    },

    p_profiter: {
      fr: 'profiter de',
      pos: 'verb + preposition',
      gloss: 'to take advantage of, to enjoy',
      group: 'verbprep',
      uses: [{ form: 'profiter de', gloss: 'to make the most of', ex: { fr: 'Profite de tes vacances.', en: 'Enjoy your holiday.' } }],
      note: { kind: 'warn', title: 'de, not à', text: 'profiter de + noun. The noun is le profit, but the verb pattern is fixed. profiter à quelqu’un = to benefit someone.' },
      related: ['p_servir'],
      drills: [{ fr: 'Elle profite ___ soleil.', en: 'She enjoys the sun.', answer: 'du', options: ['du', 'au', 'le', 'de'], explain: 'profiter de + le → du.' }]
    },

    p_changer: {
      fr: 'changer de / changer',
      pos: 'verb pattern',
      gloss: 'to change (one’s) something / to change something',
      group: 'verbprep',
      uses: [
        { form: 'changer de + noun', gloss: 'to switch, to change one’s', ex: { fr: 'Je change de train.', en: 'I am changing trains.' } },
        { form: 'changer + noun', gloss: 'to change something', ex: { fr: 'Je change la batterie.', en: 'I am changing the battery.' } }
      ],
      note: { kind: 'warn', title: 'de for a switch', text: 'changer de + noun = move to a different one (train, maison, idée). changer + direct object = modify the thing itself (la batterie, le monde).' },
      related: ['p_essayer'],
      drills: [{ fr: 'Il change ___ voiture.', en: 'He is changing cars.', answer: 'de', options: ['de', 'la', 'une', 'à'], explain: 'Switching to another car takes changer de.' }]
    },

    /* --------------------------------------------------- verb + infinitive */

    p_decider: {
      fr: 'décider de',
      pos: 'verb + preposition',
      gloss: 'to decide to',
      group: 'infinitive',
      uses: [{ form: 'décider de', gloss: 'to decide to do', ex: { fr: 'J’ai décidé de partir.', en: 'I decided to leave.' } }],
      note: { kind: 'warn', title: 'de + infinitive', text: 'décider de + infinitive. The noun is une décision. se décider à = finally make up one’s mind.' },
      related: ['p_choisir'],
      drills: [{ fr: 'Elle a décidé ___ rester.', en: 'She decided to stay.', answer: 'de', options: ['de', 'à', 'pour', 'en'], explain: 'decide to = décider de.' }]
    },

    p_essayer: {
      fr: 'essayer de',
      pos: 'verb + preposition',
      gloss: 'to try to',
      group: 'infinitive',
      uses: [{ form: 'essayer de', gloss: 'to try to do', ex: { fr: 'J’essaie de comprendre.', en: 'I am trying to understand.' } }],
      note: { kind: 'warn', title: 'de + infinitive', text: 'essayer de faire = try to do. essayer + noun = try something (essayer un gâteau). The preposition changes the meaning.' },
      related: ['p_arreter'],
      drills: [{ fr: 'Il essaie ___ ouvrir la porte.', en: 'He is trying to open the door.', answer: 'd’', options: ['d’', 'de', 'à', 'pour'], explain: 'essayer de; before a vowel, d’ouvrir.' }]
    },

    p_arreter: {
      fr: 'arrêter de',
      pos: 'verb + preposition',
      gloss: 'to stop doing',
      group: 'infinitive',
      uses: [{ form: 'arrêter de', gloss: 'to stop doing', ex: { fr: 'Il a arrêté de fumer.', en: 'He stopped smoking.' } }],
      note: { kind: 'warn', title: 'de + infinitive', text: 'arrêter de + infinitive. arrêter + noun = stop a thing (arrêter le bus). s’arrêter = come to a stop.' },
      related: ['p_continuer'],
      drills: [{ fr: 'Elle a arrêté ___ travailler.', en: 'She stopped working.', answer: 'de', options: ['de', 'à', 'pour', 'en'], explain: 'stop doing = arrêter de.' }]
    },

    p_oublier: {
      fr: 'oublier de / oublier',
      pos: 'verb pattern',
      gloss: 'to forget to / to forget something',
      group: 'infinitive',
      uses: [
        { form: 'oublier de + infinitive', gloss: 'to forget to do', ex: { fr: 'J’ai oublié de téléphoner.', en: 'I forgot to call.' } },
        { form: 'oublier + noun', gloss: 'to forget something', ex: { fr: 'J’ai oublié mes clés.', en: 'I forgot my keys.' } }
      ],
      note: { kind: 'warn', title: 'The de is the difference', text: 'oublier de faire = forget to do. oublier quelque chose = forget a thing. Do not use de before a plain noun.' },
      related: ['p_souvenir'],
      drills: [{ fr: 'J’ai oublié ___ fermer la porte.', en: 'I forgot to close the door.', answer: 'de', options: ['de', 'à', 'pour', 'en'], explain: 'Forget to do = oublier de.' }]
    },

    p_refuser: {
      fr: 'refuser de',
      pos: 'verb + preposition',
      gloss: 'to refuse to',
      group: 'infinitive',
      uses: [{ form: 'refuser de', gloss: 'to refuse to do', ex: { fr: 'Il refuse de répondre.', en: 'He refuses to answer.' } }],
      note: { kind: 'warn', title: 'de + infinitive', text: 'refuser de + infinitive. The opposite accepter de also takes de.' },
      related: ['p_accepter'],
      drills: [{ fr: 'Elle refuse ___ venir.', en: 'She refuses to come.', answer: 'de', options: ['de', 'à', 'pour', 'en'], explain: 'refuse to = refuser de.' }]
    },

    p_accepter: {
      fr: 'accepter de',
      pos: 'verb + preposition',
      gloss: 'to agree to',
      group: 'infinitive',
      uses: [{ form: 'accepter de', gloss: 'to agree to do', ex: { fr: 'Il a accepté de nous aider.', en: 'He agreed to help us.' } }],
      note: { kind: 'warn', title: 'de + infinitive', text: 'accepter de + infinitive. accepter + noun = accept a thing.' },
      related: ['p_refuser'],
      drills: [{ fr: 'Elle accepte ___ venir.', en: 'She agrees to come.', answer: 'de', options: ['de', 'à', 'pour', 'en'], explain: 'agree to = accepter de.' }]
    },

    p_eviter: {
      fr: 'éviter de',
      pos: 'verb + preposition',
      gloss: 'to avoid doing',
      group: 'infinitive',
      uses: [{ form: 'éviter de', gloss: 'to avoid doing', ex: { fr: 'Évite de trop manger.', en: 'Avoid eating too much.' } }],
      note: { kind: 'warn', title: 'de + infinitive', text: 'éviter de + infinitive. évite que + subjunctive for a different subject.' },
      related: ['p_essayer'],
      drills: [{ fr: 'Il faut éviter ___ fumer.', en: 'One should avoid smoking.', answer: 'de', options: ['de', 'à', 'pour', 'en'], explain: 'avoid doing = éviter de.' }]
    },

    p_choisir: {
      fr: 'choisir de',
      pos: 'verb + preposition',
      gloss: 'to choose to',
      group: 'infinitive',
      uses: [{ form: 'choisir de', gloss: 'to choose to do', ex: { fr: 'J’ai choisi de rester.', en: 'I chose to stay.' } }],
      note: { kind: 'tip', title: 'de + infinitive', text: 'choisir de + infinitive. choisir + noun = choose a thing.' },
      related: ['p_decider'],
      drills: [{ fr: 'Elle a choisi ___ partir.', en: 'She chose to leave.', answer: 'de', options: ['de', 'à', 'pour', 'en'], explain: 'choose to = choisir de.' }]
    },

    p_promettre: {
      fr: 'promettre de',
      pos: 'verb + preposition',
      gloss: 'to promise to',
      group: 'infinitive',
      uses: [{ form: 'promettre de', gloss: 'to promise to do', ex: { fr: 'Je promets de revenir.', en: 'I promise to come back.' } }],
      note: { kind: 'warn', title: 'de + infinitive', text: 'promettre de + infinitive. promettre quelque chose à quelqu’un = promise something to someone.' },
      related: ['p_dire'],
      drills: [{ fr: 'Il a promis ___ appeler.', en: 'He promised to call.', answer: 'd’', options: ['d’', 'de', 'à', 'pour'], explain: 'promettre de; before a vowel, d’appeler.' }]
    },

    p_commencer: {
      fr: 'commencer à / commencer de',
      pos: 'verb + preposition',
      gloss: 'to begin to',
      group: 'infinitive',
      uses: [
        { form: 'commencer à', gloss: 'to begin to (everyday)', ex: { fr: 'Je commence à comprendre.', en: 'I am beginning to understand.' } },
        { form: 'commencer de', gloss: 'to begin to (literary)', ex: { fr: 'Il commença de parler.', en: 'He began to speak.' } }
      ],
      note: { kind: 'tip', title: 'à is the default', text: 'Both exist, but commencer à is the normal spoken form. commencer de is literary. commencer par = begin by doing.' },
      related: ['p_continuer', 'p_finir'],
      drills: [{ fr: 'Elle commence ___ pleuvoir.', en: 'It is beginning to rain.', answer: 'à', options: ['à', 'de', 'pour', 'en'], explain: 'Everyday begin to = commencer à.' }]
    },

    p_continuer: {
      fr: 'continuer à / continuer de',
      pos: 'verb + preposition',
      gloss: 'to continue to',
      group: 'infinitive',
      uses: [
        { form: 'continuer à', gloss: 'to continue to (everyday)', ex: { fr: 'Il continue à travailler.', en: 'He continues to work.' } },
        { form: 'continuer de', gloss: 'to continue to (formal)', ex: { fr: 'Elle continue de croire.', en: 'She continues to believe.' } }
      ],
      note: { kind: 'tip', title: 'Both correct', text: 'à is more common in speech; de is more formal. With a noun, continuer + noun needs no preposition: continuer son travail.' },
      related: ['p_commencer'],
      drills: [{ fr: 'Ils continuent ___ espérer.', en: 'They continue to hope.', answer: 'à', options: ['à', 'de', 'pour', 'en'], explain: 'The everyday form is continuer à.' }]
    },

    p_finir: {
      fr: 'finir de / finir par',
      pos: 'verb + preposition',
      gloss: 'to finish doing / to end up doing',
      group: 'infinitive',
      uses: [
        { form: 'finir de', gloss: 'to finish doing', ex: { fr: 'J’ai fini de manger.', en: 'I finished eating.' } },
        { form: 'finir par', gloss: 'to end up doing', ex: { fr: 'Il a fini par accepter.', en: 'He ended up accepting.' } }
      ],
      note: { kind: 'warn', title: 'Completion vs outcome', text: 'finir de = complete an action. finir par = eventually do something after a delay. The meaning changes completely.' },
      related: ['p_commencer', 'p_continuer'],
      drills: [
        { fr: 'J’ai fini ___ travailler.', en: 'I finished working.', answer: 'de', options: ['de', 'par', 'à', 'pour'], explain: 'Complete an action = finir de.' },
        { fr: 'Il a fini ___ accepter.', en: 'He ended up accepting.', answer: 'par', options: ['par', 'de', 'à', 'pour'], explain: 'End up doing = finir par.' }
      ]
    },

    p_venir: {
      fr: 'venir de',
      pos: 'verb + preposition',
      gloss: 'to come from / to have just done',
      group: 'infinitive',
      uses: [
        { form: 'venir de + place', gloss: 'to come from', ex: { fr: 'Je viens de Paris.', en: 'I come from Paris.' } },
        { form: 'venir de + infinitive', gloss: 'to have just done', ex: { fr: 'Il vient de partir.', en: 'He has just left.' } }
      ],
      note: { kind: 'warn', title: 'Same preposition, two meanings', text: 'With a place, venir de = come from. With an infinitive, venir de = have just done. Context decides.' },
      related: ['p_arriver'],
      drills: [
        { fr: 'Elle vient ___ Lyon.', en: 'She comes from Lyon.', answer: 'de', options: ['de', 'à', 'en', 'du'], explain: 'Origin of a city takes de.' },
        { fr: 'Ils viennent ___ arriver.', en: 'They have just arrived.', answer: 'd’', options: ['d’', 'de', 'à', 'pour'], explain: 'have just done = venir de; before a vowel, d’arriver.' }
      ]
    },

    p_etre_en_train: {
      fr: 'être en train de',
      pos: 'expression',
      gloss: 'to be in the middle of doing',
      group: 'infinitive',
      uses: [{ form: 'être en train de + infinitive', gloss: 'to be doing right now', ex: { fr: 'Je suis en train de lire.', en: 'I am reading right now.' } }],
      note: { kind: 'tip', title: 'Emphasis, not tense', text: 'French usually uses the present alone for “I am doing”. être en train de insists that it is happening at this moment.' },
      related: ['p_venir'],
      drills: [{ fr: 'Elle est en train ___ manger.', en: 'She is eating right now.', answer: 'de', options: ['de', 'à', 'pour', 'd’'], explain: 'être en train de + infinitive.' }]
    },

    p_avoir_besoin: {
      fr: 'avoir besoin de',
      pos: 'expression',
      gloss: 'to need',
      group: 'infinitive',
      uses: [{ form: 'avoir besoin de + noun / infinitive', gloss: 'to need something / to need to do', ex: { fr: 'J’ai besoin de dormir.', en: 'I need to sleep.' } }],
      note: { kind: 'warn', title: 'de, not à', text: 'avoir besoin de. The article becomes part of the expression: besoin d’aide, besoin de temps.' },
      related: ['p_avoir_envie'],
      drills: [{ fr: 'Nous avons besoin ___ dormir.', en: 'We need to sleep.', answer: 'de', options: ['de', 'à', 'pour', 'en'], explain: 'need to = avoir besoin de.' }]
    },

    p_avoir_envie: {
      fr: 'avoir envie de',
      pos: 'expression',
      gloss: 'to feel like',
      group: 'infinitive',
      uses: [{ form: 'avoir envie de + noun / infinitive', gloss: 'to feel like something / doing', ex: { fr: 'J’ai envie de sortir.', en: 'I feel like going out.' } }],
      note: { kind: 'warn', title: 'de, not à', text: 'avoir envie de. envie is feminine: une envie. For food, avoir envie de is normal; “I want” is je veux.' },
      related: ['p_avoir_besoin'],
      drills: [{ fr: 'Elle a envie ___ voyager.', en: 'She feels like travelling.', answer: 'de', options: ['de', 'à', 'pour', 'd’'], explain: 'feel like doing = avoir envie de.' }]
    },

    p_avoir_peur: {
      fr: 'avoir peur de',
      pos: 'expression',
      gloss: 'to be afraid of',
      group: 'infinitive',
      uses: [{ form: 'avoir peur de + noun / infinitive', gloss: 'to be afraid of something / of doing', ex: { fr: 'J’ai peur de tomber.', en: 'I am afraid of falling.' } }],
      note: { kind: 'warn', title: 'de, not à', text: 'avoir peur de. The adjective is effrayé, the verb effrayer. peur is feminine.' },
      related: ['p_avoir_envie'],
      drills: [{ fr: 'Il a peur ___ avion.', en: 'He is afraid of planes.', answer: 'de l’', options: ['de l’', 'du', 'au', 'le'], explain: 'de + l’avion → de l’avion.' }]
    },

    /* --------------------------------------------------------- word pairs */

    p_savoir: {
      fr: 'savoir / connaître',
      pos: 'verb pair',
      gloss: 'to know (a fact, how to) / to know (a person, a place)',
      group: 'wordpairs',
      uses: [
        { form: 'savoir', gloss: 'to know a fact, or know how to do', ex: { fr: 'Je sais nager.', en: 'I know how to swim.' } },
        { form: 'connaître', gloss: 'to know a person, a place, a work', ex: { fr: 'Je connais Marie.', en: 'I know Marie.' } }
      ],
      note: { kind: 'warn', title: 'Fact vs acquaintance', text: 'savoir + fact or infinitive (savoir que, savoir faire). connaître + person, place or thing you are familiar with. Je sais la réponse; je connais la ville.' },
      related: ['p_voir'],
      drills: [
        { fr: 'Je ___ nager.', en: 'I know how to swim.', answer: 'sais', options: ['sais', 'connais', 'sache', 'connaît'], explain: 'A skill takes savoir.' },
        { fr: 'Tu ___ Paris ?', en: 'Do you know Paris?', answer: 'connais', options: ['connais', 'sais', 'connaît', 'sache'], explain: 'A place you are familiar with takes connaître.' }
      ]
    },

    p_voir: {
      fr: 'voir / regarder',
      pos: 'verb pair',
      gloss: 'to see / to watch, to look at',
      group: 'wordpairs',
      uses: [
        { form: 'voir', gloss: 'to see, without trying', ex: { fr: 'Je vois la mer.', en: 'I see the sea.' } },
        { form: 'regarder', gloss: 'to watch, to look at deliberately', ex: { fr: 'Je regarde un film.', en: 'I am watching a film.' } }
      ],
      note: { kind: 'warn', title: 'Passive vs deliberate', text: 'voir is perception that happens to you. regarder is the action of directing your eyes. regarder la télé, not voir la télé.' },
      related: ['p_entendre'],
      drills: [{ fr: 'Elle ___ un film.', en: 'She is watching a film.', answer: 'regarde', options: ['regarde', 'voit', 'regard', 'vois'], explain: 'Watching deliberately takes regarder.' }]
    },

    p_entendre: {
      fr: 'entendre / écouter',
      pos: 'verb pair',
      gloss: 'to hear / to listen to',
      group: 'wordpairs',
      uses: [
        { form: 'entendre', gloss: 'to hear, without trying', ex: { fr: 'J’entends un bruit.', en: 'I hear a noise.' } },
        { form: 'écouter', gloss: 'to listen to deliberately', ex: { fr: 'J’écoute de la musique.', en: 'I am listening to music.' } }
      ],
      note: { kind: 'warn', title: 'Passive vs deliberate', text: 'entendre = hear. écouter = listen. écouter la radio, not entendre la radio. “entendre” never means “understand” in French.' },
      related: ['p_voir'],
      drills: [{ fr: 'J’___ de la musique.', en: 'I am listening to music.', answer: 'écoute', options: ['écoute', 'entends', 'écoutes', 'entendre'], explain: 'Listening deliberately takes écouter.' }]
    },

    p_dire_parler: {
      fr: 'dire / parler',
      pos: 'verb pair',
      gloss: 'to say, to tell / to speak, to talk',
      group: 'wordpairs',
      uses: [
        { form: 'dire', gloss: 'to say something, to tell someone', ex: { fr: 'Il dit la vérité.', en: 'He tells the truth.' } },
        { form: 'parler', gloss: 'to speak a language, to talk', ex: { fr: 'Elle parle français.', en: 'She speaks French.' } }
      ],
      note: { kind: 'warn', title: 'Transitive vs intransitive', text: 'dire needs something said (dire quelque chose à quelqu’un). parler is about the activity or a language (parler français, parler de). parler à quelqu’un = talk to them.' },
      related: ['p_parler'],
      drills: [{ fr: 'Elle ___ trois langues.', en: 'She speaks three languages.', answer: 'parle', options: ['parle', 'dit', 'dis', 'parles'], explain: 'Languages take parler.' }]
    },

    p_amener: {
      fr: 'amener / emmener',
      pos: 'verb pair',
      gloss: 'to bring a person / to take a person',
      group: 'wordpairs',
      uses: [
        { form: 'amener', gloss: 'to bring a person to here', ex: { fr: 'Amène ton frère.', en: 'Bring your brother.' } },
        { form: 'emmener', gloss: 'to take a person away', ex: { fr: 'J’emmène les enfants.', en: 'I am taking the children.' } }
      ],
      note: { kind: 'warn', title: 'People only', text: 'amener/emmener are for people (or animals). For things use apporter/emporter. The a-/em- contrast is toward vs away.' },
      related: ['p_apporter'],
      drills: [{ fr: 'Elle ___ les enfants à l’école.', en: 'She takes the children to school.', answer: 'emmène', options: ['emmène', 'amène', 'apporte', 'emporte'], explain: 'Taking people away takes emmener.' }]
    },

    p_apporter: {
      fr: 'apporter / emporter',
      pos: 'verb pair',
      gloss: 'to bring a thing / to take a thing away',
      group: 'wordpairs',
      uses: [
        { form: 'apporter', gloss: 'to bring a thing to here', ex: { fr: 'Apporte le pain.', en: 'Bring the bread.' } },
        { form: 'emporter', gloss: 'to take a thing away', ex: { fr: 'Je l’emporte chez moi.', en: 'I am taking it home.' } }
      ],
      note: { kind: 'warn', title: 'Things only', text: 'apporter/emporter are for objects. For people use amener/emmener. emporter also means take away (food).' },
      related: ['p_amener'],
      drills: [{ fr: 'Je vais ___ ce gâteau à la fête.', en: 'I am going to bring this cake to the party.', answer: 'apporter', options: ['apporter', 'emporter', 'amener', 'emmener'], explain: 'Bringing a thing takes apporter.' }]
    },

    p_bon: {
      fr: 'bon / bien',
      pos: 'word pair',
      gloss: 'good (adjective) / well (adverb)',
      group: 'wordpairs',
      uses: [
        { form: 'bon', gloss: 'good, tasty, right (adjective)', ex: { fr: 'C’est un bon restaurant.', en: 'It is a good restaurant.' } },
        { form: 'bien', gloss: 'well (adverb)', ex: { fr: 'Il travaille bien.', en: 'He works well.' } }
      ],
      note: { kind: 'warn', title: 'Adjective vs adverb', text: 'bon describes a noun (un bon livre). bien describes how a verb is done (lire bien). After être, both occur with different meanings: c’est bon = it is good/tasty; c’est bien = that is good/nice.' },
      related: ['p_meilleur'],
      drills: [{ fr: 'Elle chante ___.', en: 'She sings well.', answer: 'bien', options: ['bien', 'bon', 'meilleur', 'mieux'], explain: 'Modifying a verb takes the adverb bien.' }]
    },

    p_meilleur: {
      fr: 'meilleur / mieux',
      pos: 'word pair',
      gloss: 'better (adjective) / better (adverb)',
      group: 'wordpairs',
      uses: [
        { form: 'meilleur', gloss: 'better, best (adjective)', ex: { fr: 'Ce livre est meilleur.', en: 'This book is better.' } },
        { form: 'mieux', gloss: 'better, best (adverb)', ex: { fr: 'Il travaille mieux.', en: 'He works better.' } }
      ],
      note: { kind: 'warn', title: 'Adjective vs adverb', text: 'meilleur is the comparative of bon and describes a noun. mieux is the comparative of bien and describes a verb. Il est meilleur (he is better at it); il va mieux (he is feeling better).' },
      related: ['p_bon'],
      drills: [{ fr: 'Elle va ___.', en: 'She is feeling better.', answer: 'mieux', options: ['mieux', 'meilleur', 'bien', 'bon'], explain: 'Feeling better = aller mieux, an adverb.' }]
    },

    p_an: {
      fr: 'an / année',
      pos: 'word pair',
      gloss: 'year (counted unit) / year (duration, experience)',
      group: 'wordpairs',
      uses: [
        { form: 'an', gloss: 'a counted unit of age or time', ex: { fr: 'J’ai vingt ans.', en: 'I am twenty.' } },
        { form: 'année', gloss: 'a year as a period lived through', ex: { fr: 'Bonne année !', en: 'Happy New Year!' } }
      ],
      note: { kind: 'warn', title: 'Counting vs living', text: 'Use an after a number and for age (deux ans, vingt ans). Use année for a year seen as a span with content: une bonne année, l’année dernière, toute l’année.' },
      related: ['p_jour'],
      drills: [{ fr: 'Elle a trente ___.', en: 'She is thirty.', answer: 'ans', options: ['ans', 'années', 'an', 'année'], explain: 'Age is counted with ans.' }]
    },

    p_jour: {
      fr: 'jour / journée',
      pos: 'word pair',
      gloss: 'day (counted unit) / day (duration, experience)',
      group: 'wordpairs',
      uses: [
        { form: 'jour', gloss: 'a counted day', ex: { fr: 'Trois jours de vacances.', en: 'Three days of holiday.' } },
        { form: 'journée', gloss: 'a day as a span lived through', ex: { fr: 'Bonne journée !', en: 'Have a good day!' } }
      ],
      note: { kind: 'warn', title: 'Counting vs living', text: 'Numbers take jour (deux jours). journée emphasises the whole day’s experience: toute la journée, une journée difficile. The same split applies to soir/soirée, matin/matinée.' },
      related: ['p_an', 'p_soir'],
      drills: [{ fr: 'J’ai travaillé toute la ___.', en: 'I worked all day.', answer: 'journée', options: ['journée', 'jour', 'jours', 'année'], explain: 'The whole day as an experience takes journée.' }]
    },

    p_soir: {
      fr: 'soir / soirée',
      pos: 'word pair',
      gloss: 'evening (point in time) / evening (event, duration)',
      group: 'wordpairs',
      uses: [
        { form: 'soir', gloss: 'this evening, a point in the day', ex: { fr: 'Ce soir, je sors.', en: 'This evening I am going out.' } },
        { form: 'soirée', gloss: 'an evening as an event', ex: { fr: 'Une soirée entre amis.', en: 'An evening with friends.' } }
      ],
      note: { kind: 'tip', title: 'Event or clock', text: 'soir names the time of day (ce soir, hier soir). soirée names the event or its length (passer la soirée, une belle soirée).' },
      related: ['p_jour'],
      drills: [{ fr: 'Nous passons la ___ ensemble.', en: 'We are spending the evening together.', answer: 'soirée', options: ['soirée', 'soir', 'journée', 'nuit'], explain: 'Spending the evening as an event takes soirée.' }]
    },

    p_peu: {
      fr: 'peu / un peu',
      pos: 'word pair',
      gloss: 'little, few / a little',
      group: 'wordpairs',
      uses: [
        { form: 'peu', gloss: 'little, not much (negative tone)', ex: { fr: 'Il mange peu.', en: 'He eats little.' } },
        { form: 'un peu', gloss: 'a little, a bit (positive)', ex: { fr: 'Il mange un peu.', en: 'He eats a little.' } }
      ],
      note: { kind: 'warn', title: 'The article flips the meaning', text: 'peu = little, not much. un peu = a little, some. un peu de + noun: un peu de sucre.' },
      related: ['p_tres'],
      drills: [{ fr: 'Je parle ___ français.', en: 'I speak a little French.', answer: 'un peu', options: ['un peu', 'peu', 'trop', 'assez'], explain: 'A little = un peu.' }]
    },

    p_tres: {
      fr: 'très / trop',
      pos: 'word pair',
      gloss: 'very / too',
      group: 'wordpairs',
      uses: [
        { form: 'très', gloss: 'very, neutral degree', ex: { fr: 'Il est très grand.', en: 'He is very tall.' } },
        { form: 'trop', gloss: 'too, excessive', ex: { fr: 'Il est trop grand.', en: 'He is too tall.' } }
      ],
      note: { kind: 'warn', title: 'Neutral vs excessive', text: 'très = very. trop = too much, beyond a limit. trop de + noun: trop de bruit.' },
      related: ['p_peu'],
      drills: [{ fr: 'Ce sac est ___ lourd pour moi.', en: 'This bag is too heavy for me.', answer: 'trop', options: ['trop', 'très', 'assez', 'plus'], explain: 'Beyond a limit = trop.' }]
    },

    p_aussi: {
      fr: 'aussi / non plus',
      pos: 'word pair',
      gloss: 'also / neither, not either',
      group: 'wordpairs',
      uses: [
        { form: 'aussi', gloss: 'also, too (positive)', ex: { fr: 'J’aime le thé aussi.', en: 'I like tea too.' } },
        { form: 'non plus', gloss: 'neither, not either (negative)', ex: { fr: 'Je n’aime pas le café non plus.', en: 'I do not like coffee either.' } }
      ],
      note: { kind: 'warn', title: 'Positive vs negative', text: 'Use aussi in a positive sentence, non plus in a negative one. Do not say je n’aime pas le café aussi.' },
      related: ['p_tres'],
      drills: [{ fr: 'Je n’aime pas le café ___.', en: 'I do not like coffee either.', answer: 'non plus', options: ['non plus', 'aussi', 'encore', 'trop'], explain: 'Negative “either” = non plus.' }]
    },

    p_cest: {
      fr: 'c’est / il est',
      pos: 'sentence pair',
      gloss: 'it is, that is / he is, it is',
      group: 'wordpairs',
      uses: [
        { form: 'c’est + noun / adjective', gloss: 'that is, it is (pointing)', ex: { fr: 'C’est un médecin.', en: 'He is a doctor.' } },
        { form: 'il est + adjective / profession', gloss: 'he is, it is (general)', ex: { fr: 'Il est médecin.', en: 'He is a doctor.' } }
      ],
      note: { kind: 'warn', title: 'Article decides', text: 'c’est + article + noun (c’est un ami). il est + profession without an article (il est médecin). With an adjective, c’est is more general and il est refers back to a specific person.' },
      related: ['p_bon'],
      drills: [{ fr: '___ une erreur.', en: 'It is a mistake.', answer: 'C’est', options: ['C’est', 'Il est', 'Il a', 'Ce sont'], explain: 'c’est + article + noun. Il est une erreur is not French.' }]
    },

    p_tout: {
      fr: 'tout / tous / toutes',
      pos: 'word pair',
      gloss: 'all, every / all (masc. pl.) / all (fem. pl.)',
      group: 'wordpairs',
      uses: [
        { form: 'tout', gloss: 'all, the whole (masc. sg.)', ex: { fr: 'Tout le monde.', en: 'Everybody.' } },
        { form: 'tous', gloss: 'all (masc. pl.)', ex: { fr: 'Tous les jours.', en: 'Every day.' } },
        { form: 'toutes', gloss: 'all (fem. pl.)', ex: { fr: 'Toutes les filles.', en: 'All the girls.' } }
      ],
      note: { kind: 'warn', title: 'Four forms, two sounds', text: 'tout / toute / tous / toutes. The s of tous is silent when it is a determiner [tu] and pronounced [tus] when it is a pronoun: tous sont venus.' },
      related: ['p_peu'],
      drills: [{ fr: '___ les étudiants sont là.', en: 'All the students are here.', answer: 'Tous', options: ['Tous', 'Tout', 'Toutes', 'Toute'], explain: 'étudiants is masculine plural: tous.' }]
    },

    /* ------------------------------------- time, place & function words */

    p_depuis: {
      fr: 'depuis / pendant / pour / il y a',
      pos: 'time markers',
      gloss: 'since, for (ongoing) / during, for (finished) / for (planned) / ago',
      group: 'timeplace',
      uses: [
        { form: 'depuis', gloss: 'since / for, still true', ex: { fr: 'Je travaille ici depuis un an.', en: 'I have worked here for a year.' } },
        { form: 'pendant', gloss: 'during / for, finished', ex: { fr: 'J’ai travaillé pendant un an.', en: 'I worked for a year.' } },
        { form: 'pour', gloss: 'for, planned', ex: { fr: 'Je pars pour un an.', en: 'I am leaving for a year.' } },
        { form: 'il y a', gloss: 'ago', ex: { fr: 'Il est parti il y a un an.', en: 'He left a year ago.' } }
      ],
      note: { kind: 'warn', title: 'Still true vs over', text: 'depuis + present = still going on. pendant + past = finished period. pour = intended duration. il y a = a point in the past, counted backwards.' },
      related: ['p_en_a_dans'],
      drills: [
        { fr: 'J’habite ici ___ deux ans.', en: 'I have lived here for two years.', answer: 'depuis', options: ['depuis', 'pendant', 'pour', 'il y a'], explain: 'Still true now takes depuis.' },
        { fr: 'Il est arrivé ___ trois jours.', en: 'He arrived three days ago.', answer: 'il y a', options: ['il y a', 'depuis', 'pendant', 'pour'], explain: 'Ago = il y a.' }
      ]
    },

    p_en_a_dans: {
      fr: 'en / à / dans',
      pos: 'place markers',
      gloss: 'in (country, region) / at, in (city) / inside',
      group: 'timeplace',
      uses: [
        { form: 'en', gloss: 'feminine country or region', ex: { fr: 'J’habite en France.', en: 'I live in France.' } },
        { form: 'à', gloss: 'city or point', ex: { fr: 'J’habite à Paris.', en: 'I live in Paris.' } },
        { form: 'dans', gloss: 'inside a space', ex: { fr: 'Dans la boîte.', en: 'Inside the box.' } }
      ],
      note: { kind: 'warn', title: 'Size and gender', text: 'en + feminine country/region, au + masculine country, aux + plural country, à + city, dans + enclosed space. dans also means “in” for a delay: dans deux jours.' },
      related: ['p_depuis'],
      drills: [
        { fr: 'Elle vit ___ Italie.', en: 'She lives in Italy.', answer: 'en', options: ['en', 'à', 'au', 'dans'], explain: 'Feminine country takes en.' },
        { fr: 'Il vit ___ Lyon.', en: 'He lives in Lyon.', answer: 'à', options: ['à', 'en', 'au', 'dans'], explain: 'A city takes à.' }
      ]
    },

    p_a_de: {
      fr: 'à / de',
      pos: 'preposition pair',
      gloss: 'to, at / from, of',
      group: 'timeplace',
      uses: [
        { form: 'à', gloss: 'destination, location, purpose', ex: { fr: 'Je vais à la gare.', en: 'I am going to the station.' } },
        { form: 'de', gloss: 'origin, possession, content', ex: { fr: 'Je viens de la gare.', en: 'I am coming from the station.' } }
      ],
      note: { kind: 'warn', title: 'Direction', text: 'à points toward or locates; de points away or describes. aller à / venir de is the cleanest test.' },
      related: ['p_en_a_dans'],
      drills: [{ fr: 'Je viens ___ la gare.', en: 'I am coming from the station.', answer: 'de', options: ['de', 'à', 'en', 'dans'], explain: 'Origin takes de.' }]
    },

    p_de_du: {
      fr: 'de / du / des',
      pos: 'article pair',
      gloss: 'of / some (masc.) / some (pl.)',
      group: 'timeplace',
      uses: [
        { form: 'de', gloss: 'of, from, or partitive after a negative', ex: { fr: 'Je n’ai pas de pain.', en: 'I have no bread.' } },
        { form: 'du', gloss: 'de + le, or partitive masculine', ex: { fr: 'Je mange du pain.', en: 'I eat bread.' } },
        { form: 'des', gloss: 'de + les, or indefinite plural', ex: { fr: 'Je mange des pommes.', en: 'I eat apples.' } }
      ],
      note: { kind: 'warn', title: 'Contraction and negation', text: 'du and des are contractions of de + le/les. The partitive du/des becomes de after a negative: je ne mange pas de pain.' },
      related: ['p_a_de'],
      drills: [{ fr: 'Je n’ai pas ___ pain.', en: 'I have no bread.', answer: 'de', options: ['de', 'du', 'des', 'le'], explain: 'After pas, the partitive becomes de.' }]
    },

    p_chez: {
      fr: 'chez / à',
      pos: 'preposition pair',
      gloss: 'at someone’s place / at a place',
      group: 'timeplace',
      uses: [
        { form: 'chez', gloss: 'at a person’s home or workplace', ex: { fr: 'Chez le médecin.', en: 'At the doctor’s.' } },
        { form: 'à', gloss: 'at a place or building', ex: { fr: 'À la boulangerie.', en: 'At the bakery.' } }
      ],
      note: { kind: 'warn', title: 'Person or place', text: 'chez + person (chez moi, chez Marie). à + place (à la banque, au marché). chez le boulanger is fine because it means the baker’s shop, a person’s business.' },
      related: ['p_en_a_dans'],
      drills: [{ fr: 'Je vais ___ la pharmacie.', en: 'I am going to the pharmacy.', answer: 'à', options: ['à', 'chez', 'dans', 'en'], explain: 'A shop as a place takes à.' }]
    },

    p_pour_par: {
      fr: 'pour / par',
      pos: 'preposition pair',
      gloss: 'for / by, through',
      group: 'timeplace',
      uses: [
        { form: 'pour', gloss: 'recipient, purpose', ex: { fr: 'Ce cadeau est pour toi.', en: 'This present is for you.' } },
        { form: 'par', gloss: 'agent, route', ex: { fr: 'Écrit par Hugo.', en: 'Written by Hugo.' } }
      ],
      note: { kind: 'warn', title: 'Recipient vs agent', text: 'pour introduces who benefits or the purpose. par introduces who does a passive action or the route taken.' },
      related: ['p_pour_afin'],
      drills: [{ fr: 'Le roman a été écrit ___ Hugo.', en: 'The novel was written by Hugo.', answer: 'par', options: ['par', 'pour', 'de', 'avec'], explain: 'Passive agent takes par.' }]
    },

    p_entre: {
      fr: 'entre / parmi',
      pos: 'preposition pair',
      gloss: 'between two / among many',
      group: 'timeplace',
      uses: [
        { form: 'entre', gloss: 'between two things', ex: { fr: 'Entre la banque et la poste.', en: 'Between the bank and the post office.' } },
        { form: 'parmi', gloss: 'among a group', ex: { fr: 'Parmi mes amis.', en: 'Among my friends.' } }
      ],
      note: { kind: 'warn', title: 'Two or many', text: 'entre = between, usually two. parmi = among a larger group. entre nous = between us.' },
      related: ['p_chez'],
      drills: [{ fr: 'Il est ___ mes amis.', en: 'He is among my friends.', answer: 'parmi', options: ['parmi', 'entre', 'chez', 'dans'], explain: 'Among a group takes parmi.' }]
    },

    p_avant_apres: {
      fr: 'avant / après',
      pos: 'time pair',
      gloss: 'before / after',
      group: 'timeplace',
      uses: [
        { form: 'avant de + infinitive', gloss: 'before doing (same subject)', ex: { fr: 'Avant de partir.', en: 'Before leaving.' } },
        { form: 'après avoir / être + participle', gloss: 'after doing', ex: { fr: 'Après avoir mangé.', en: 'After eating.' } }
      ],
      note: { kind: 'warn', title: 'Different grammar', text: 'avant takes de + infinitive when the subject is the same; avant que + subjunctive for a different subject. après takes avoir/être + past participle, not the infinitive.' },
      related: ['p_depuis'],
      drills: [{ fr: '___ avoir mangé, il est parti.', en: 'After eating, he left.', answer: 'Après', options: ['Après', 'Avant', 'Depuis', 'Pendant'], explain: 'A completed prior action takes après + past participle.' }]
    },

    p_pour_afin: {
      fr: 'pour / afin de',
      pos: 'purpose pair',
      gloss: 'to, in order to / in order to (formal)',
      group: 'timeplace',
      uses: [
        { form: 'pour + infinitive', gloss: 'to, in order to (everyday)', ex: { fr: 'Je viens pour aider.', en: 'I am coming to help.' } },
        { form: 'afin de + infinitive', gloss: 'in order to (formal)', ex: { fr: 'Afin de réussir.', en: 'In order to succeed.' } }
      ],
      note: { kind: 'tip', title: 'Same meaning, different register', text: 'afin de is more formal and common in writing. For a different subject, use afin que / pour que + subjunctive.' },
      related: ['p_pour_par'],
      drills: [{ fr: 'Il travaille ___ réussir.', en: 'He works in order to succeed.', answer: 'pour', options: ['pour', 'par', 'pendant', 'depuis'], explain: 'Everyday purpose takes pour + infinitive.' }]
    },

    p_faire: {
      fr: 'faire / jouer',
      pos: 'verb pair',
      gloss: 'to do, to play (a sport) / to play (a game, instrument)',
      group: 'verbprep',
      uses: [
        { form: 'faire de', gloss: 'to do a sport or activity', ex: { fr: 'Je fais du sport.', en: 'I do sport.' } },
        { form: 'jouer à', gloss: 'to play a game or sport', ex: { fr: 'Je joue au tennis.', en: 'I play tennis.' } }
      ],
      note: { kind: 'tip', title: 'Both exist for sport', text: 'faire de + sport (faire du vélo, faire du sport) and jouer à + game (jouer au tennis) are both correct. Instruments only take jouer de.' },
      related: ['p_jouer'],
      drills: [{ fr: 'Elle fait ___ vélo.', en: 'She cycles.', answer: 'du', options: ['du', 'au', 'le', 'de'], explain: 'faire de + le → du vélo.' }]
    }
  };
})();
