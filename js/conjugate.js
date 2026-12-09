/* French conjugation engine.

   Used for verbs that are NOT in the shipped dictionary — i.e. anything the
   learner imports. v1 derived every unknown verb with three naive rules, which
   produced "achete", "connaîts", "vivs" and then graded the learner wrong for
   writing the correct form. This module models the real stem changes and
   carries a table of the common irregulars; anything still derived by rule is
   flagged `generated` so the UI can say the forms were inferred, not verified.

   Output shape matches the dictionary's `conjugation` field exactly:
     { aux, pp, pronominal, tenses: { 5 tenses x 6 persons }, generated, source }
   Forms exclude the subject pronoun and include the reflexive pronoun for
   pronominal verbs. FV.compose() adds the subject with correct elision. */
(function () {
  'use strict';

  var FV = window.FV;

  var PERSONS = FV.PERSONS;
  /* The six tenses the data stores; passé composé is built from aux + pp. */
  var STORED = ['présent', 'imparfait', 'futur simple', 'conditionnel présent', 'subjonctif présent', 'passé simple'];

  var AVOIR = ['ai', 'as', 'a', 'avons', 'avez', 'ont'];
  var ETRE = ['suis', 'es', 'est', 'sommes', 'êtes', 'sont'];
  var REFL = ['me', 'te', 'se', 'nous', 'vous', 'se'];

  var IMPF = ['ais', 'ais', 'ait', 'ions', 'iez', 'aient'];
  var FUT = ['ai', 'as', 'a', 'ons', 'ez', 'ont'];

  /* ---------------------------------------------------------- irregulars

     A model is written with ~ standing for the stem, so a whole family shares
     one entry: 'apprendre' is the 'prendre' model with stem 'ap'. */
  var MODELS = {
    prendre: { pres: ['~prends', '~prends', '~prend', '~prenons', '~prenez', '~prennent'], pp: '~pris', fut: '~prendr', imp: '~pren' },
    mettre: { pres: ['~mets', '~mets', '~met', '~mettons', '~mettez', '~mettent'], pp: '~mis', fut: '~mettr', imp: '~mett' },
    venir: { pres: ['~viens', '~viens', '~vient', '~venons', '~venez', '~viennent'], pp: '~venu', fut: '~viendr', imp: '~ven' },
    tenir: { pres: ['~tiens', '~tiens', '~tient', '~tenons', '~tenez', '~tiennent'], pp: '~tenu', fut: '~tiendr', imp: '~ten' },
    voir: { pres: ['~vois', '~vois', '~voit', '~voyons', '~voyez', '~voient'], pp: '~vu', fut: '~verr', imp: '~voy' },
    faire: { pres: ['~fais', '~fais', '~fait', '~faisons', '~faites', '~font'], pp: '~fait', fut: '~fer', imp: '~fais' },
    dire: { pres: ['~dis', '~dis', '~dit', '~disons', '~dites', '~disent'], pp: '~dit', fut: '~dir', imp: '~dis' },
    duire: { pres: ['~uis', '~uis', '~uit', '~uisons', '~uisez', '~uisent'], pp: '~uit', fut: '~uir', imp: '~uis' },
    frir: { pres: ['~fre', '~fres', '~fre', '~frons', '~frez', '~frent'], pp: '~fert', fut: '~frir', imp: '~fr' },
    sortir: { pres: ['~sors', '~sors', '~sort', '~sortons', '~sortez', '~sortent'], pp: '~sorti', fut: '~sortir', imp: '~sort' },
    indre: { pres: ['~ins', '~ins', '~int', '~ignons', '~ignez', '~ignent'], pp: '~int', fut: '~indr', imp: '~ign' },
    aindre: { pres: ['~ains', '~ains', '~aint', '~aignons', '~aignez', '~aignent'], pp: '~aint', fut: '~aindr', imp: '~aign' },
    aitre: { pres: ['~ais', '~ais', '~aît', '~aissons', '~aissez', '~aissent'], pp: '~u', fut: '~aîtr', imp: '~aiss' },
    paraitre: { pres: ['~parais', '~parais', '~paraît', '~paraissons', '~paraissez', '~paraissent'], pp: '~paru', fut: '~paraîtr', imp: '~paraiss' },
    cevoir: { pres: ['~çois', '~çois', '~çoit', '~cevons', '~cevez', '~çoivent'], pp: '~çu', fut: '~cevr', imp: '~cev' },
    vrir: { pres: ['~vre', '~vres', '~vre', '~vrons', '~vrez', '~vrent'], pp: '~vert', fut: '~vrir', imp: '~vr' },
    partir: { pres: ['~pars', '~pars', '~part', '~partons', '~partez', '~partent'], pp: '~parti', fut: '~partir', imp: '~part' },
    dormir: { pres: ['~dors', '~dors', '~dort', '~dormons', '~dormez', '~dorment'], pp: '~dormi', fut: '~dormir', imp: '~dorm' },
    mentir: { pres: ['~mens', '~mens', '~ment', '~mentons', '~mentez', '~mentent'], pp: '~menti', fut: '~mentir', imp: '~ment' },
    sentir: { pres: ['~sens', '~sens', '~sent', '~sentons', '~sentez', '~sentent'], pp: '~senti', fut: '~sentir', imp: '~sent' },
    servir: { pres: ['~sers', '~sers', '~sert', '~servons', '~servez', '~servent'], pp: '~servi', fut: '~servir', imp: '~serv' },
    battre: { pres: ['~bats', '~bats', '~bat', '~battons', '~battez', '~battent'], pp: '~battu', fut: '~battr', imp: '~batt' },
    suivre: { pres: ['~suis', '~suis', '~suit', '~suivons', '~suivez', '~suivent'], pp: '~suivi', fut: '~suivr', imp: '~suiv' },
    vivre: { pres: ['~vis', '~vis', '~vit', '~vivons', '~vivez', '~vivent'], pp: '~vécu', fut: '~vivr', imp: '~viv' },
    ecrire: { pres: ['~écris', '~écris', '~écrit', '~écrivons', '~écrivez', '~écrivent'], pp: '~écrit', fut: '~écrir', imp: '~écriv' },
    lire: { pres: ['~lis', '~lis', '~lit', '~lisons', '~lisez', '~lisent'], pp: '~lu', fut: '~lir', imp: '~lis' },
    boire: { pres: ['~bois', '~bois', '~boit', '~buvons', '~buvez', '~boivent'], pp: '~bu', fut: '~boir', imp: '~buv' },
    croire: { pres: ['~crois', '~crois', '~croit', '~croyons', '~croyez', '~croient'], pp: '~cru', fut: '~croir', imp: '~croy' },
    rire: { pres: ['~ris', '~ris', '~rit', '~rions', '~riez', '~rient'], pp: '~ri', fut: '~rir', imp: '~ri' },
    courir: { pres: ['~cours', '~cours', '~court', '~courons', '~courez', '~courent'], pp: '~couru', fut: '~courr', imp: '~cour' },
    fuir: { pres: ['~fuis', '~fuis', '~fuit', '~fuyons', '~fuyez', '~fuient'], pp: '~fui', fut: '~fuir', imp: '~fuy' },
    hair: { pres: ['~hais', '~hais', '~hait', '~haïssons', '~haïssez', '~haïssent'], pp: '~haï', fut: '~haïr', imp: '~haïss' },
    croitre: { pres: ['~croîs', '~croîs', '~croît', '~croissons', '~croissez', '~croissent'], pp: '~crû', fut: '~croîtr', imp: '~croiss' },
    clure: { pres: ['~clus', '~clus', '~clut', '~cluons', '~cluez', '~cluent'], pp: '~clu', fut: '~clur', imp: '~clu' },
    cuire: { pres: ['~cuis', '~cuis', '~cuit', '~cuisons', '~cuisez', '~cuisent'], pp: '~cuit', fut: '~cuir', imp: '~cuis' },
    luire: { pres: ['~luis', '~luis', '~luit', '~luisons', '~luisez', '~luisent'], pp: '~lui', fut: '~luir', imp: '~luis' },
    suffire: { pres: ['~suffis', '~suffis', '~suffit', '~suffisons', '~suffisez', '~suffisent'], pp: '~suffi', fut: '~suffir', imp: '~suffis' },
    moudre: { pres: ['~ouds', '~ouds', '~oud', '~oulons', '~oulez', '~oulent'], pp: '~oulu', fut: '~oudr', imp: '~oul' },
    coudre: { pres: ['~ouds', '~ouds', '~oud', '~ousons', '~ousez', '~ousent'], pp: '~ousu', fut: '~oudr', imp: '~ous' },
    soudre: { pres: ['~sous', '~sous', '~sout', '~solvons', '~solvez', '~solvent'], pp: '~solu', fut: '~soudr', imp: '~solv' },
    absoudre: { pres: ['~bsous', '~bsous', '~bsout', '~bsolvons', '~bsolvez', '~bsolvent'], pp: '~bsous', fut: '~bsoudr', imp: '~bsolv' },
    rompre: { pres: ['~romps', '~romps', '~rompt', '~rompons', '~rompez', '~rompent'], pp: '~rompu', fut: '~rompr', imp: '~romp' },
    querir: { pres: ['~quiers', '~quiers', '~quiert', '~quérons', '~quérez', '~quièrent'], pp: '~quis', fut: '~querr', imp: '~quér' },
    seoir: { pres: ['~ssieds', '~ssieds', '~ssied', '~sseyons', '~sseyez', '~sseyent'], pp: '~ssis', fut: '~ssiér', imp: '~ssey' }
  };

  /* verb -> [model, stem] */
  var VERBS = {
    prendre: ['prendre', ''], apprendre: ['prendre', 'ap'], comprendre: ['prendre', 'com'],
    reprendre: ['prendre', 're'], déprendre: ['prendre', 'dé'], surprendre: ['prendre', 'sur'],
    entreprendre: ['prendre', 'entre'],
    mettre: ['mettre', ''], permettre: ['mettre', 'per'], promettre: ['mettre', 'pro'],
    remettre: ['mettre', 're'], admettre: ['mettre', 'ad'], commettre: ['mettre', 'com'],
    transmettre: ['mettre', 'trans'], soumettre: ['mettre', 'sou'], omettre: ['mettre', 'o'],
    venir: ['venir', ''], revenir: ['venir', 're'], devenir: ['venir', 'de'],
    parvenir: ['venir', 'par'], prévenir: ['venir', 'pré'], convenir: ['venir', 'con'],
    intervenir: ['venir', 'inter'], provenir: ['venir', 'pro'],
    tenir: ['tenir', ''], retenir: ['tenir', 're'], maintenir: ['tenir', 'main'],
    obtenir: ['tenir', 'ob'], soutenir: ['tenir', 'sou'], détenir: ['tenir', 'dé'],
    appartenir: ['tenir', 'appar'], contenir: ['tenir', 'con'],
    voir: ['voir', ''], revoir: ['voir', 're'], entrevoir: ['voir', 'entre'],
    faire: ['faire', ''], défaire: ['faire', 'dé'], refaire: ['faire', 're'],
    satisfaire: ['faire', 'sat'], contrefaire: ['faire', 'contre'],
    dire: ['dire', ''], prédire: ['dire', 'pré'], contredire: ['dire', 'contre'],
    interdire: ['dire', 'inter'], médire: ['dire', 'méd'],
    conduire: ['duire', 'cond'], produire: ['duire', 'prod'], traduire: ['duire', 'trad'],
    détruire: ['duire', 'détr'], instruire: ['duire', 'instr'], construire: ['duire', 'constr'],
    reproduire: ['duire', 'reprod'], réduire: ['duire', 'réd'], déduire: ['duire', 'déd'],
    induire: ['duire', 'ind'], introduire: ['duire', 'introd'],
    peindre: ['indre', 'pe'], joindre: ['indre', 'jo'], atteindre: ['indre', 'atte'],
    éteindre: ['indre', 'éte'], feindre: ['indre', 'fe'], plaindre: ['indre', 'pla'],
    contraindre: ['aindre', 'contr'],
    craindre: ['aindre', 'cr'],
    connaître: ['aitre', 'conn'], reconnaître: ['aitre', 'reconn'],
    méconnaître: ['aitre', 'méconn'],
    paraître: ['paraitre', ''], apparaître: ['paraitre', 'ap'],
    disparaître: ['paraitre', 'dis'], comparaître: ['paraitre', 'com'],
    recevoir: ['cevoir', 're'], apercevoir: ['cevoir', 'aper'],
    décevoir: ['cevoir', 'dé'], percevoir: ['cevoir', 'per'], concevoir: ['cevoir', 'con'],
    ouvrir: ['vrir', 'ou'], couvrir: ['vrir', 'cou'], découvrir: ['vrir', 'décou'],
    offrir: ['frir', 'of'], souffrir: ['frir', 'souf'], rouvrir: ['vrir', 'rou'],
    partir: ['partir', ''], repartir: ['partir', 're'], départir: ['partir', 'dé'],
    sortir: ['sortir', ''], ressortir: ['sortir', 'res'],
    dormir: ['dormir', ''], redormir: ['dormir', 're'], endormir: ['dormir', 'en'],
    mentir: ['mentir', ''], démentir: ['mentir', 'dé'],
    sentir: ['sentir', ''], ressentir: ['sentir', 'res'], pressentir: ['sentir', 'pre'],
    servir: ['servir', ''], desservir: ['servir', 'dé'], resservir: ['servir', 'res'],
    battre: ['battre', ''], abattre: ['battre', 'a'], débattre: ['battre', 'dé'],
    combattre: ['battre', 'com'],
    suivre: ['suivre', ''], poursuivre: ['suivre', 'pour'],
    vivre: ['vivre', ''], survivre: ['vivre', 'sur'], revivre: ['vivre', 're'],
    écrire: ['ecrire', ''], décrire: ['ecrire', 'd'], réécrire: ['ecrire', 'ré'],
    transcrire: ['ecrire', 'trans'], inscrire: ['ecrire', 'ins'], prescrire: ['ecrire', 'pres'],
    lire: ['lire', ''], relire: ['lire', 're'], élire: ['lire', 'é'],
    boire: ['boire', ''], reboire: ['boire', 're'],
    croire: ['croire', ''], recroire: ['croire', 're'],
    rire: ['rire', ''], sourire: ['rire', 'sou'],
    courir: ['courir', ''], accourir: ['courir', 'a'], parcourir: ['courir', 'par'],
    recourir: ['courir', 're'],
    fuir: ['fuir', ''], enfuir: ['fuir', 'en'],
    haïr: ['hair', ''],
    croître: ['croitre', ''], décroître: ['croitre', 'dé'],
    conclure: ['clure', 'con'], inclure: ['clure', 'in'], exclure: ['clure', 'ex'],
    cuire: ['cuire', ''], recuire: ['cuire', 're'],
    luire: ['luire', ''], nuire: ['luire', 'n'], reluire: ['luire', 're'],
    suffire: ['suffire', ''],
    moudre: ['moudre', 'm'], coudre: ['coudre', 'c'],
    résoudre: ['soudre', 'ré'], dissoudre: ['soudre', 'dis'], absoudre: ['absoudre', 'a'],
    rompre: ['rompre', ''], corrompre: ['rompre', 'cor'], interrompre: ['rompre', 'inter'],
    acquérir: ['querir', 'ac'], conquérir: ['querir', 'con'], requérir: ['querir', 're'],
    asseoir: ['seoir', 'a']
  };

  /* Fully irregular verbs that do not fit a stem model. */
  var SOLO = {
    être: { pres: ['suis', 'es', 'est', 'sommes', 'êtes', 'sont'], pp: 'été', fut: 'ser', imp: 'ét' },
    avoir: { pres: ['ai', 'as', 'a', 'avons', 'avez', 'ont'], pp: 'eu', fut: 'aur', imp: 'av' },
    aller: { pres: ['vais', 'vas', 'va', 'allons', 'allez', 'vont'], pp: 'allé', fut: 'ir', imp: 'all' },
    pouvoir: { pres: ['peux', 'peux', 'peut', 'pouvons', 'pouvez', 'peuvent'], pp: 'pu', fut: 'pourr', imp: 'pouv' },
    vouloir: { pres: ['veux', 'veux', 'veut', 'voulons', 'voulez', 'veulent'], pp: 'voulu', fut: 'voudr', imp: 'voul' },
    savoir: { pres: ['sais', 'sais', 'sait', 'savons', 'savez', 'savent'], pp: 'su', fut: 'saur', imp: 'sav' },
    devoir: { pres: ['dois', 'dois', 'doit', 'devons', 'devez', 'doivent'], pp: 'dû', fut: 'devr', imp: 'dev' },
    valoir: { pres: ['vaux', 'vaux', 'vaut', 'valons', 'valez', 'valent'], pp: 'valu', fut: 'vaudr', imp: 'val' },
    falloir: { pres: ['faut', 'faut', 'faut', 'faut', 'faut', 'faut'], pp: 'fallu', fut: 'faudr', imp: 'fall' },
    pleuvoir: { pres: ['pleut', 'pleut', 'pleut', 'pleut', 'pleut', 'pleut'], pp: 'plu', fut: 'pleuvr', imp: 'pleuv' },
    mourir: { pres: ['meurs', 'meurs', 'meurt', 'mourons', 'mourez', 'meurent'], pp: 'mort', fut: 'mourr', imp: 'mour' },
    naître: { pres: ['nais', 'nais', 'naît', 'naissons', 'naissez', 'naissent'], pp: 'né', fut: 'naîtr', imp: 'naiss' },
    plaire: { pres: ['plais', 'plais', 'plaît', 'plaisons', 'plaisez', 'plaisent'], pp: 'plu', fut: 'plair', imp: 'plais' },
    déplaire: { pres: ['déplais', 'déplais', 'déplaît', 'déplaisons', 'déplaisez', 'déplaisent'], pp: 'déplu', fut: 'déplair', imp: 'déplais' },
    taire: { pres: ['tais', 'tais', 'tait', 'taisons', 'taisez', 'taisent'], pp: 'tu', fut: 'tair', imp: 'tais' },
    extraire: { pres: ['extrais', 'extrais', 'extrait', 'extrayons', 'extrayez', 'extraient'], pp: 'extrait', fut: 'extrair', imp: 'extray' },
    traire: { pres: ['trais', 'trais', 'trait', 'trayons', 'trayez', 'traient'], pp: 'trait', fut: 'trair', imp: 'tray' },
    braire: { pres: ['brais', 'brais', 'brait', 'brayons', 'brayez', 'braient'], pp: 'brait', fut: 'brair', imp: 'bray' },
    prévoir: { pres: ['prévois', 'prévois', 'prévoit', 'prévoyons', 'prévoyez', 'prévoient'], pp: 'prévu', fut: 'prévoir', imp: 'prévoy' },
    envoyer: { pres: ['envoie', 'envoies', 'envoie', 'envoyons', 'envoyez', 'envoient'], pp: 'envoyé', fut: 'enverr', imp: 'envoy' },
    renvoyer: { pres: ['renvoie', 'renvoies', 'renvoie', 'renvoyons', 'renvoyez', 'renvoient'], pp: 'renvoyé', fut: 'renverr', imp: 'renvoy' }
  };

  /* être-auxiliary verbs. The "movement / state change" reading is the one a
     learner needs first; several of these also take avoir in other senses. */
  var ETRE_AUX = [
    'aller', 'venir', 'revenir', 'devenir', 'parvenir', 'intervenir', 'provenir',
    'partir', 'repartir', 'sortir', 'ressortir', 'monter', 'descendre', 'rester',
    'tomber', 'naître', 'mourir', 'passer', 'retourner', 'rentrer', 'entrer',
    'arriver', 'décéder', 'succomber'
  ];

  /* -eler / -eter verbs that take è instead of doubling the consonant. */
  var GRAVE = [
    'acheter', 'racheter', 'haleter', 'fureter', 'peler', 'celer', 'geler',
    'dégeler', 'congeler', 'modeler', 'marteler', 'ciseler', 'démanteler',
    'écarteler', 'surgeler'
  ];

  /* -é_er verbs: é -> è before a mute e, but the future keeps é. */
  var E_ACUTE = [
    'répéter', 'préférer', 'espérer', 'protéger', 'exagérer', 'céder', 'précéder',
    'procéder', 'succéder', 'concéder', 'régler', 'régner', 'déléguer', 'léguer',
    'pénétrer', 'intégrer', 'interpréter', 'refléter', 'tempérer', 'célébrer',
    'sécher', 'considérer', 'déclarer', 'démarrer'
  ];

  /* -e_er verbs: e -> è before a mute e, and in the future/conditional. */
  var E_MUET = [
    'mener', 'amener', 'emmener', 'lever', 'élever', 'soulever', 'enlever',
    'peser', 'soupeser', 'semer', 'parsemer', 'raser', 'écraser', 'foncer',
    'percer', 'dépecer'
  ];
  var E_MUET_SUF = /(ener|eser|ever|ecer)$/;

  function isYer(inf) {
    return /yer$/.test(inf) && !/ayer$/.test(inf);
  }

  /* ------------------------------------------------------------ helpers */

  function endsWith(s, suf) {
    return s.slice(-suf.length) === suf;
  }

  /* -ger / -cer keep a soft consonant before a or o. */
  function soften(stem, next) {
    if (/^[aoâô]/.test(next)) {
      if (endsWith(stem, 'g')) return stem + 'e';
      if (endsWith(stem, 'c')) return stem.slice(0, -1) + 'ç';
    }
    return stem;
  }

  /* Stem before a mute e. */
  function stemMute(inf, stem) {
    if (GRAVE.indexOf(inf) >= 0) {
      if (endsWith(inf, 'eler')) return stem.slice(0, -2) + 'èl';
      if (endsWith(inf, 'eter')) return stem.slice(0, -2) + 'èt';
    }
    if (endsWith(inf, 'eler')) return stem + 'l';
    if (endsWith(inf, 'eter')) return stem + 't';
    if (E_ACUTE.indexOf(inf) >= 0 || /é(er|ger|cer)$/.test(inf)) {
      return stem.replace(/é([^é]*)$/, 'è$1');
    }
    if (E_MUET.indexOf(inf) >= 0 || E_MUET_SUF.test(inf)) {
      return stem.replace(/e([^e]*)$/, 'è$1');
    }
    if (isYer(inf)) return stem.slice(0, -1) + 'i';
    return stem;
  }

  function applyModel(model, stem) {
    return {
      pres: model.pres.map(function (f) { return f.replace('~', stem); }),
      pp: model.pp.replace('~', stem),
      fut: model.fut.replace('~', stem),
      imp: model.imp.replace('~', stem)
    };
  }

  /* ------------------------------------------------------------- regular */

  function erVerb(inf) {
    var stem = inf.slice(0, -2);
    var mute = stemMute(inf, stem);
    var pp = stem + 'é';

    /* Future/conditional stem: the infinitive for most -er verbs, but the
       mute-e stem for the -eler/-eter/-e_er families (lèverai, achèterai,
       appellerai) and the y->i stem for -yer verbs. */
    var futStem;
    if (E_ACUTE.indexOf(inf) >= 0 || /é(er|ger|cer)$/.test(inf)) futStem = inf;
    else if (isYer(inf)) futStem = stem.slice(0, -1) + 'ier';
    else futStem = mute + 'er';

    var present = [
      mute + 'e',
      mute + 'es',
      mute + 'e',
      soften(stem, 'ons') + 'ons',
      stem + 'ez',
      soften(mute, 'ent') + 'ent'
    ];
    var impStem = present[3].replace(/ons$/, '');

    return {
      pres: present,
      pp: pp,
      fut: futStem,
      imp: impStem,
      tenses: {
        'présent': present,
        'imparfait': IMPF.map(function (e) { return soften(impStem, e) + e; }),
        'futur simple': FUT.map(function (e) { return futStem + e; }),
        'conditionnel présent': IMPF.map(function (e) { return futStem + e; })
      }
    };
  }

  function irVerb(inf) {
    var stem = inf.slice(0, -2);
    var pp = stem + 'i';
    var present = [stem + 'is', stem + 'is', stem + 'it', stem + 'issons', stem + 'issez', stem + 'issent'];
    var impStem = stem + 'iss';
    return {
      pres: present,
      pp: pp,
      fut: inf,
      imp: impStem,
      tenses: {
        'présent': present,
        'imparfait': IMPF.map(function (e) { return impStem + e; }),
        'futur simple': FUT.map(function (e) { return inf + e; }),
        'conditionnel présent': IMPF.map(function (e) { return inf + e; })
      }
    };
  }

  function reVerb(inf) {
    var stem = inf.slice(0, -2);
    var pp = stem + 'u';
    var present = [stem + 's', stem + 's', stem, stem + 'ons', stem + 'ez', stem + 'ent'];
    var futStem = inf.slice(0, -1);
    return {
      pres: present,
      pp: pp,
      fut: futStem,
      imp: stem,
      tenses: {
        'présent': present,
        'imparfait': IMPF.map(function (e) { return stem + e; }),
        'futur simple': FUT.map(function (e) { return futStem + e; }),
        'conditionnel présent': IMPF.map(function (e) { return futStem + e; })
      }
    };
  }

  /* ---------------------------------------------------- beyond the four

     Lexique carries subjunctive, simple past, imperative and participles, but
     its person/number tagging is noisy there — « être » came out as
     "nous sommes" in the subjunctive and "tu suis" in the imperative. These
     four are generated by rule instead, with a table for the irregulars. */

  var SUBJ_IRREG = {
    'être': ['sois', 'sois', 'soit', 'soyons', 'soyez', 'soient'],
    'avoir': ['aie', 'aies', 'ait', 'ayons', 'ayez', 'aient'],
    'aller': ['aille', 'ailles', 'aille', 'allions', 'alliez', 'aillent'],
    'faire': ['fasse', 'fasses', 'fasse', 'fassions', 'fassiez', 'fassent'],
    'pouvoir': ['puisse', 'puisses', 'puisse', 'puissions', 'puissiez', 'puissent'],
    'savoir': ['sache', 'saches', 'sache', 'sachions', 'sachiez', 'sachent'],
    'vouloir': ['veuille', 'veuilles', 'veuille', 'voulions', 'vouliez', 'veuillent'],
    'valoir': ['vaille', 'vailles', 'vaille', 'valions', 'valiez', 'vaillent'],
    'falloir': ['faille', 'faille', 'faille', 'fallions', 'falliez', 'faillent'],
    'pleuvoir': ['pleuve', 'pleuve', 'pleuve', 'pleuvions', 'pleuviez', 'pleuvent']
  };

  /* [stem, ending class]: 'a' = -er, 'i' = -ir/-re, 'u' = -oir / -u stems */
  var PS_STEM = {
    'être': ['fu', 'u'], 'avoir': ['eu', 'u'], 'faire': ['fi', 'i'], 'aller': ['all', 'a'],
    'venir': ['vin', 'x'], 'revenir': ['revin', 'x'], 'devenir': ['devin', 'x'],
    'parvenir': ['parvin', 'x'], 'prévenir': ['prévin', 'x'], 'convenir': ['convin', 'x'],
    'intervenir': ['intervin', 'x'], 'provenir': ['provin', 'x'],
    'tenir': ['tin', 'x'], 'retenir': ['retin', 'x'], 'maintenir': ['maintin', 'x'],
    'obtenir': ['obtin', 'x'], 'soutenir': ['soutin', 'x'], 'détenir': ['détin', 'x'],
    'appartenir': ['appartin', 'x'], 'contenir': ['contin', 'x'],
    'prendre': ['pri', 'i'], 'apprendre': ['appri', 'i'], 'comprendre': ['compri', 'i'],
    'reprendre': ['repri', 'i'], 'surprendre': ['surpri', 'i'], 'entreprendre': ['entrepri', 'i'],
    'mettre': ['mi', 'i'], 'permettre': ['permi', 'i'], 'promettre': ['promi', 'i'],
    'remettre': ['remi', 'i'], 'admettre': ['admi', 'i'], 'commettre': ['commi', 'i'],
    'transmettre': ['transmi', 'i'], 'soumettre': ['soumi', 'i'],
    'dire': ['di', 'i'], 'prédire': ['prédi', 'i'], 'contredire': ['contredi', 'i'],
    'interdire': ['interdi', 'i'],
    'voir': ['vi', 'i'], 'revoir': ['revi', 'i'], 'prévoir': ['prévi', 'i'],
    'pouvoir': ['pu', 'u'], 'vouloir': ['voulu', 'u'], 'savoir': ['su', 'u'],
    'boire': ['bu', 'u'], 'croire': ['cru', 'u'],
    'vivre': ['vécu', 'u'], 'survivre': ['survécu', 'u'],
    'suivre': ['suivi', 'i'], 'poursuivre': ['poursuivi', 'i'],
    'écrire': ['écrivi', 'i'], 'décrire': ['décrivi', 'i'],
    'lire': ['lu', 'u'], 'élire': ['élu', 'u'],
    'naître': ['naqui', 'i'], 'mourir': ['mouru', 'u'], 'courir': ['couru', 'u'],
    'fuir': ['fui', 'i'], 'rire': ['ri', 'i'], 'sourire': ['souri', 'i'],
    'conduire': ['conduisi', 'i'], 'produire': ['produisi', 'i'], 'traduire': ['traduisi', 'i'],
    'détruire': ['détruisi', 'i'], 'construire': ['construisi', 'i'], 'réduire': ['réduisi', 'i'],
    'peindre': ['peigni', 'i'], 'joindre': ['joigni', 'i'], 'atteindre': ['atteigni', 'i'],
    'éteindre': ['éteigni', 'i'], 'plaindre': ['plaigni', 'i'],
    'craindre': ['craigni', 'i'], 'contraindre': ['contraigni', 'i'],
    'connaître': ['connu', 'u'], 'reconnaître': ['reconnu', 'u'], 'méconnaître': ['méconnu', 'u'],
    'paraître': ['paru', 'u'], 'apparaître': ['apparu', 'u'], 'disparaître': ['disparu', 'u'],
    'recevoir': ['reçu', 'u'], 'apercevoir': ['aperçu', 'u'], 'décevoir': ['déçu', 'u'],
    'percevoir': ['perçu', 'u'],
    'ouvrir': ['ouvri', 'i'], 'couvrir': ['couvri', 'i'], 'découvrir': ['découvri', 'i'],
    'offrir': ['offri', 'i'], 'souffrir': ['souffri', 'i'],
    'dormir': ['dormi', 'i'], 'endormir': ['endormi', 'i'],
    'sentir': ['senti', 'i'], 'ressentir': ['ressenti', 'i'],
    'servir': ['servi', 'i'], 'desservir': ['desservi', 'i'],
    'battre': ['batti', 'i'], 'combattre': ['combatti', 'i'], 'rompre': ['rompi', 'i'],
    'résoudre': ['résolu', 'u'], 'absoudre': ['absolu', 'u'], 'dissoudre': ['dissolu', 'u'],
    'moudre': ['moulu', 'u'], 'coudre': ['cousu', 'u'],
    'conclure': ['conclu', 'u'], 'inclure': ['inclu', 'u'], 'exclure': ['exclu', 'u'],
    'cuire': ['cuisi', 'i'], 'luire': ['luisi', 'i'], 'suffire': ['suffi', 'i'],
    'acquérir': ['acqui', 'i'], 'conquérir': ['conqui', 'i'], 'requérir': ['requi', 'i'],
    'asseoir': ['assi', 'i'],
    'plaire': ['plu', 'u'], 'déplaire': ['déplu', 'u'], 'taire': ['tu', 'u'],
    'croître': ['crû', 'u'], 'haïr': ['haï', 'i'], 'croitre': ['crû', 'u']
  };

  var PS_END = {
    a: ['ai', 'as', 'a', 'âmes', 'âtes', 'èrent'],
    i: ['is', 'is', 'it', 'îmes', 'îtes', 'irent'],
    u: ['us', 'us', 'ut', 'ûmes', 'ûtes', 'urent']
  };

  var IMP_IRREG = {
    'être': { tu: 'sois', nous: 'soyons', vous: 'soyez' },
    'avoir': { tu: 'aie', nous: 'ayons', vous: 'ayez' },
    'savoir': { tu: 'sache', nous: 'sachons', vous: 'sachez' },
    'vouloir': { tu: 'veuille', nous: 'voulons', vous: 'veuillez' }
  };
  var NO_IMPERATIVE = { pouvoir: 1, devoir: 1, falloir: 1, pleuvoir: 1 };
  /* -er verbs drop the -s in the tu imperative; so do the -ir verbs that
     behave like -er ones (ouvrir, offrir, souffrir...). */
  var ER_LIKE = {
    ouvrir: 1, couvrir: 1, découvrir: 1, offrir: 1, souffrir: 1, rouvrir: 1,
    aller: 1, cueillir: 1, assaillir: 1, tressaillir: 1
  };

  var PP_IRREG = { 'être': 'étant', 'avoir': 'ayant', 'savoir': 'sachant' };

  function subjRow(base, present, impStem) {
    if (SUBJ_IRREG[base]) return SUBJ_IRREG[base].slice();
    var b = String(present[5] || '').replace(/ent$/, '');
    return [b + 'e', b + 'es', b + 'e', impStem + 'ions', impStem + 'iez', b + 'ent'];
  }

  /* A stem that already ends in i or u takes the short endings, with the
     circumflex moved onto that vowel: eu -> eus, eut, eûmes; pri -> pris,
     prit, prîmes. Appending the long endings again gave "euus". */
  var CIRC = { i: 'î', u: 'û', 'î': 'î', 'û': 'û', 'ï': 'ï', 'ü': 'ü' };

  var VOWEL = 'aeiouyàâäéèêëîïôöùûüœæ';

  function shortPS(stem) {
    /* The circumflex lands on the stem's last vowel, which is not always its
       last letter: vin -> vînmes, revin -> revînmes. */
    var m = new RegExp('([' + VOWEL + '])([^' + VOWEL + ']*)$', 'i').exec(stem);
    var vowel = m ? m[1] : stem.slice(-1);
    var circ = CIRC[vowel.toLowerCase()] || vowel;
    var base = m ? stem.slice(0, m.index) + circ + m[2] : stem.slice(0, -1) + circ;
    return [
      stem + 's', stem + 's', stem + 't',
      base + 'mes',
      base + 'tes',
      stem + 'rent'
    ];
  }

  function psFrom(stem, kind) {
    /* Stems ending in a vowel, and the venir/tenir family, take the short
       endings with the circumflex on the stem vowel: vins / vînmes. */
    if (kind === 'x' || /[iîïuûü]$/.test(stem)) return shortPS(stem);
    return PS_END[kind].map(function (x) { return stem + x; });
  }

  function psRow(base, inf) {
    var spec = PS_STEM[base];
    if (spec) return psFrom(spec[0], spec[1]);
    if (endsWith(inf, 'er')) return psFrom(inf.slice(0, -2), 'a');
    var st = /ir$/.test(inf) ? inf.slice(0, -2) : inf.replace(/re$/, '');
    return psFrom(st, 'i');
  }

  function impRow(base, present, inf) {
    if (NO_IMPERATIVE[base]) return { tu: '', nous: '', vous: '' };
    if (IMP_IRREG[base]) return { tu: IMP_IRREG[base].tu, nous: IMP_IRREG[base].nous, vous: IMP_IRREG[base].vous };
    var tu = present[1] || '';
    if (/er$/.test(inf) || ER_LIKE[base]) tu = tu.replace(/s$/, '');
    return { tu: tu, nous: present[3] || '', vous: present[4] || '' };
  }

  /* Add the four extra rows to a 4-tense table. */
  function enrich(out, base) {
    var present = out.tenses['présent'];
    out.tenses['subjonctif présent'] = subjRow(base, present, out.imp);
    out.tenses['passé simple'] = psRow(base, base);
    out.imperative = impRow(base, present, base);
    out.ppresent = PP_IRREG[base] || (out.imp + 'ant');
    return out;
  }

  function fromTable(m, base) {
    return enrich({
      pres: m.pres,
      pp: m.pp,
      fut: m.fut,
      imp: m.imp,
      tenses: {
        'présent': m.pres,
        'imparfait': IMPF.map(function (e) { return soften(m.imp, e) + e; }),
        'futur simple': FUT.map(function (e) { return m.fut + e; }),
        'conditionnel présent': IMPF.map(function (e) { return m.fut + e; })
      }
    }, base);
  }

  /* ------------------------------------------------------- composition */

  /* Join a reflexive pronoun to what follows, eliding when needed. */
  function joinRefl(refl, next) {
    return FV.joinRefl(refl, next);
  }

  function compound(aux, pp, personIdx, pronominal) {
    var a = aux === 'être' ? ETRE[personIdx] : AVOIR[personIdx];
    if (pronominal) a = joinRefl(REFL[personIdx], a);
    if (aux === 'être') {
      var agree = ['', '', '(e)', '', '(e)(s)', '(e)s'][personIdx];
      return a + ' ' + pp + agree;
    }
    return a + ' ' + pp;
  }

  function build(infinitive) {
    var inf = String(infinitive || '').trim().toLowerCase();
    if (!inf) return null;

    var pronominal = false;
    var base = inf;
    /* Only a real reflexive prefix counts. "sentir" must not be read as
       "se" + "ntir", so "se" has to be followed by a space. */
    var m = /^(se\s+|s['’])(.+)$/.exec(inf);
    if (m) {
      pronominal = true;
      base = m[2];
    }

    var out = null;
    var source = 'rules';
    if (SOLO[base]) {
      out = fromTable(SOLO[base], base);
      source = 'table';
    } else if (VERBS[base]) {
      out = fromTable(applyModel(MODELS[VERBS[base][0]], VERBS[base][1]), base);
      source = 'table';
    } else if (endsWith(base, 'er')) {
      out = enrich(erVerb(base), base);
    } else if (endsWith(base, 'ir')) {
      out = enrich(irVerb(base), base);
    } else if (endsWith(base, 're')) {
      out = enrich(reVerb(base), base);
    } else {
      return null;
    }

    var aux = pronominal || ETRE_AUX.indexOf(base) >= 0 ? 'être' : 'avoir';

    function wrap(list) {
      return list.map(function (f, i) {
        return pronominal ? joinRefl(REFL[i], f) : f;
      });
    }

    var tenses = {};
    STORED.forEach(function (t) {
      tenses[t] = wrap(out.tenses[t]);
    });
    tenses['passé composé'] = [0, 1, 2, 3, 4, 5].map(function (i) {
      return compound(aux, out.pp, i, pronominal);
    });

    var imperative = out.imperative || { tu: '', nous: '', vous: '' };
    if (pronominal) {
      /* The reflexive goes after the verb, with a hyphen: lève-toi. */
      imperative = {
        tu: imperative.tu ? imperative.tu + '-toi' : '',
        nous: imperative.nous ? imperative.nous + '-nous' : '',
        vous: imperative.vous ? imperative.vous + '-vous' : ''
      };
    }

    return {
      aux: aux,
      pp: out.pp,
      pronominal: pronominal,
      tenses: tenses,
      imperative: imperative,
      ppresent: out.ppresent || '',
      generated: source === 'rules',
      source: source
    };
  }

  /* Dictionary lookup, so shipped verbs keep their verified tables. */
  var dictCache = null;
  function fromDictionary(inf) {
    if (dictCache === null) {
      dictCache = {};
      (window.FV_WORDS || []).forEach(function (w) {
        if (w && w.conjugation && w.fr) {
          var key = w.fr.toLowerCase();
          if (!dictCache[key]) dictCache[key] = w.conjugation;
        }
      });
    }
    var c = dictCache[inf];
    if (!c || !c.tenses) return null;
    /* The present row is the anchor: a table without it is not usable. */
    var pres = c.tenses['présent'];
    if (!Array.isArray(pres) || pres.length !== 6 || !pres.every(Boolean)) return null;
    return c;
  }

  function conjugate(infinitive) {
    var inf = String(infinitive || '').trim().toLowerCase();
    if (!inf) return null;
    var known = fromDictionary(inf);
    if (known) {
      /* Dictionary first, rules to fill any tense Lexique left short. */
      var rule = build(inf);
      var tenses = {};
      STORED.forEach(function (t) {
        var ok = Array.isArray(known.tenses[t]) && known.tenses[t].length === 6 && known.tenses[t].every(Boolean);
        tenses[t] = ok ? known.tenses[t] : (rule && rule.tenses[t]) || [];
      });
      var aux = known.aux || 'avoir';
      tenses['passé composé'] = [0, 1, 2, 3, 4, 5].map(function (i) {
        return compound(aux, known.pp || '', i, !!known.pronominal);
      });
      return {
        aux: aux,
        pp: known.pp || '',
        pronominal: !!known.pronominal,
        tenses: tenses,
        imperative: known.imperative || { tu: '', nous: '', vous: '' },
        ppresent: known.ppresent || '',
        generated: false,
        source: 'dictionary'
      };
    }
    return build(inf);
  }

  /* ------------------------------------------------------------- plural */

  var AIL_AUX = [
    'travail', 'vitrail', 'corail', 'bail', 'soupirail', 'ventail', 'émail',
    'cérémonial', 'récital', 'fanal', 'chacal', 'caporal', 'jovial', 'nival',
    'glacial', 'estival', 'automnal', 'matinal'
  ];
  var OU_X = ['bijou', 'caillou', 'chou', 'genou', 'hibou', 'joujou', 'pou', 'sou'];
  var IRREGULAR_PLURAL = {
    oeil: 'yeux', œil: 'yeux', ciel: 'cieux', aïeul: 'aïeux',
    monsieur: 'messieurs', madame: 'mesdames', mademoiselle: 'mesdemoiselles',
    bonhomme: 'bonshommes', gentilhomme: 'gentilshommes',
    cheval: 'chevaux', travail: 'travaux', vitrail: 'vitraux',
    corail: 'coraux', bail: 'baux', soupirail: 'soupiraux'
  };

  function plural(noun) {
    var w = String(noun || '').trim();
    if (!w) return '';
    var low = w.toLowerCase();
    if (IRREGULAR_PLURAL[low]) return IRREGULAR_PLURAL[low];
    if (/[sxz]$/.test(low)) return w;
    if (endsWith(low, 'eau')) return w + 'x';
    if (endsWith(low, 'eu')) {
      if (low === 'pneu' || low === 'bleu' || low === 'émeu') return w + 's';
      return w + 'x';
    }
    if (endsWith(low, 'al')) return w.slice(0, -2) + 'aux';
    if (endsWith(low, 'ail') && AIL_AUX.indexOf(low) >= 0) return w.slice(0, -3) + 'aux';
    if (endsWith(low, 'ou') && OU_X.indexOf(low) >= 0) return w + 'x';
    return w + 's';
  }

  /* ---------------------------------------------------------- adjective

     Four-form derivation for the "adjective four forms" question type.
     Returns { ms, fs, mp, fp } or null when the word is not an adjective we
     can derive safely (invariable forms return ms === fs === mp === fp). */
  var ADJ_IRREGULAR = {
    beau: ['beau', 'belle', 'beaux', 'belles'],
    bel: ['bel', 'belle', 'beaux', 'belles'],
    nouveau: ['nouveau', 'nouvelle', 'nouveaux', 'nouvelles'],
    vieux: ['vieux', 'vieille', 'vieux', 'vieilles'],
    vieil: ['vieil', 'vieille', 'vieux', 'vieilles'],
    fou: ['fou', 'folle', 'fous', 'folles'],
    fol: ['fol', 'folle', 'fous', 'folles'],
    mou: ['mou', 'molle', 'mous', 'molles'],
    mol: ['mol', 'molle', 'mous', 'molles'],
    tout: ['tout', 'toute', 'tous', 'toutes'],
    bon: ['bon', 'bonne', 'bons', 'bonnes'],
    malin: ['malin', 'maligne', 'malins', 'malignes'],
    paysan: ['paysan', 'paysanne', 'paysans', 'paysannes'],
    blanc: ['blanc', 'blanche', 'blancs', 'blanches'],
    doux: ['doux', 'douce', 'doux', 'douces'],
    faux: ['faux', 'fausse', 'faux', 'fausses'],
    roux: ['roux', 'rousse', 'roux', 'rousses'],
    sec: ['sec', 'sèche', 'secs', 'sèches'],
    frais: ['frais', 'fraîche', 'frais', 'fraîches'],
    long: ['long', 'longue', 'longs', 'longues'],
    public: ['public', 'publique', 'publics', 'publiques'],
    turc: ['turc', 'turque', 'turcs', 'turques'],
    grec: ['grec', 'grecque', 'grecs', 'grecques'],
    gentil: ['gentil', 'gentille', 'gentils', 'gentilles'],
    nul: ['nul', 'nulle', 'nuls', 'nulles'],
    sot: ['sot', 'sotte', 'sots', 'sottes'],
    net: ['net', 'nette', 'nets', 'nettes'],
    muet: ['muet', 'muette', 'muets', 'muettes'],
    complet: ['complet', 'complète', 'complets', 'complètes'],
    inquiet: ['inquiet', 'inquiète', 'inquets', 'inquiètes'],
    secret: ['secret', 'secrète', 'secrets', 'secrètes'],
    discret: ['discret', 'discrète', 'discrets', 'discrètes'],
    concret: ['concret', 'concrète', 'concrets', 'concrètes'],
    prêt: ['prêt', 'prête', 'prêts', 'prêtes'],
    coquet: ['coquet', 'coquette', 'coquets', 'coquettes'],
    bas: ['bas', 'basse', 'bas', 'basses'],
    gras: ['gras', 'grasse', 'gras', 'grasses'],
    las: ['las', 'lasse', 'las', 'lasses'],
    épais: ['épais', 'épaisse', 'épais', 'épaisses'],
    gros: ['gros', 'grosse', 'gros', 'grosses'],
    exprès: ['exprès', 'expresse', 'exprès', 'expresses'],
    tiers: ['tiers', 'tierce', 'tiers', 'tierces'],
    favori: ['favori', 'favorite', 'favoris', 'favorites'],
    rigolo: ['rigolo', 'rigolote', 'rigolos', 'rigolotes'],
    sale: ['sale', 'sale', 'sales', 'sales']
  };

  function adjFeminine(ms) {
    var low = ms.toLowerCase();
    if (ADJ_IRREGULAR[low]) return ADJ_IRREGULAR[low][1];
    if (/(eux|euse)$/.test(low)) return low.replace(/eux$/, 'euse');
    if (/if$/.test(low)) return low.replace(/if$/, 'ive');
    if (/er$/.test(low)) return low.replace(/er$/, 'ère');
    if (/en$/.test(low)) return low.replace(/en$/, 'enne');
    if (/el$/.test(low)) return low.replace(/el$/, 'elle');
    if (/eil$/.test(low)) return low.replace(/eil$/, 'eille');
    if (/et$/.test(low)) return low.replace(/et$/, 'ète');
    if (/ot$/.test(low)) return low.replace(/ot$/, 'otte');
    if (/c$/.test(low)) return low.replace(/c$/, 'che');
    if (/teur$/.test(low)) return low.replace(/teur$/, 'trice');
    if (/eur$/.test(low)) return low.replace(/eur$/, 'euse');
    if (/eau$/.test(low)) return low.replace(/eau$/, 'elle');
    if (/ou$/.test(low)) return low.replace(/ou$/, 'olle');
    if (/f$/.test(low)) return low.replace(/f$/, 've');
    if (/s$/.test(low)) return low.replace(/s$/, 'se');
    if (/x$/.test(low)) return low.replace(/x$/, 'se');
    if (/e$/.test(low)) return low;
    return low + 'e';
  }

  function adjPlural(form) {
    var low = form.toLowerCase();
    if (/[sxz]$/.test(low)) return low;
    if (/eau$/.test(low)) return low + 'x';
    if (/eu$/.test(low)) return low === 'bleu' || low === 'pneu' ? low + 's' : low + 'x';
    if (/al$/.test(low)) {
      var keep = ['banal', 'fatal', 'final', 'naval', 'natal', 'austral', 'boréal', 'cérémonial'];
      return keep.indexOf(low) >= 0 ? low + 's' : low.slice(0, -2) + 'aux';
    }
    if (/ou$/.test(low)) {
      var ouX = ['bijou', 'caillou', 'chou', 'genou', 'hibou', 'joujou', 'pou', 'sou'];
      return ouX.indexOf(low) >= 0 ? low + 'x' : low + 's';
    }
    return low + 's';
  }

  function adjectiveForms(adj) {
    var ms = String(adj || '').trim().toLowerCase();
    if (!ms) return null;
    if (ADJ_IRREGULAR[ms]) {
      var r = ADJ_IRREGULAR[ms];
      return { ms: r[0], fs: r[1], mp: r[2], fp: r[3] };
    }
    var fs = adjFeminine(ms);
    return { ms: ms, fs: fs, mp: adjPlural(ms), fp: adjPlural(fs) };
  }

  /* Normalised tenses for display: the stored six plus passé composé, which
     is assembled from aux + pp. */
  function tensesOf(w) {
    if (!w || !w.conjugation || !w.conjugation.tenses) return null;
    var c = w.conjugation;
    var out = {};
    Object.keys(c.tenses).forEach(function (t) {
      if (Array.isArray(c.tenses[t]) && c.tenses[t].length === 6) out[t] = c.tenses[t];
    });
    if (!out['passé composé'] && c.pp) {
      var aux = c.aux || 'avoir';
      out['passé composé'] = [0, 1, 2, 3, 4, 5].map(function (i) {
        return compound(aux, c.pp, i, !!c.pronominal);
      });
    }
    return out;
  }

  FV.conjugate = {
    PERSONS: PERSONS,
    TENSES: FV.TENSES,
    conjugate: conjugate,
    plural: plural,
    tensesOf: tensesOf,
    adjectiveForms: adjectiveForms,
    MODELS: MODELS,
    VERBS: VERBS,
    SOLO: SOLO,
    ETRE_AUX: ETRE_AUX
  };
})();
