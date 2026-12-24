// Heuristic surname-origin classifier (suffix rules + common-name lists).
// Approximate by design: SCB data contains no origin information.
(function (root) {
  const CATS = [
    { id: 'sv', label: 'Swedish', color: '#8ec5ea' },
    { id: 'nordic', label: 'Finnish/other Nordic', color: '#f5c400' },
    { id: 'west', label: 'Western/Southern European', color: '#2ca02c' },
    { id: 'east', label: 'Eastern European/Balkan', color: '#0e7c66' },
    { id: 'mena', label: 'Middle East/North Africa', color: '#d62728' },
    { id: 'asia', label: 'Asia/other', color: '#f4a6c0' },
    { id: 'africa', label: 'Africa (sub-Saharan)', color: '#8c564b' },
    { id: 'unc', label: 'Unclassified', color: '#ffffff' },
  ];

  const set = (s) => new Set(s.split(/\s+/).filter(Boolean));

  const AFRICA_EXACT = set(`abdi abdullahi warsame farah jama adan aden nur dahir guled hirsi hersi jimale
    okafor mensah owusu osei boateng amoah adeyemi okonkwo mwangi kamau diallo traore traoré ndiaye camara
    jallow jatta ceesay njie sanneh kanteh touray conteh kamara bah sow ba barry sesay koroma
    tesfay tesfaye tadesse bekele negash mulugeta kebede alemu abebe girma tekle`);
  const AFRICA_PREFIX = /^(gebre|gebr|ghebre|tesfa|haile|habte|berhane|mehari|kidane|weldu|woldu|welde|mekonnen|teklu|zerai|asmerom|ghirmay|yemane|kahsay)/;

  const ASIA_EXACT = set(`nguyen tran pham hoang huynh phan vo dang bui le wang li zhang liu chen yang huang zhao wu zhou xu
    zhu hu guo lin gao luo zheng kim park lee choi jung kang cho yoon tanaka suzuki sato takahashi watanabe ito
    yamamoto nakamura kobayashi singh kaur kumar sharma patel gupta shah das reddy rao nair iyer khan rahman
    hossain islam begum akter malik chowdhury siddique ansari sheikh gurung thapa rai tamang shrestha sherpa
    perera fernando wijesinghe jayasinghe silva santos reyes cruz tan lim lau wong chan ng ho cheung lam chow
    ahmadzai noori rezai`);
  const ASIA_SUFFIX = /(kumar|kumaran|raj|krishnan|nathan|pillai|chandra|uddin|ullah|nguyen)$/;

  const MENA_EXACT = set(`haddad khoury nasser hamad hamed hammoud yilmaz kaya demir celik çelik sahin şahin yildiz yıldız
    ozturk öztürk aydin aydın arslan dogan doğan kilic kılıç aslan kurt ozdemir özdemir polat korkmaz simsek şimşek
    karaca hosseini ahmadi rezaei mohammadi karimi jafari rahimi hashemi mousavi sadeghi azizi hassan hussein
    hussain ibrahim ahmed ahmad mohamed mohammed mohammad mahmoud mustafa khalil ali omar osman youssef yousef
    yusuf said saeed salem saleh suleiman sulaiman ismail abdallah abdulla abbas najjar mansour mansoor shamoun
    barzani hamid kareem karim rashid jabbar hakim aziz nasr farhan jaber salman kadir qasim kassem kasem khalid
    tahir tariq issa isa mohamud abbasi alkhafaji sabbagh kurdi amin sultan hamza yasin yassin ayoub`);
  const MENA_PREFIX = /^(abdul|abdel|abdal|abu|ibn|mohamm|muham|mahmo)/;
  const MENA_TOKEN = set('al el abu bin ibn abd abdul abdel');
  const MENA_SUFFIX = /(oglu|oğlu|zadeh|zade|nejad|nezhad|pour|poor)$/;

  const NORDIC_SUFFIX = /(nen|lainen|läinen|mäki|niemi|kangas|salo|ranta|vaara|vuori|lahti|järvi|aho|oja|joki|lä|[^s]sen|haug|rud|gaard|aas)$/;
  const NORDIC_CHARS = /[øæ]/;

  const EAST_SUFFIX = /(ić|ic|ović|ovic|ević|evic|ovich|ski|sky|ska|cki|dzki|wicz|owicz|czyk|czak|ak|ov|ova|ev|eva|enko|escu|eanu|ianu|aitis|ienė|ūnas|ová|ský|ý|ek)$/;
  const EAST_EXACT = set(`nagy kovacs kovács szabo szabó toth tóth horvath horváth varga kiss molnar molnár nemeth németh farkas
    balogh papp takacs takács novak kowalski nowak wisniewski wiśniewski kaminski lewandowski zielinski
    popescu ionescu popa dumitru stan ivanov petrov georgiev dimitrov kuznetsov smirnov popov sokolov
    bondarenko kovalenko shevchenko melnyk kravchenko tkachenko bakker`);
  const EAST_ENDS_OK = (n, suf) => n.length > suf.length + 1;

  const WEST_EXACT = set(`smith jones brown williams taylor davis wilson evans roberts walker wright thompson white hughes
    edwards hall wood harris lewis martin clarke clark jackson turner hill scott cooper morris ward moore king
    watson baker harrison morgan young allen mitchell james phillips campbell murphy kelly
    muller müller schmidt schmitt schneider meyer meier mayer fischer weber wagner becker hoffmann schulz koch
    richter klein wolf neumann schwarz zimmermann braun krüger hartmann werner krause lehmann köhler herrmann
    könig huber kaiser fuchs peters scholz möller weiss jung hahn vogel keller günther frank lorenz
    schuster ludwig böhm krämer vogt jäger sommer seidel heinrich brandt haas schreiber graf ziegler
    rossi russo ferrari esposito bianchi romano colombo ricci marino greco bruno gallo conti de
    garcia rodriguez gonzalez fernandez lopez martinez sanchez perez gomez diaz ferreira costa oliveira pereira
    rodrigues almeida carvalho lopes
    dubois durand moreau laurent simon michel lefebvre leroy roux david bertrand morel fournier girard
    bonnet dupont lambert fontaine rousseau vincent muller
    jansen devries de-vries vandenberg vanderberg bakker visser smit meijer degroot bos mulder
    papadopoulos georgiou nikolaou dimitriou`);
  const WEST_SUFFIX = /(mann|meier|meyer|mayer|schmidt|müller|muller|bauer|ini|elli|etti|ello|ino|ucci|acci|ardi|ez|ñez|opoulos|idis|akis|eau|eaux|ière|ault|mans|stra)$/;
  const WEST_TOKEN = set('van de den der la le di da del dos du des della degli');
  const WEST_PREFIX = /^(mc|mac|o')[a-z]/;

  const SV_EXACT = set(`ek berg lind holm dahl dal ahl sten blom wall nord sand ros bäck back löf löv hed hag hall fors
    ström strom lund gren qvist kvist stedt skog sjö ås ö nyberg lindgren
    olsson persson svensson gustafsson pettersson jonsson jansson hansson bengtsson andersson johansson
    karlsson nilsson eriksson larsson olofsson`);
  const SV_SUFFIX = /(son|sson|berg|bergh|borg|ström|strom|lund|lind|gren|grén|qvist|kvist|quist|dahl|dal|stedt|stad|holm|man|ling|ell|én|ander|ius|blad|blom|bom|bäck|back|hed|hag|hall|ek|ås|fors|sten|stam|vik|wall|vall|nér|ner|näs|löf|löv|mark|mo|gård|skog|sjö|vist|tegner|wärd|lid|ros|strand|torp|svärd|swärd|åker|ahl|bo|rot|gård|hammar|hamre|ryd|rydh|sund|vall|ängen|ängs|berger|kvarn|lov|wik|berg|dén|dén|lén|din|din|ton|ing|nes|ö|ä|å|är|ör|ur|tz|th)$/;
  const SV_TOKEN = set('von af');

  function normalize(name) {
    return name.toLowerCase().normalize('NFC').replace(/[’`´]/g, "'").trim();
  }

  function hasSuffix(n, re) {
    const m = n.match(re);
    return !!m && n.length - m[0].length >= 2;
  }

  // Optional dataset lookup (surname -> category id); takes precedence over the heuristics.
  let lookup = null;
  function setLookup(byCat) {
    lookup = new Map();
    for (const [cat, names] of Object.entries(byCat || {})) {
      for (const n of names.split('\n')) if (n) lookup.set(n, cat);
    }
  }

  function classify(rawName) {
    const lower = normalize(rawName);
    if (lookup) {
      const hit = lookup.get(lower) || lookup.get(lower.replace(/[\s-]+/g, ''));
      if (hit) return hit;
    }
    const tokens = lower.split(/[\s-]+/).filter(Boolean);
    if (!tokens.length) return 'unc';
    const compact = tokens.join('');
    const first = tokens[0];
    const last = tokens[tokens.length - 1];
    const keys = [compact, ...tokens];
    const inSet = (s) => keys.some((k) => s.has(k));

    if (MENA_TOKEN.has(first) && tokens.length > 1) return 'mena';
    if (SV_TOKEN.has(first) && tokens.length > 1) return 'sv';
    if (inSet(AFRICA_EXACT) || AFRICA_PREFIX.test(compact)) return 'africa';
    if (inSet(ASIA_EXACT) || ASIA_SUFFIX.test(last)) return 'asia';
    if (inSet(MENA_EXACT) || MENA_PREFIX.test(compact) || MENA_SUFFIX.test(last)) return 'mena';
    if (inSet(EAST_EXACT)) return 'east';
    if (inSet(WEST_EXACT)) return 'west';
    if (inSet(SV_EXACT)) return 'sv';
    if (NORDIC_CHARS.test(compact) || hasSuffix(last, NORDIC_SUFFIX)) return 'nordic';
    if (WEST_TOKEN.has(first) && tokens.length > 1) return 'west';
    if (WEST_PREFIX.test(compact)) return 'west';
    const eastSuffix = last.match(EAST_SUFFIX);
    if (eastSuffix && EAST_ENDS_OK(last, eastSuffix[0])) return 'east';
    if (hasSuffix(last, WEST_SUFFIX)) return 'west';
    if (hasSuffix(last, SV_SUFFIX)) return 'sv';
    return 'unc';
  }

  const api = { CATS, classify, setLookup };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Classify = api;
})(typeof self !== 'undefined' ? self : this);
