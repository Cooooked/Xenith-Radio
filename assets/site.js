'use strict';
// Index hero look, guarded so this shared script is safe on every page.
if(typeof look!=='undefined'){
  const heroEl=document.getElementById('hero'),jamesEl=document.getElementById('james');
  if(heroEl&&jamesEl){heroEl.prepend(look.field());jamesEl.append(look.orb());look.feel('off',false);}
}

// Shared chrome (W60): 11-language selector and James & Paul / Jamie & Pauline persona toggles,
// persisted in localStorage across pages, plus the discreet cookie-consent banner (essential
// storage only, no ad trackers), re-openable from Cookie Settings in the footer.
// Female mode switches EVERY engineer/crew-chief name and pronoun (him/his/he/himself -> her/her/she/herself)
// in text nodes and attributes; male mode restores the canonical text exactly (snapshot-based, below).
const LANGS=['en','es','pt','fr','de','ja','ko','zh','ar','hi','tr'];
const NAMES={male:{engineer:'James',chief:'Paul'},female:{engineer:'Jamie',chief:'Pauline'}};
const I18N={
  navSignIn:{en:'Sign in',es:'Iniciar sesión',pt:'Entrar',fr:'Se connecter',de:'Anmelden',ja:'サインイン',ko:'로그인',zh:'登录',ar:'تسجيل الدخول',hi:'साइन इन करें',tr:'Oturum aç'},
  navAccount:{en:'My Account',es:'Mi cuenta',pt:'A minha conta',fr:'Mon compte',de:'Mein Konto',ja:'マイアカウント',ko:'내 계정',zh:'我的帐户',ar:'حسابي',hi:'मेरा खाता',tr:'Hesabım'},
  navLaps:{en:'Lap analysis',es:'Análisis de vueltas',pt:'Análise de voltas',fr:'Analyse des tours',de:'Rundenanalyse',ja:'ラップ分析',ko:'랩 분석',zh:'单圈分析',ar:'تحليل اللفات',hi:'लैप विश्लेषण',tr:'Tur analizi'},
  navApp:{en:'The app',es:'La aplicación',pt:'A aplicação',fr:'L’application',de:'Die App',ja:'アプリ',ko:'앱',zh:'应用',ar:'التطبيق',hi:'ऐप',tr:'Uygulama'},
  navData:{en:'Your data',es:'Tus datos',pt:'Os seus dados',fr:'Vos données',de:'Deine Daten',ja:'あなたのデータ',ko:'내 데이터',zh:'您的数据',ar:'بياناتك',hi:'आपका डेटा',tr:'Verileriniz'},
  navNeed:{en:'What you need',es:'Qué necesitas',pt:'Do que precisa',fr:'Ce qu’il vous faut',de:'Was du brauchst',ja:'必要なもの',ko:'필요한 것',zh:'您需要什么',ar:'ما تحتاجه',hi:'आपको क्या चाहिए',tr:'Neye ihtiyacınız var'},
  heroEyebrow:{en:'For Windows · iRacing, ACC, Le Mans Ultimate & Assetto Corsa EVO',es:'Para Windows · iRacing, ACC, Le Mans Ultimate y Assetto Corsa EVO',pt:'Para Windows · iRacing, ACC, Le Mans Ultimate e Assetto Corsa EVO',fr:'Pour Windows · iRacing, ACC, Le Mans Ultimate et Assetto Corsa EVO',de:'Für Windows · iRacing, ACC, Le Mans Ultimate & Assetto Corsa EVO',ja:'Windows · iRacing、ACC、Le Mans Ultimate & Assetto Corsa EVO',ko:'Windows · iRacing, ACC, Le Mans Ultimate 및 Assetto Corsa EVO',zh:'Windows · iRacing、ACC、Le Mans Ultimate 和 Assetto Corsa EVO',ar:'لـ Windows · iRacing وACC وLe Mans Ultimate وAssetto Corsa EVO',hi:'Windows · iRacing, ACC, Le Mans Ultimate और Assetto Corsa EVO के लिए',tr:'Windows · iRacing, ACC, Le Mans Ultimate ve Assetto Corsa EVO için'},
  heroH1:{en:'Your race engineer is always on the radio.',es:'Tu ingeniero de carrera siempre está en la radio.',pt:'O seu engenheiro de corrida está sempre no rádio.',fr:'Votre ingénieur de course est toujours à la radio.',de:'Dein Renningenieur ist immer am Funk.',ja:'レースエンジニアはいつも無線の向こうにいます。',ko:'레이스 엔지니어는 항상 무선으로 함께합니다.',zh:'你的比赛工程师随时在无线电里。',ar:'مهندس سباقك دائماً على اللاسلكي.',hi:'आपका रेस इंजीनियर हमेशा रेडियो पर है।',tr:'Yarış mühendisiniz her zaman telsizde.'},
  heroLead:{en:'Talk to {engineer} like a real race engineer on the pit wall — live pace, strategy, and corner-by-corner lap analysis in 11 languages. Includes {chief}, your free standalone crew chief & spotter, and full personal telemetry.',es:'Habla con {engineer} como con un ingeniero real en el muro: ritmo en vivo, estrategia y análisis vuelta a vuelta en 11 idiomas. Incluye a {chief}, tu jefe de equipo y observador gratuito e independiente, y telemetría personal completa.',pt:'Fale com {engineer} como com um engenheiro real no muro dos boxes — ritmo ao vivo, estratégia e análise volta a volta em 11 idiomas. Inclui {chief}, o seu chefe de equipa e spotter gratuito e independente, e telemetria pessoal completa.',fr:'Parlez à {engineer} comme à un vrai ingénieur de course au muret — rythme en direct, stratégie et analyse tour par tour en 11 langues. Inclut {chief}, votre chef d’équipe et spotter gratuit et autonome, et une télémétrie personnelle complète.',de:'Sprich mit {engineer} wie mit einem echten Renningenieur an der Boxenmauer — Live-Tempo, Strategie und Analyse Kurve für Kurve, Runde für Runde in 11 Sprachen. Enthält {chief}, deinen kostenlosen eigenständigen Crew Chief & Spotter, und vollständige persönliche Telemetrie.',ja:'{engineer}とピットウォールの本物のレースエンジニアのように話してください — ライブペース、戦略、コーナーごとのラップ分析を11言語で。無料の単独クルーチーフ兼スポッター{chief}と完全な個人テレメトリも含まれます。',ko:'{engineer}와 피트 월의 실제 레이스 엔지니어처럼 대화하세요 — 라이브 페이스, 전략, 코너별 랩 분석을 11개 언어로 제공합니다. 무료 독립 크루 치프 겸 스포터 {chief}와 전체 개인 텔레메트리도 포함됩니다.',zh:'像和维修区围墙旁的真人比赛工程师一样与 {engineer} 交谈——11 种语言的实时配速、策略和逐弯单圈分析。还包括免费独立的车队负责人兼观察员 {chief}，以及完整的个人遥测数据。',ar:'تحدث إلى {engineer} كما تتحدث إلى مهندس سباق حقيقي على جدار مربع الصيانة — إيقاع مباشر واستراتيجية وتحليل لفة منعطفاً بمنعطف بـ11 لغة. يشمل {chief}، رئيس طاقمك المجاني المستقل ومراقبك، إضافة إلى بيانات القياس الشخصية الكاملة.',hi:'{engineer} से पिट वॉल पर मौजूद असली रेस इंजीनियर की तरह बात करें — लाइव गति, रणनीति और कोने-दर-कोने लैप विश्लेषण 11 भाषाओं में। मुफ़्त स्वतंत्र क्रू चीफ़ और स्पॉटर {chief} तथा पूर्ण व्यक्तिगत टेलीमेट्री शामिल है।',tr:'{engineer} ile pit duvarındaki gerçek bir yarış mühendisi gibi konuşun — canlı tempo, strateji ve viraj viraj tur analizi 11 dilde. Ücretsiz bağımsız ekip şefiniz ve spotterınız {chief} ile eksiksiz kişisel telemetri dahildir.'},
  ctaAlpha:{en:'Closed Alpha access',es:'Acceso a la alfa cerrada',pt:'Acesso alfa fechado',fr:'Accès alpha fermée',de:'Closed-Alpha-Zugang',ja:'クローズドアルファへのアクセス',ko:'비공개 알파 액세스',zh:'封闭测试访问',ar:'الوصول إلى الإصدار التجريبي المغلق',hi:'बंद अल्फा एक्सेस',tr:'Kapalı alfa erişimi'},
  hearLbl:{en:'Hear {engineer}',es:'Escuchar a {engineer}',pt:'Ouvir {engineer}',fr:'Écouter {engineer}',de:'{engineer} hören',ja:'{engineer}の声を聞く',ko:'{engineer} 목소리 듣기',zh:'听 {engineer} 的声音',ar:'اسمع {engineer}',hi:'{engineer} को सुनें',tr:'{engineer} dinle'},
  stopLbl:{en:'Stop',es:'Detener',pt:'Parar',fr:'Arrêter',de:'Stopp',ja:'停止',ko:'중지',zh:'停止',ar:'إيقاف',hi:'रोकें',tr:'Durdur'},
  meetH:{en:'Meet {chief}',es:'Conoce a {chief}',pt:'Conheça {chief}',fr:'Rencontrez {chief}',de:'Lerne {chief} kennen',ja:'{chief}に会う',ko:'{chief} 만나기',zh:'认识 {chief}',ar:'تعرّف على {chief}',hi:'{chief} से मिलें',tr:'{chief} ile tanışın'},
  meetLead:{en:'Your free standalone Crew Chief. {chief} calls traffic, flags, gaps, fuel and the pit lane from live telemetry — car left, car right, clear — in 11 languages, with recorded voice packs in English and Spanish and more on the way, no account and no card. {chief} is free forever. {engineer} is the optional conversational extra on top.',es:'Tu jefe de equipo gratuito e independiente. {chief} anuncia tráfico, banderas, diferencias, combustible y el pit lane desde la telemetría en vivo — coche a la izquierda, coche a la derecha, libre — en 11 idiomas, con packs de voz grabados en inglés y español y más en camino, sin cuenta y sin tarjeta. {chief} es gratis para siempre. {engineer} es el extra conversacional opcional.',pt:'O seu chefe de equipa gratuito e independente. {chief} anuncia tráfego, bandeiras, diferenças, combustível e a via das boxes a partir da telemetria ao vivo — carro à esquerda, carro à direita, livre — em 11 idiomas, com packs de voz gravados em inglês e espanhol e mais a caminho, sem conta e sem cartão. {chief} é grátis para sempre. {engineer} é o extra conversacional opcional.',fr:'Votre chef d’équipe gratuit et autonome. {chief} annonce trafic, drapeaux, écarts, carburant et la voie des stands depuis la télémétrie en direct — voiture à gauche, voiture à droite, libre — en 11 langues, avec des packs vocaux enregistrés en anglais et en espagnol et davantage en préparation, sans compte ni carte. {chief} est gratuit pour toujours. {engineer} est l’extra conversationnel optionnel.',de:'Dein kostenloser eigenständiger Crew Chief. {chief} meldet Verkehr, Flaggen, Abstände, Sprit und Boxengasse aus der Live-Telemetrie — Auto links, Auto rechts, frei — in 11 Sprachen, mit aufgezeichneten Voice-Packs auf Englisch und Spanisch und mehr in Arbeit, ohne Konto und ohne Karte. {chief} ist für immer kostenlos. {engineer} ist das optionale Gesprächs-Extra obendrauf.',ja:'無料の単独クルーチーフ。{chief}はライブテレメトリから交通、フラグ、ギャップ、燃料、ピットレーンを知らせます — 左に車、右に車、クリア — 11言語で、録音ボイスパックは英語とスペイン語でさらに増やし中、アカウントもカードも不要。{chief}はずっと無料です。{engineer}は任意の会話用エクストラです。',ko:'무료 독립 크루 치프. {chief}는 라이브 텔레메트리로 교통, 플래그, 간격, 연료, 피트 레인을 알려줍니다 — 왼쪽 차, 오른쪽 차, 클리어 — 11개 언어로 제공되며 녹음 음성 팩은 영어와 스페인어, 더 많은 언어가 준비 중이고 계정도 카드도 필요 없습니다. {chief}는 영원히 무료입니다. {engineer}는 선택형 대화형 추가 기능입니다.',zh:'您免费的独立车队负责人。{chief} 根据实时遥测播报车辆、旗语、差距、燃油和维修区——左侧有车、右侧有车、已清空——共 11 种语言，录音语音包有英语和西班牙语，更多语言正在制作中，无需帐户、无需银行卡。{chief} 永远免费。{engineer} 是可选的对话式额外功能。',ar:'رئيس طاقمك المجاني المستقل. يعلن {chief} عن حركة المرور والأعلام والفجوات والوقود وممر الحفرة من بيانات القياس المباشرة — سيارة على اليسار، سيارة على اليمين، الطريق خالٍ — بـ11 لغة، مع حزم صوتية مسجلة بالإنجليزية والإسبانية والمزيد قيد الإعداد، دون حساب ودون بطاقة. {chief} مجاني إلى الأبد. أما {engineer} فهو الإضافة التحادثية الاختيارية.',hi:'आपका मुफ़्त स्वतंत्र क्रू चीफ़। {chief} लाइव टेलीमेट्री से ट्रैफ़िक, झंडे, अंतर, ईंधन और पिट लेन की जानकारी देता है — बाईं ओर कार, दाईं ओर कार, रास्ता साफ़ — 11 भाषाओं में, अंग्रेज़ी और स्पेनिश में रिकॉर्ड किए गए वॉइस पैक के साथ और और भी तैयार हो रहे हैं, बिना खाते और बिना कार्ड के। {chief} हमेशा के लिए मुफ़्त है। {engineer} वैकल्पिक बातचीत वाला अतिरिक्त है।',tr:'Ücretsiz bağımsız ekip şefiniz. {chief} canlı telemetriden trafik, bayraklar, farklar, yakıt ve pit yolunu bildirir — solda araba, sağda araba, yol açık — 11 dilde, İngilizce ve İspanyolca kayıtlı ses paketleriyle ve daha fazlası yolda, hesap ve kart gerekmez. {chief} sonsuza kadar ücretsizdir. {engineer} isteğe bağlı konuşma seçeneğidir.'},
  meetNote:{en:'Press a line to hear a real recorded {chief} spotter call. In Xenith Radio, {chief}’s calls follow your live session as it happens.',es:'Pulsa una línea para escuchar una llamada real grabada de {chief}. En Xenith Radio, las llamadas de {chief} siguen tu sesión en vivo tal como sucede.',pt:'Prima uma linha para ouvir uma chamada real gravada do spotter {chief}. No Xenith Radio, as chamadas de {chief} seguem a sua sessão ao vivo tal como ela acontece.',fr:'Appuyez sur une ligne pour entendre un véritable appel enregistré du spotter {chief}. Dans Xenith Radio, les appels de {chief} suivent votre session en direct au fur et à mesure.',de:'Tippe auf eine Zeile, um einen echten aufgezeichneten Spotter-Ruf von {chief} zu hören. In Xenith Radio folgen die Rufe von {chief} deiner Live-Session in Echtzeit.',ja:'ラインを押すと、{chief}の本物の録音スポッターコールを聞けます。Xenith Radioでは、{chief}のコールはセッションに合わせてリアルタイムで届きます。',ko:'한 줄을 눌러 {chief}의 실제 녹음 스포터 콜을 들어보세요. Xenith Radio에서 {chief}의 콜은 라이브 세션을 실시간으로 따라갑니다.',zh:'按一下即可收听 {chief} 的真实录音观察员播报。在 Xenith Radio 中，{chief} 的播报会实时跟随您的直播场次。',ar:'اضغط على سطر لتسمع مكالمة مراقب حقيقية مسجلة من {chief}. في Xenith Radio، تتبع مكالمات {chief} جلستك المباشرة لحظة بلحظة.',hi:'{chief} की असली रिकॉर्ड की गई स्पॉटर कॉल सुनने के लिए एक पंक्ति दबाएँ। Xenith Radio में, {chief} की कॉलें आपके लाइव सत्र के साथ-साथ चलती हैं।',tr:'{chief} spotterının gerçek kayıtlı bir çağrısını duymak için bir satıra basın. Xenith Radio’da {chief} çağrıları canlı oturumunuzu anbean takip eder.'},
  frontierH1:{en:'ChatGPT gets smarter?',es:'¿ChatGPT se vuelve más listo?',pt:'O ChatGPT fica mais inteligente?',fr:'ChatGPT devient plus intelligent ?',de:'Wird ChatGPT klüger?',ja:'ChatGPTはもっと賢くなりますか？',ko:'ChatGPT가 더 똑똑해지면?',zh:'ChatGPT 变得更聪明？',ar:'هل يصبح ChatGPT أذكى؟',hi:'क्या ChatGPT और स्मार्ट हो जाएगा?',tr:'ChatGPT daha akıllı hale gelirse?'},
  frontierH2:{en:'So do I.',es:'Yo también.',pt:'Eu também.',fr:'Moi aussi.',de:'Ich auch.',ja:'私もそうなります。',ko:'저도 그래요.',zh:'我也是。',ar:'وأنا أيضاً.',hi:'मैं भी।',tr:'Ben de öyle.'},
  frontierP:{en:'Xenith Radio is built directly on OpenAI’s frontier language models — and engineered for fast upgrades. As OpenAI releases smarter generations, {engineer} moves up with them: better reasoning over your laps, steadier answers beside you, and the same voice you already talk to. No new app to learn. Your race engineer simply gets better at the job.',es:'Xenith Radio está construido directamente sobre los modelos de lenguaje de frontera de OpenAI —y diseñado para actualizarse rápido. A medida que OpenAI publique generaciones más inteligentes, {engineer} subirá con ellas: mejor razonamiento sobre tus vueltas, respuestas más firmes a tu lado y la misma voz con la que ya hablas. No hay ninguna app nueva que aprender. Tu ingeniero de carrera simplemente mejora en su trabajo.',pt:'O Xenith Radio é construído diretamente sobre os modelos de linguagem de fronteira da OpenAI — e concebido para atualizações rápidas. À medida que a OpenAI lança gerações mais inteligentes, {engineer} sobe com elas: melhor raciocínio sobre as suas voltas, respostas mais firmes ao seu lado e a mesma voz com que já fala. Nenhuma app nova para aprender. O seu engenheiro de corrida simplesmente fica melhor no trabalho.',fr:'Xenith Radio est construit directement sur les modèles de langage de pointe d’OpenAI — et conçu pour des mises à niveau rapides. À mesure qu’OpenAI publie des générations plus intelligentes, {engineer} progresse avec elles : meilleur raisonnement sur vos tours, des réponses plus sûres à vos côtés et la même voix que vous connaissez déjà. Aucune nouvelle application à apprendre. Votre ingénieur de course devient simplement meilleur dans son travail.',de:'Xenith Radio basiert direkt auf den Frontier-Sprachmodellen von OpenAI — und ist für schnelle Upgrades gebaut. Wenn OpenAI klügere Generationen veröffentlicht, wächst {engineer} mit: besseres Schlussfolgern über deine Runden, ruhigere Antworten an deiner Seite und dieselbe Stimme, mit der du schon sprichst. Keine neue App zu lernen. Dein Renningenieur wird einfach besser in seinem Job.',ja:'Xenith RadioはOpenAIの最先端言語モデルを基盤とし、素早いアップグレードに向けて設計されています。OpenAIがより賢い世代を出すにつれ、{engineer}も進化します：ラップへのより良い推論、そばでの安定した回答、そしてすでに話している同じ声。覚える新しいアプリはありません。レースエンジニアがただ上手くなるだけです。',ko:'Xenith Radio는 OpenAI의 최첨단 언어 모델을 기반으로 구축되었으며 빠른 업그레이드를 위해 설계되었습니다. OpenAI가 더 똑똑한 세대를 출시하면 {engineer}도 함께 발전합니다: 랩에 대한 더 나은 추론, 옆에서 더 안정적인 답변, 그리고 이미 대화하는 바로 그 목소리. 배울 새 앱은 없습니다. 레이스 엔지니어가 그저 더 일을 잘하게 될 뿐입니다.',zh:'Xenith Radio 直接构建在 OpenAI 的前沿语言模型之上，并为快速升级而设计。随着 OpenAI 发布更智能的代际，{engineer} 也随之提升：对单圈的更好推理、在您身旁更沉稳的回答，以及您已经熟悉的同一声音。无需学习新应用。您的比赛工程师只是更胜任这份工作。',ar:'بُني Xenith Radio مباشرة على نماذج اللغة المتقدمة من OpenAI — ومصمم للترقيات السريعة. ومع إصدار OpenAI لأجيال أذكى، يرتقي {engineer} معها: استدلال أفضل حول لفاتك، وإجابات أثبت بجانبك، والصوت نفسه الذي تتحدث إليه بالفعل. لا تطبيق جديد لتتعلمه. مهندس سباقك يصبح ببساطة أفضل في عمله.',hi:'Xenith Radio सीधे OpenAI के अग्रणी भाषा मॉडल पर बना है — और तेज़ अपग्रेड के लिए बनाया गया है। जैसे-जैसे OpenAI स्मार्ट पीढ़ियाँ जारी करता है, {engineer} भी उनके साथ आगे बढ़ता है: आपकी लैप्स पर बेहतर तर्क, आपके साथ स्थिर उत्तर, और वही आवाज़ जिससे आप पहले से बात करते हैं। सीखने के लिए कोई नई ऐप नहीं। आपका रेस इंजीनियर बस अपने काम में बेहतर हो जाता है।',tr:'Xenith Radio doğrudan OpenAI’ın en yeni dil modelleri üzerine kuruludur — ve hızlı yükseltmeler için tasarlanmıştır. OpenAI daha akıllı nesiller yayınladıkça {engineer} da onlarla yükselir: turlarınız üzerinde daha iyi akıl yürütme, yanınızda daha kararlı yanıtlar ve zaten konuştuğunuz aynı ses. Öğrenecek yeni bir uygulama yok. Yarış mühendisiniz işinde sadece daha iyi hale gelir.'},
  fp1H:{en:'Frontier first',es:'La frontera, primero',pt:'A fronteira primeiro',fr:'La pointe d’abord',de:'Frontier zuerst',ja:'フロンティア優先',ko:'프론티어 우선',zh:'前沿优先',ar:'الحدود أولاً',hi:'फ़्रंटियर सबसे पहले',tr:'Önce frontier'},
  fp1P:{en:'Built on OpenAI’s newest language models and engineered to adopt each new generation as it arrives — that is the architecture, not an afterthought.',es:'Construido sobre los modelos de lenguaje más recientes de OpenAI y diseñado para adoptar cada nueva generación cuando llega: esa es la arquitectura, no una idea tardía.',pt:'Construído sobre os modelos de linguagem mais recentes da OpenAI e concebido para adotar cada nova geração à medida que surge — essa é a arquitetura, não um pensamento posterior.',fr:'Construit sur les modèles de langage les plus récents d’OpenAI et conçu pour adopter chaque nouvelle génération dès son arrivée — c’est l’architecture, pas une réflexion après coup.',de:'Gebaut auf OpenAIs neuesten Sprachmodellen und dafür ausgelegt, jede neue Generation zu übernehmen, sobald sie erscheint — das ist die Architektur, kein Nachgedanke.',ja:'OpenAIの最新言語モデルを基盤とし、新世代が登場するたびに取り入れられるよう設計されています — それがアーキテクチャであり、後付けではありません。',ko:'OpenAI의 최신 언어 모델을 기반으로 구축되었으며 새로운 세대가 등장할 때마다 채택하도록 설계되었습니다 — 그것이 아키텍처이지 뒷마무리가 아닙니다.',zh:'构建在 OpenAI 最新语言模型之上，并设计为在每代新模型问世时立即采用——这是架构本身，而非事后补丁。',ar:'بُني على أحدث نماذج اللغة من OpenAI ومصمم لتبني كل جيل جديد فور وصوله — هذه هي البنية، لا فكرة لاحقة.',hi:'OpenAI के नए भाषा मॉडल पर बना है और हर नई पीढ़ी के आते ही उसे अपनाने के लिए बनाया गया है — यही इसकी संरचना है, कोई बाद की सोच नहीं।',tr:'OpenAI’ın en yeni dil modelleri üzerine kuruludur ve her yeni nesli gelir gelmez benimsemek için tasarlanmıştır — bu mimaridir, sonradan düşünülmüş bir şey değil.'},
  fp2H:{en:'Your engineer evolves',es:'Tu ingeniero evoluciona',pt:'O seu engenheiro evolui',fr:'Votre ingénieur évolue',de:'Dein Ingenieur entwickelt sich weiter',ja:'エンジニアの進化',ko:'엔지니어가 진화합니다',zh:'您的工程师在进化',ar:'مهندسك يتطور',hi:'आपका इंजीनियर विकसित होता है',tr:'Mühendisiniz gelişir'},
  fp2P:{en:'Smarter models mean sharper answers from the same live data {engineer} already reads — your laps, fuel, tyres and traffic. Same co-driver, clearer thinking.',es:'Modelos más inteligentes significan respuestas más claras con los mismos datos en vivo que {engineer} ya lee: tus vueltas, combustible, neumáticos y tráfico. El mismo copiloto, con un pensamiento más claro.',pt:'Modelos mais inteligentes significam respostas mais claras a partir dos mesmos dados ao vivo que {engineer} já lê — as suas voltas, combustível, pneus e tráfego. O mesmo co-piloto, um raciocínio mais claro.',fr:'Des modèles plus intelligents signifient des réponses plus pertinentes à partir des mêmes données en direct que {engineer} lit déjà — vos tours, carburant, pneus et trafic. Le même copilote, une réflexion plus claire.',de:'Klügere Modelle bedeuten schärfere Antworten aus denselben Live-Daten, die {engineer} bereits liest — deine Runden, Sprit, Reifen und Verkehr. Derselbe Co-Pilot, klareres Denken.',ja:'より賢いモデルは、{engineer}がすでに読んでいる同じライブデータからより的確な回答を生みます — ラップ、燃料、タイヤ、交通。同じコ・ドライバーで、より明確な思考を。',ko:'더 똑똑한 모델은 {engineer}가 이미 읽고 있는 동일한 라이브 데이터에서 더 선명한 답변을 제공합니다 — 랩, 연료, 타이어, 교통. 같은 코드라이버, 더 명확한 생각.',zh:'更智能的模型能从 {engineer} 已在读取的同一实时数据中给出更敏锐的回答——单圈、燃油、轮胎和交通。同一位副驾驶，更清晰的思考。',ar:'نماذج أذكى تعني إجابات أحدّ من البيانات المباشرة نفسها التي يقرأها {engineer} بالفعل — لفاتك ووقودك وإطاراتك وحركة المرور. المساعد نفسه، وتفكير أوضح.',hi:'स्मार्ट मॉडल का मतलब है उन्हीं लाइव डेटा से तेज़ जवाब जो {engineer} पहले से पढ़ता है — आपकी लैप्स, ईंधन, टायर और ट्रैफ़िक। वही सह-चालक, साफ़ सोच।',tr:'Daha akıllı modeller, {engineer}in zaten okuduğu aynı canlı verilerden daha keskin yanıtlar demektir — turlarınız, yakıtınız, lastikleriniz ve trafiğiniz. Aynı yardımcı pilot, daha net düşünce.'},
  fp3H:{en:'Nothing to relearn',es:'Nada que reaprender',pt:'Nada para reaprender',fr:'Rien à réapprendre',de:'Nichts neu zu lernen',ja:'学び直しは不要',ko:'다시 배울 것 없음',zh:'无需重新学习',ar:'لا شيء لتعيده تعلمه',hi:'दोबारा सीखने को कुछ नहीं',tr:'Yeniden öğrenecek bir şey yok'},
  fp3P:{en:'You keep talking exactly as you do now. The upgrade happens on our side, and {engineer} just gets smarter beside you.',es:'Sigues hablando exactamente como ahora. La mejora ocurre de nuestro lado, y {engineer} simplemente se vuelve más listo a tu lado.',pt:'Continua a falar exatamente como agora. A melhoria acontece do nosso lado, e {engineer} simplesmente fica mais inteligente ao seu lado.',fr:'Vous continuez à parler exactement comme maintenant. La mise à niveau se fait de notre côté, et {engineer} devient simplement plus intelligent à vos côtés.',de:'Du sprichst weiter genau wie jetzt. Das Upgrade passiert auf unserer Seite, und {engineer} wird einfach klüger an deiner Seite.',ja:'話し方は今のままです。アップグレードは私たちの側で行われ、{engineer}はあなたのそばで賢くなるだけです。',ko:'지금처럼 그대로 말하면 됩니다. 업그레이드는 저희 쪽에서 이루어지고, {engineer}는 당신 옆에서 더 똑똑해질 뿐입니다.',zh:'您继续像现在一样交谈即可。升级发生在我们这边，{engineer} 只会在您身边变得更聪明。',ar:'تستمر في التحدث كما تفعل الآن تماماً. الترقية تحدث من جهتنا، ويصبح {engineer} ببساطة أذكى إلى جانبك.',hi:'आप बिल्कुल वैसे ही बात करते रहते हैं जैसे अब करते हैं। अपग्रेड हमारी ओर से होता है, और {engineer} बस आपके साथ-साथ स्मार्ट हो जाता है।',tr:'Şimdi konuştuğunuz gibi konuşmaya devam edersiniz. Yükseltme bizim tarafımızda gerçekleşir ve {engineer} yanınızda sadece daha akıllı hale gelir.'},
  reviewsH:{en:'What drivers say',es:'Lo que dicen los conductores',pt:'O que dizem os pilotos',fr:'Ce que disent les pilotes',de:'Was Fahrer sagen',ja:'ドライバーの声',ko:'드라이버의 말',zh:'司机们怎么说',ar:'ماذا يقول السائقون',hi:'ड्राइवर क्या कहते हैं',tr:'Sürücüler ne diyor'},
  reviewsLead:{en:'Real feedback from real drivers, published with their permission. Nothing here is bought or invented — and if there are no approved reviews yet, this section says so plainly.',es:'Comentarios reales de conductores reales, publicados con su permiso. Nada de esto está comprado ni inventado —y si todavía no hay reseñas aprobadas, esta sección lo dice claramente.',pt:'Feedback real de pilotos reais, publicado com a sua permissão. Nada disto é comprado ou inventado — e, se ainda não houver críticas aprovadas, esta secção diz isso claramente.',fr:'Des retours réels de vrais pilotes, publiés avec leur permission. Rien ici n’est acheté ni inventé — et s’il n’y a pas encore d’avis approuvés, cette section le dit clairement.',de:'Echtes Feedback von echten Fahrern, mit ihrer Erlaubnis veröffentlicht. Nichts davon ist gekauft oder erfunden — und wenn es noch keine freigegebenen Bewertungen gibt, sagt dieser Abschnitt das klar.',ja:'実際のドライバーからの本物のフィードバックを、許可を得て掲載しています。買ったり作ったりしたものはありません — 承認済みのレビューがまだなければ、その旨をはっきり書きます。',ko:'실제 드라이버의 진짜 피드백을 허락을 받아 게재합니다. 구매하거나 지어낸 것은 없습니다 — 승인된 리뷰가 아직 없으면 이 섹션이 솔직히 밝힙니다.',zh:'来自真实司机的真实反馈，经许可后发布。这里没有任何买来的或编造的内容——如果还没有获批的评价，本栏目会如实说明。',ar:'ملاحظات حقيقية من سائقين حقيقيين، منشورة بإذنهم. لا شيء هنا مشترى أو مختلق — وإذا لم توجد مراجعات معتمدة بعد، يقول هذا القسم ذلك صراحة.',hi:'असली ड्राइवरों की असली राय, उनकी अनुमति से प्रकाशित। यहाँ कुछ भी खरीदा या गढ़ा नहीं है — और अगर अभी कोई स्वीकृत समीक्षा नहीं है, तो यह खंड साफ़-साफ़ ऐसा कहता है।',tr:'Gerçek sürücülerden gerçek geri bildirimler, izinleriyle yayınlanır. Burada hiçbir şey satın alınmadı veya uydurulmadı — ve onaylanmış yorumlar henüz yoksa bu bölüm bunu açıkça söyler.'},
  beFirstH:{en:'Be our first review',es:'Sé nuestra primera reseña',pt:'Seja a nossa primeira crítica',fr:'Soyez notre premier avis',de:'Sei unsere erste Bewertung',ja:'最初のレビューをお願いします',ko:'첫 리뷰의 주인공이 되세요',zh:'成为我们的首位评价者',ar:'كن أول مراجعة لنا',hi:'हमारी पहली समीक्षा लिखें',tr:'İlk yorumumuz olun'},
  beFirstP:{en:'No approved reviews yet. Be the first driver to tell us what Xenith Radio is like on your favourite track — sign in, take thirty seconds, and help the next driver decide.',es:'Aún no hay reseñas aprobadas. Sé el primer conductor en contarnos cómo es Xenith Radio en tu circuito favorito: inicia sesión, dedica treinta segundos y ayuda al siguiente conductor a decidir.',pt:'Ainda não há críticas aprovadas. Seja o primeiro piloto a contar-nos como é o Xenith Radio no seu circuito favorito — entre, dedique trinta segundos e ajude o próximo piloto a decidir.',fr:'Pas encore d’avis approuvés. Soyez le premier pilote à nous dire ce que Xenith Radio donne sur votre circuit préféré — connectez-vous, prenez trente secondes et aidez le pilote suivant à décider.',de:'Noch keine freigegebenen Bewertungen. Sei der erste Fahrer und erzähle uns, wie Xenith Radio auf deiner Lieblingsstrecke ist — melde dich an, nimm dir dreißig Sekunden und hilf dem nächsten Fahrer bei der Entscheidung.',ja:'承認済みレビューはまだありません。お気に入りコースでXenith Radioがどんな感じか教えてくれる最初のドライバーになってください — サインインして30秒で、次のドライバーの判断を助けてください。',ko:'아직 승인된 리뷰가 없습니다. 좋아하는 트랙에서 Xenith Radio가 어떤지 알려주는 첫 번째 드라이버가 되세요 — 로그인하고 30초만 투자해 다음 드라이버의 결정을 도와주세요.',zh:'尚无获批评价。成为第一位告诉我们 Xenith Radio 在您最喜欢的赛道上体验如何的司机——登录，花三十秒，帮助下一位司机做决定。',ar:'لا مراجعات معتمدة بعد. كن أول سائق يخبرنا كيف يعمل Xenith Radio على حلبته المفضلة — سجّل الدخول، وخذ ثلاثين ثانية، وساعد السائق التالي على القرار.',hi:'अभी कोई स्वीकृत समीक्षा नहीं है। अपने पसंदीदा ट्रैक पर Xenith Radio कैसा है, यह बताने वाले पहले ड्राइवर बनें — साइन इन करें, तीस सेकंड लें, और अगले ड्राइवर को निर्णय लेने में मदद करें।',tr:'Henüz onaylanmış yorum yok. Xenith Radio’nun en sevdiğiniz pistte nasıl olduğunu anlatan ilk sürücü olun — oturum açın, otuz saniye ayırın ve sonraki sürücünün karar vermesine yardım edin.'},
  reviewCta:{en:'Sign in and leave a review',es:'Inicia sesión y deja una reseña',pt:'Entre e deixe uma crítica',fr:'Connectez-vous et laissez un avis',de:'Anmelden und Bewertung schreiben',ja:'サインインしてレビューを書く',ko:'로그인하고 리뷰 남기기',zh:'登录并留下评价',ar:'سجّل الدخول واترك مراجعة',hi:'साइन इन करें और समीक्षा छोड़ें',tr:'Oturum açın ve yorum bırakın'},
  footTagline:{en:'Free {chief} Crew Chief and lap telemetry forever — {engineer} joins whenever you are ready.',es:'Jefe de equipo {chief} y telemetría de vueltas gratis para siempre: {engineer} se une cuando estés listo.',pt:'Chefe de equipa {chief} e telemetria de voltas grátis para sempre — {engineer} junta-se quando estiver pronto.',fr:'Chef d’équipe {chief} gratuit et télémétrie des tours pour toujours — {engineer} vous rejoint quand vous êtes prêt.',de:'Kostenloser Crew Chief {chief} und Rundentelemetrie für immer — {engineer} kommt dazu, wann immer du bereit bist.',ja:'無料のクルーチーフ{chief}とラップテレメトリずっと無料 — {engineer}は準備ができたらいつでもどうぞ。',ko:'무료 크루 치프 {chief}와 랩 텔레메트리 영원히 무료 — 준비되면 {engineer}가 함께합니다.',zh:'免费车队负责人 {chief} 与单圈遥测永远免费——{engineer} 随时在您准备好时加入。',ar:'رئيس الطاقم {chief} المجاني وبيانات اللفات مجاناً إلى الأبد — ينضم {engineer} متى كنت مستعداً.',hi:'मुफ़्त क्रू चीफ़ {chief} और लैप टेलीमेट्री हमेशा के लिए मुफ़्त — जब आप तैयार हों, {engineer} जुड़ता है।',tr:'Ücretsiz ekip şefi {chief} ve tur telemetrisi sonsuza kadar ücretsiz — {engineer} hazır olduğunuzda katılır.'},
  footProduct:{en:'Product',es:'Producto',pt:'Produto',fr:'Produit',de:'Produkt',ja:'製品',ko:'제품',zh:'产品',ar:'المنتج',hi:'उत्पाद',tr:'Ürün'},
  footFeatures:{en:'Features',es:'Funciones',pt:'Funcionalidades',fr:'Fonctionnalités',de:'Funktionen',ja:'機能',ko:'기능',zh:'功能',ar:'المزايا',hi:'विशेषताएँ',tr:'Özellikler'},
  footMeet:{en:'Meet {chief}',es:'Conoce a {chief}',pt:'Conheça {chief}',fr:'Rencontrez {chief}',de:'Lerne {chief} kennen',ja:'{chief}に会う',ko:'{chief} 만나기',zh:'认识 {chief}',ar:'تعرّف على {chief}',hi:'{chief} से मिलें',tr:'{chief} ile tanışın'},
  footPricing:{en:'Pricing & Trial',es:'Precios y prueba',pt:'Preços e teste',fr:'Tarifs et essai',de:'Preise & Test',ja:'料金とトライアル',ko:'가격 및 체험',zh:'价格与试用',ar:'الأسعار والتجربة',hi:'कीमत और ट्रायल',tr:'Fiyatlandırma ve Deneme'},
  footSims:{en:'Supported Sims',es:'Simuladores compatibles',pt:'Simuladores suportados',fr:'Simulateurs pris en charge',de:'Unterstützte Sims',ja:'対応シム',ko:'지원 시뮬레이터',zh:'支持的模拟器',ar:'أجهزة المحاكاة المدعومة',hi:'समर्थित सिम',tr:'Desteklenen Simülatörler'},
  footHelp:{en:'Help',es:'Ayuda',pt:'Ajuda',fr:'Aide',de:'Hilfe',ja:'ヘルプ',ko:'도움말',zh:'帮助',ar:'المساعدة',hi:'सहायता',tr:'Yardım'},
  footSignInAccount:{en:'Sign In & Account',es:'Inicio de sesión y cuenta',pt:'Entrar e conta',fr:'Connexion et compte',de:'Anmelden & Konto',ja:'サインインとアカウント',ko:'로그인 및 계정',zh:'登录与帐户',ar:'تسجيل الدخول والحساب',hi:'साइन इन और खाता',tr:'Oturum Aç ve Hesap'},
  footPrivacy:{en:'Privacy Policy',es:'Política de privacidad',pt:'Política de privacidade',fr:'Politique de confidentialité',de:'Datenschutzrichtlinie',ja:'プライバシーポリシー',ko:'개인정보처리방침',zh:'隐私政策',ar:'سياسة الخصوصية',hi:'गोपनीयता नीति',tr:'Gizlilik Politikası'},
  footTerms:{en:'Terms of Service',es:'Términos de servicio',pt:'Termos de serviço',fr:'Conditions d’utilisation',de:'Nutzungsbedingungen',ja:'利用規約',ko:'이용약관',zh:'服务条款',ar:'شروط الخدمة',hi:'सेवा की शर्तें',tr:'Hizmet Şartları'},
  footCookies:{en:'Cookie Policy',es:'Política de cookies',pt:'Política de cookies',fr:'Politique des cookies',de:'Cookie-Richtlinie',ja:'Cookieポリシー',ko:'쿠키 정책',zh:'Cookie 政策',ar:'سياسة ملفات تعريف الارتباط',hi:'कुकी नीति',tr:'Çerez Politikası'},
  footSettings:{en:'Cookie Settings',es:'Ajustes de cookies',pt:'Definições de cookies',fr:'Paramètres des cookies',de:'Cookie-Einstellungen',ja:'Cookie設定',ko:'쿠키 설정',zh:'Cookie 设置',ar:'إعدادات ملفات تعريف الارتباط',hi:'कुकी सेटिंग्स',tr:'Çerez Ayarları'},
  cookieTitle:{en:'Cookies & this device',es:'Cookies y este dispositivo',pt:'Cookies e este dispositivo',fr:'Cookies et cet appareil',de:'Cookies & dieses Gerät',ja:'Cookieとこのデバイス',ko:'쿠키 및 이 기기',zh:'Cookie 与此设备',ar:'ملفات تعريف الارتباط وهذا الجهاز',hi:'कुकीज़ और यह डिवाइस',tr:'Çerezler ve bu cihaz'},
  cookieText1:{en:'We use essential storage only — your sign-in session, language and persona choices, kept on this device. No ad trackers. Accepting also allows optional first-party measurement. See our ',es:'Usamos solo almacenamiento esencial: tu sesión iniciada y tus elecciones de idioma y personaje, guardadas en este dispositivo. Sin rastreadores publicitarios. Aceptar también permite una medición propia opcional. Consulta nuestra ',pt:'Usamos apenas armazenamento essencial — a sua sessão iniciada e as suas escolhas de idioma e personagem, guardadas neste dispositivo. Sem rastreadores de publicidade. Aceitar também permite uma medição própria opcional. Veja a nossa ',fr:'Nous n’utilisons que le stockage essentiel — votre session de connexion et vos choix de langue et de personnage, conservés sur cet appareil. Aucun traceur publicitaire. Tout accepter autorise aussi une mesure interne optionnelle. Consultez notre ',de:'Wir nutzen nur essenzielle Speicherung — deine Anmeldesitzung und deine Sprach- und Persona-Auswahl, auf diesem Gerät gespeichert. Keine Werbetracker. Akzeptieren erlaubt außerdem eine optionale eigene Messung. Siehe unsere ',ja:'必須のストレージのみを使用します — サインインセッションと、言語・ペルソナの選択をこのデバイスに保存します。広告トラッカーはありません。同意すると任意の第一者計測も有効になります。こちらをご覧ください：',ko:'필수 저장 공간만 사용합니다 — 로그인 세션과 언어 및 페르소나 선택을 이 기기에 보관합니다. 광고 트래커는 없습니다. 동의하면 선택적 자체 측정도 허용됩니다. 다음을 참조하세요: ',zh:'我们仅使用必要存储——您的登录会话以及语言和角色选择都保存在此设备上。无广告追踪器。接受还允许可选的第一方计量。请查看我们的',ar:'نستخدم التخزين الضروري فقط — جلسة تسجيل الدخول وخيارات اللغة والشخصية، محفوظة على هذا الجهاز. لا متتبعات إعلانية. القبول يسمح أيضاً بقياس اختياري من الطرف الأول. اطلع على ',hi:'हम केवल आवश्यक स्टोरेज का उपयोग करते हैं — आपका साइन-इन सत्र, भाषा और व्यक्तित्व विकल्प, इस डिवाइस पर रखे गए। कोई विज्ञापन ट्रैकर नहीं। स्वीकार करने से वैकल्पिक प्रथम-पक्ष मापन भी सक्षम होता है। हमारी देखें ',tr:'Yalnızca temel depolamayı kullanırız — oturumunuz, dil ve persona seçimleriniz bu cihazda saklanır. Reklam izleyicisi yok. Kabul etmek isteğe bağlı birinci taraf ölçümüne de izin verir. Bkz. '},
  cookieText2:{en:'Cookie Policy',es:'Política de cookies',pt:'Política de cookies',fr:'Politique des cookies',de:'Cookie-Richtlinie',ja:'Cookieポリシー',ko:'쿠키 정책',zh:'Cookie 政策',ar:'سياسة ملفات تعريف الارتباط',hi:'कुकी नीति',tr:'Çerez Politikası'},
  cookieAccept:{en:'Accept all',es:'Aceptar todo',pt:'Aceitar tudo',fr:'Tout accepter',de:'Alle akzeptieren',ja:'すべて同意',ko:'모두 동의',zh:'接受全部',ar:'قبول الكل',hi:'सभी स्वीकार करें',tr:'Tümünü kabul et'},
  cookieReject:{en:'Reject non-essential',es:'Rechazar lo no esencial',pt:'Rejeitar o não essencial',fr:'Refuser le non essentiel',de:'Nicht essenzielle ablehnen',ja:'必須でないものを拒否',ko:'필수가 아닌 것 거부',zh:'拒绝非必要项',ar:'رفض غير الضروري',hi:'गैर-आवश्यक अस्वीकार करें',tr:'Zorunlu olmayanı reddet'},
  googleBtn:{en:'Continue with Google',es:'Continuar con Google',pt:'Continuar com Google',fr:'Continuer avec Google',de:'Mit Google fortfahren',ja:'Googleで続行',ko:'Google로 계속하기',zh:'使用 Google 继续',ar:'المتابعة باستخدام Google',hi:'Google से जारी रखें',tr:'Google ile devam et'},
  googleNote:{en:'Google sign-in is being connected — use your email code below right now',es:'El inicio de sesión con Google se está conectando: usa tu código por correo abajo ahora mismo',pt:'O início de sessão com Google está a ser ligado — use já o código por email abaixo',fr:'La connexion Google est en cours de branchement — utilisez dès maintenant le code par e-mail ci-dessous',de:'Google-Anmeldung wird verbunden — nutze jetzt deinen E-Mail-Code unten',ja:'Googleサインインを接続中です — 今すぐ下のメールコードをお使いください',ko:'Google 로그인을 연결하는 중입니다 — 지금 아래 이메일 코드를 사용하세요',zh:'Google 登录正在连接——请立即使用下方邮箱验证码',ar:'جارٍ توصيل تسجيل الدخول بـGoogle — استخدم رمز بريدك الإلكتروني أدناه الآن',hi:'Google साइन-इन जोड़ा जा रहा है — अभी नीचे अपना ईमेल कोड इस्तेमाल करें',tr:'Google oturumu bağlanıyor — şimdi aşağıdaki e-posta kodunuzu kullanın'},
  reviewTitle:{en:'Leave a review',es:'Deja una reseña',pt:'Deixe uma crítica',fr:'Laissez un avis',de:'Bewertung schreiben',ja:'レビューを書く',ko:'리뷰 남기기',zh:'留下评价',ar:'اترك مراجعة',hi:'समीक्षा छोड़ें',tr:'Yorum bırakın'},
  reviewRatingLbl:{en:'Your rating',es:'Tu valoración',pt:'A sua avaliação',fr:'Votre note',de:'Deine Bewertung',ja:'あなたの評価',ko:'내 평가',zh:'您的评分',ar:'تقييمك',hi:'आपकी रेटिंग',tr:'Puanınız'},
  reviewTagLbl:{en:'Sim / car (optional)',es:'Simulador / coche (opcional)',pt:'Simulador / carro (opcional)',fr:'Sim / voiture (optionnel)',de:'Sim / Auto (optional)',ja:'シム / 車（任意）',ko:'시뮬레이터 / 차량 (선택)',zh:'模拟器 / 车辆（可选）',ar:'المحاكي / السيارة (اختياري)',hi:'सिम / कार (वैकल्पिक)',tr:'Sim / araba (isteğe bağlı)'},
  reviewTextLbl:{en:'Your review',es:'Tu reseña',pt:'A sua crítica',fr:'Votre avis',de:'Deine Bewertung',ja:'あなたのレビュー',ko:'내 리뷰',zh:'您的评价',ar:'مراجعتك',hi:'आपकी समीक्षा',tr:'Yorumunuz'},
  reviewSubmit:{en:'Post review',es:'Publicar reseña',pt:'Publicar crítica',fr:'Publier l’avis',de:'Bewertung posten',ja:'レビューを投稿',ko:'리뷰 게시',zh:'发布评价',ar:'نشر المراجعة',hi:'समीक्षा पोस्ट करें',tr:'Yorumu yayınla'},
  privacyH1:{en:'Privacy & Trial Eligibility',es:'Privacidad y elegibilidad de la prueba',pt:'Privacidade e elegibilidade do teste',fr:'Confidentialité et éligibilité à l’essai',de:'Datenschutz & Testberechtigung',ja:'プライバシーとトライアル資格',ko:'개인정보 및 체험 자격',zh:'隐私与试用资格',ar:'الخصوصية وأهلية التجربة',hi:'गोपनीयता और ट्रायल पात्रता',tr:'Gizlilik ve Deneme Uygunluğu'},
  termsH1:{en:'Terms of Service',es:'Términos de servicio',pt:'Termos de serviço',fr:'Conditions d’utilisation',de:'Nutzungsbedingungen',ja:'利用規約',ko:'이용약관',zh:'服务条款',ar:'شروط الخدمة',hi:'सेवा की शर्तें',tr:'Hizmet Şartları'},
  cookiesH1:{en:'Cookies & Local Storage',es:'Cookies y almacenamiento local',pt:'Cookies e armazenamento local',fr:'Cookies et stockage local',de:'Cookies & lokaler Speicher',ja:'Cookieとローカルストレージ',ko:'쿠키 및 로컬 저장소',zh:'Cookie 与本地存储',ar:'ملفات تعريف الارتباط والتخزين المحلي',hi:'कुकीज़ और स्थानीय स्टोरेज',tr:'Çerezler ve Yerel Depolama'},
};
let langPref='en',personaPref='male',reviewsCache=null,cookieBanner=null,cookieEls=null,lastMeetLine=null;
try{
  const l=localStorage.getItem('xenith_lang');if(LANGS.includes(l))langPref=l;
  const p=localStorage.getItem('xenith_persona');if(p==='female'||p==='male')personaPref=p;
}catch{}

// Canonical stored copy is masculine (James/Paul/him/his/he/himself, as in the HTML).
// Female rendering is derived from that canonical copy; male rendering restores it verbatim,
// so toggling back is exact. Externally rewritten nodes (account/try renders, tab copies) are
// re-canonicalised through maleText() when their content no longer matches either rendering.
function femText(s){
  return s
    .replace(/\bJames\b(['’]s)?/g,(m,p)=>'Jamie'+(p||''))
    .replace(/\bPaul\b(['’]s)?/g,(m,p)=>'Pauline'+(p||''))
    .replace(/\bHimself\b/g,'Herself')
    .replace(/\bhimself\b/g,'herself')
    .replace(/\bHis\b/g,'Her')
    .replace(/\bhis\b/g,'her')
    .replace(/\bHim\b/g,'Her')
    .replace(/\bhim\b/g,'her')
    .replace(/\bHe\b/g,'She')
    .replace(/\bhe\b/g,'she');
}
const HER_FOLLOW_OBJ=new Set(['why','now','then','when','where','how','what','there','here','again','away','back','up','down','home','still','too','about','for','with','from','at','on','to','over','under','before','after','while','as','like','into','through','against','beside','near']);
function herWord(full,off,word){
  const rest=full.slice(off+word.length);
  const m=rest.match(/^[\s ]+([\p{L}]+)/u);
  const next=m?m[1].toLowerCase():'';
  const cap=word[0]==='H';
  if(!next||HER_FOLLOW_OBJ.has(next))return cap?'Him':'him';
  return cap?'His':'his';
}
function maleText(s){
  return s
    .replace(/\bJamie\b(['’]s)?/g,(m,p)=>'James'+(p||''))
    .replace(/\bPauline\b(['’]s)?/g,(m,p)=>'Paul'+(p||''))
    .replace(/\bHerself\b/g,'Himself')
    .replace(/\bherself\b/g,'himself')
    .replace(/\bHers\b/g,'His')
    .replace(/\bhers\b/g,'his')
    .replace(/\bShe\b/g,'He')
    .replace(/\bshe\b/g,'he')
    .replace(/\bHer\b/g,(m,off,full)=>herWord(full,off,m))
    .replace(/\bher\b/g,(m,off,full)=>herWord(full,off,m));
}
const trCanon=k=>{const d=I18N[k];if(!d)return k;return (d[langPref]||d.en).replaceAll('{engineer}','James').replaceAll('{chief}','Paul');};
const tr=k=>{const c=trCanon(k);return personaPref==='female'?femText(c):c;};
const textCanon=new WeakMap(),attrCanon=new WeakMap();
function canonFor(current,snap){
  if(snap!=null&&(current===snap||current===femText(snap)))return snap;
  return maleText(current);
}
function applyPersonaNames(){
  const female=personaPref==='female';
  const hasMark=s=>/James|Jamie|Pauline|Paul|\b[Hh]imself\b|\b[Hh]im\b|\b[Hh]is\b|\b[Hh]e\b|\b[Ss]he\b|\b[Hh]er\b|\b[Hh]ers\b/.test(s);
  const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT,{acceptNode(n){
    if(!n.nodeValue.trim())return NodeFilter.FILTER_REJECT;
    const p=n.parentElement;
    if(!p||p.closest('script,style,.top-controls,[data-no-swap],select,textarea,option'))return NodeFilter.FILTER_REJECT;
    if(hasMark(n.nodeValue)||p.closest('[data-i18n]'))return NodeFilter.FILTER_ACCEPT;
    return NodeFilter.FILTER_REJECT;
  }});
  const nodes=[];while(walker.nextNode())nodes.push(walker.currentNode);
  for(const n of nodes){
    const host=n.parentElement&&n.parentElement.closest?n.parentElement.closest('[data-i18n]'):null;
    let canon;
    if(host&&host.dataset.i18n&&host.childNodes.length===1){
      canon=trCanon(host.dataset.i18n);
    }else{
      canon=canonFor(n.nodeValue,textCanon.get(n));
      textCanon.set(n,canon);
    }
    const next=female?femText(canon):canon;
    if(next!==n.nodeValue)n.nodeValue=next;
  }
  const ATTRS=['alt','title','aria-label','aria-description','placeholder','data-alt'];
  for(const el of document.querySelectorAll('*')){
    if(!el.closest||el.closest('script,style,.top-controls,[data-no-swap],select,textarea'))continue;
    const names=ATTRS.filter(a=>el.hasAttribute(a));
    if(el.tagName==='META'&&el.hasAttribute('content'))names.push('content');
    for(const a of names){
      const cur=el.getAttribute(a);
      if(!cur||!hasMark(cur))continue;
      let perEl=attrCanon.get(el);
      if(!perEl){perEl=new Map();attrCanon.set(el,perEl);}
      const canon=canonFor(cur,perEl.get(a));
      perEl.set(a,canon);
      const next=female?femText(canon):canon;
      if(next!==cur)el.setAttribute(a,next);
    }
  }
}
function heroClipFor(){
  const f=personaPref==='female';
  if(langPref==='es')return f?'assets/jamie-es.mp3':'assets/james-es.mp3';
  return f?'assets/jamie-fuel.mp3':'assets/james-fuel.mp3';
}
function meetClipFor(kind){
  const base=personaPref==='female'?'pauline':'paul';
  const lg=langPref==='es'?'es':'en';
  return `assets/spotter/${base}-${lg}-${kind||'left'}.wav`;
}
function applyPrefs(){
  document.documentElement.lang=langPref==='en'?'en-AU':langPref;
  document.documentElement.dir=langPref==='ar'?'rtl':'ltr';
  document.querySelectorAll('[data-i18n]').forEach(el=>{el.textContent=tr(el.dataset.i18n);});
  if(cookieEls){
    cookieEls.title.textContent=tr('cookieTitle');cookieEls.text1.textContent=tr('cookieText1');
    cookieEls.link.textContent=tr('cookieText2');cookieEls.accept.textContent=tr('cookieAccept');cookieEls.reject.textContent=tr('cookieReject');
  }
  applyPersonaNames();
  const sel=document.getElementById('lang-select');if(sel&&sel.value!==langPref)sel.value=langPref;
  document.querySelectorAll('[data-persona-btn]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.personaBtn===personaPref)));
  const clipEl=document.getElementById('clip'),hearBtn=document.getElementById('hear');
  if(clipEl){const want=heroClipFor();if(clipEl.getAttribute('src')!==want)clipEl.src=want;}
  if(hearBtn&&hearBtn.getAttribute('aria-pressed')!=='true')hearBtn.textContent=tr('hearLbl');
  const hearNote=document.getElementById('hear-note');if(hearNote)hearNote.hidden=(langPref==='en'||langPref==='es');
  const meetClipEl=document.getElementById('meet-clip');
  if(meetClipEl){if(!meetClipEl.paused)meetClipEl.pause();document.querySelectorAll('[data-line]').forEach(b=>b.setAttribute('aria-pressed','false'));}
  const meetNoteEl=document.getElementById('meet-lang-note');if(meetNoteEl)meetNoteEl.hidden=(langPref==='en'||langPref==='es');
  if(lastMeetLine){
    const ms=document.getElementById('meet-said');
    if(ms){const b=document.createElement('b');b.textContent=NAMES[personaPref].chief;ms.replaceChildren(b,document.createTextNode(`: “${lastMeetLine}”`));}
  }
  if(reviewsCache)renderReviews(reviewsCache);
}
const langSelect=document.getElementById('lang-select');
if(langSelect)langSelect.addEventListener('change',()=>{
  if(LANGS.includes(langSelect.value))langPref=langSelect.value;
  try{localStorage.setItem('xenith_lang',langPref);}catch{}
  applyPrefs();
});
document.querySelectorAll('[data-lang-btn]').forEach(b=>b.onclick=()=>{
  if(LANGS.includes(b.dataset.langBtn))langPref=b.dataset.langBtn;
  try{localStorage.setItem('xenith_lang',langPref);}catch{}
  applyPrefs();
});
document.querySelectorAll('[data-persona-btn]').forEach(b=>b.onclick=()=>{
  personaPref=b.dataset.personaBtn==='female'?'female':'male';
  try{localStorage.setItem('xenith_persona',personaPref);}catch{}
  applyPrefs();
});
function setCookieConsent(v){
  try{localStorage.setItem('xenith_cookie_consent',v);}catch{}
  if(cookieBanner)cookieBanner.hidden=true;
}
function ensureCookieBanner(){
  if(cookieBanner)return cookieBanner;
  const box=document.createElement('div');
  box.className='cookie-banner';box.id='cookie-banner';box.setAttribute('role','region');box.setAttribute('aria-label','Cookie consent');
  const title=document.createElement('h2');title.tabIndex=-1;
  const p=document.createElement('p');
  const text1=document.createTextNode('');
  const link=document.createElement('a');link.href='cookies.html';
  p.append(text1,link,document.createTextNode('.'));
  const actions=document.createElement('div');actions.className='cookie-actions';
  const reject=document.createElement('button');reject.type='button';reject.className='pill quiet';reject.onclick=()=>setCookieConsent('rejected');
  const accept=document.createElement('button');accept.type='button';accept.className='pill';accept.onclick=()=>setCookieConsent('accepted');
  actions.append(reject,accept);
  box.append(title,p,actions);box.hidden=true;document.body.append(box);
  cookieBanner=box;cookieEls={title,text1,link,accept,reject};
  return box;
}
function openCookieSettings(){
  const b=ensureCookieBanner();applyPrefs();b.hidden=false;cookieEls.title.focus();
}
document.querySelectorAll('[data-cookie-settings]').forEach(btn=>btn.addEventListener('click',openCookieSettings));
let cookieChoice=null;
try{cookieChoice=localStorage.getItem('xenith_cookie_consent');}catch{}
if(!cookieChoice)ensureCookieBanner().hidden=false;
applyPrefs();
// Page scripts that render account text asynchronously re-dispatch this so a stored
// Jamie/Pauline persona (and language labels) also lands on their dynamic strings.
document.addEventListener('xenith:prefs',applyPrefs);

// The app screenshots tabs (index only).
const tabs=[...document.querySelectorAll('[role=tab]')],shotEl=document.getElementById('shot'),picture=shotEl?shotEl.querySelector('img'):null;
if(tabs.length&&shotEl&&picture){
  const show=t=>{
    for(const x of tabs){x.setAttribute('aria-selected',x===t);x.tabIndex=x===t?0:-1;}
    shotEl.setAttribute('aria-labelledby',t.id);picture.src=t.dataset.src;picture.alt=t.dataset.alt;
    document.getElementById('shown').textContent=t.querySelector('span').textContent;
    applyPersonaNames();
  };
  tabs.forEach((t,i)=>{
    t.onclick=()=>show(t);
    t.onkeydown=e=>{const by={ArrowDown:1,ArrowRight:1,ArrowUp:-1,ArrowLeft:-1}[e.key];if(!by)return;e.preventDefault();const to=tabs[(i+by+tabs.length)%tabs.length];show(to);to.focus();};
  });
  addEventListener('load',()=>tabs.forEach(t=>{new Image().src=t.dataset.src;}));
}

// A picture on its own. It opens at real size on a phone, where the whole window would be too small to read.
const viewer=document.getElementById('viewer'),pan=document.getElementById('pan'),big=document.getElementById('vimg'),realSize=document.getElementById('vsize'),openBtn=document.getElementById('open');
if(viewer&&pan&&big&&realSize&&openBtn){
  const sized=(on,x=.5,y=.5)=>{pan.classList.toggle('real',on);realSize.setAttribute('aria-pressed',on);pan.scrollLeft=pan.scrollWidth*x-pan.clientWidth/2;pan.scrollTop=pan.scrollHeight*y-pan.clientHeight/2;};
  openBtn.onclick=()=>{
    const t=tabs.find(x=>x.getAttribute('aria-selected')==='true');if(!t)return;big.src=t.dataset.src;big.alt=t.dataset.alt;document.getElementById('vname').textContent=t.querySelector('b').textContent;
    applyPersonaNames();
    document.body.style.overflow='hidden';viewer.showModal();sized(innerWidth<900,.25,.6);
  };
  realSize.onclick=()=>sized(!pan.classList.contains('real'));
  big.onclick=e=>{const r=big.getBoundingClientRect();sized(!pan.classList.contains('real'),(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height);};
  const vclose=document.getElementById('vclose');
  if(vclose)vclose.onclick=()=>viewer.close();
  viewer.addEventListener('close',()=>{document.body.style.overflow='';openBtn.focus();});
}

// The film. It has no sound and starts by itself when it comes into view. The four buttons jump to a part of it.
const film=document.getElementById('film'),parts=[...document.querySelectorAll('#parts button')];
if(film&&parts.length){
  const times={compare:0,zoom:6.13,ask:12.13,keep:21.13};
  // A phone gets the same film cut upright, so the words in it can be read. Both have the same timing.
  if(matchMedia('(max-width:680px)').matches){film.removeAttribute('width');film.removeAttribute('height');film.poster='assets/film-phone.webp';film.querySelector('source').src='assets/analysis-phone.mp4';film.load();}
  const at=()=>{const now=parts.filter(b=>film.currentTime>=times[b.dataset.at]-.05).at(-1);for(const b of parts)b.setAttribute('aria-pressed',b===now&&(film.currentTime>0||!film.paused));};
  film.addEventListener('timeupdate',at);film.addEventListener('play',at);
  for(const b of parts)b.onclick=()=>{
    const go=()=>{film.currentTime=times[b.dataset.at];film.play().catch(()=>{});at();};
    if(film.readyState>0)go();else{film.addEventListener('loadedmetadata',go,{once:true});film.preload='auto';film.load();}
    film.scrollIntoView({block:'nearest'});
  };
  if(!matchMedia('(prefers-reduced-motion:reduce)').matches){
    // It runs only while most of it is on the screen, and leaves off for good once someone pauses it or it has ended.
    let mine=false,done=false;
    new IntersectionObserver(e=>{
      const near=e.at(-1).isIntersecting;
      if(near&&film.paused&&!done){mine=true;film.play().catch(()=>{});}
      else if(!near&&!film.paused){mine=true;film.pause();}
    },{threshold:.6}).observe(film);
    film.addEventListener('pause',()=>{if(!mine)done=true;mine=false;});film.addEventListener('playing',()=>mine=false);film.addEventListener('ended',()=>done=true);
  }
}

// A real answer in the engineer's own recorded voice, with the words on screen.
// Real human recordings only — no browser speech synthesis anywhere on this site.
const hear=document.getElementById('hear'),clip=document.getElementById('clip'),said=document.getElementById('said');
if(hear&&clip&&said){
  const usual=[...said.childNodes];
  const line=(t,c)=>{const p=document.createElement('p');p.textContent=t;if(c)p.className=c;return p;};
  const quiet=()=>{hear.setAttribute('aria-pressed','false');hear.textContent=tr('hearLbl');said.replaceChildren(...usual);applyPersonaNames();if(typeof look!=='undefined')look.feel('off',false);};
  hear.onclick=async()=>{
    if(!clip.paused){clip.pause();clip.currentTime=0;return;}
    clip.src=heroClipFor();
    hear.setAttribute('aria-pressed','true');hear.textContent=tr('stopLbl');
    if(typeof look!=='undefined')look.feel('talking',false);
    said.replaceChildren(line('How are we looking on fuel?','you'),line('Short answer: tight. You’ve got about ten laps’ worth in the tank and fifteen laps still to run. So unless something changes, you’ll need to save fuel, pit, or both to make it.'),line('Recorded in a test, with a made-up race.','from'));
    if(langPref!=='en'&&langPref!=='es')said.append(line('English voice preview — 11-language studio packs in progress','from'));
    applyPersonaNames();
    try{await clip.play();}catch(e){if(e.name!=='AbortError'){quiet();said.append(line('The recording didn’t load. Try again in a moment.','from'));}}
  };
  clip.addEventListener('pause',quiet);clip.addEventListener('ended',quiet);
}

// Meet Paul / Pauline (W60): real recorded human spotter calls (GPT Live packs in assets/spotter/).
// EN & ES recordings play natively; other languages play the matching persona's real English
// recording with an honest note (see #meet-lang-note) — never robotic browser speech.
const meetBtns=[...document.querySelectorAll('[data-line]')];
if(meetBtns.length){
  const meetSaid=document.getElementById('meet-said'),meetClip=document.getElementById('meet-clip');
  const renderMeetSaid=lineText=>{
    if(!meetSaid)return;
    const b=document.createElement('b');b.textContent=NAMES[personaPref].chief;
    meetSaid.replaceChildren(b,document.createTextNode(`: “${lineText}”`));
  };
  const resetMeet=()=>{for(const b of meetBtns)b.setAttribute('aria-pressed','false');};
  if(meetClip){meetClip.addEventListener('ended',resetMeet);meetClip.addEventListener('error',resetMeet);}
  for(const btn of meetBtns)btn.onclick=()=>{
    for(const b of meetBtns)b.setAttribute('aria-pressed',String(b===btn));
    lastMeetLine=btn.dataset.line;
    renderMeetSaid(lastMeetLine);
    applyPersonaNames();
    if(meetClip){
      meetClip.src=meetClipFor(btn.dataset.clip);
      try{meetClip.currentTime=0;}catch{}
      meetClip.play().catch(()=>btn.setAttribute('aria-pressed','false'));
    }else btn.setAttribute('aria-pressed','false');
  };
}

// Genuine customer reviews: fetched live. Zero approved reviews (or offline) renders the honest
// "Be our first review" empty state — never invented stars, counts or reviewers.
const REVIEWS_API='https://xenith-radio-beta.azurewebsites.net/v1/reviews';
function starString(r){const n=Math.max(0,Math.min(5,Math.round(Number(r)||0)));return '★'.repeat(n)+'☆'.repeat(5-n);}
function normalizeReviews(data){
  const list=Array.isArray(data)?data:(Array.isArray(data?.reviews)?data.reviews:(Array.isArray(data?.items)?data.items:[]));
  return list.filter(r=>r&&(r.text||r.body||r.comment)).map(r=>({
    rating:r.rating??r.stars??r.score??null,
    author:String(r.author||r.name||r.driver||'Xenith Radio driver'),
    tag:[r.sim,r.car].filter(Boolean).join(' · ')||String(r.tag||''),
    text:String(r.text||r.body||r.comment),
  }));
}
function renderReviews(list){
  const wrap=document.getElementById('reviews-list');if(!wrap)return;
  wrap.replaceChildren();
  if(!list||!list.length){
    const card=document.createElement('div');card.className='review-empty';
    const h=document.createElement('h3');h.textContent=tr('beFirstH');
    const p=document.createElement('p');p.textContent=tr('beFirstP');
    const go=document.createElement('p');go.className='go';
    const a=document.createElement('a');a.className='pill';a.href='account.html#review';a.textContent=tr('reviewCta');
    go.append(h,p,go);wrap.append(card);return;
  }
  const row=document.createElement('div');row.className='reviews-row';
  for(const r of list){
    const card=document.createElement('article');card.className='review-card';
    if(r.rating!=null&&r.rating!==''){
      const s=document.createElement('p');s.className='review-stars';s.textContent=starString(r.rating);
      s.setAttribute('aria-label',`Rated ${Math.round(Number(r.rating)||0)} out of 5 stars`);
      card.append(s);
    }
    const t=document.createElement('p');t.className='review-text';t.textContent=r.text;card.append(t);
    const meta=document.createElement('p');meta.className='review-meta';
    const b=document.createElement('b');b.textContent=r.author;meta.append(b);
    if(r.tag){const tag=document.createElement('span');tag.className='review-tag';tag.textContent=r.tag;meta.append(tag);}
    card.append(meta);row.append(card);
  }
  wrap.append(row);
}
if(document.getElementById('reviews-list')){
  fetch(REVIEWS_API,{headers:{Accept:'application/json'}})
    .then(r=>{if(!r.ok)throw new Error('reviews unavailable');return r.json();})
    .then(d=>{reviewsCache=normalizeReviews(d);renderReviews(reviewsCache);})
    .catch(()=>{reviewsCache=[];renderReviews(reviewsCache);});
}

// Privacy-preserving download CTA click tracking (P107-05): non-blocking, anonymous first-party browser ID, isolated QA path (?qa=1).
// Honours a rejected cookie choice, and no download links ship while the public download hold is active (DOWNLOAD_LINKS = 0).
(()=>{
  const API='https://xenith-radio-beta.azurewebsites.net';
  const RELEASE='0.8.0-preview.109';
  const qs=new URLSearchParams(location.search);
  if(qs.get('qa')==='1')try{localStorage.setItem('xenith_qa_test','1');}catch{}
  else if(qs.get('qa')==='0')try{localStorage.removeItem('xenith_qa_test');}catch{}
  const isQa=()=>{try{return qs.get('qa')==='1'||localStorage.getItem('xenith_qa_test')==='1';}catch{return qs.get('qa')==='1';}};
  const optedOut=()=>{try{return localStorage.getItem('xenith_cookie_consent')==='rejected';}catch{return false;}};
  const visitor=()=>{
    if(optedOut())return '';
    try{
      let id=localStorage.getItem('xenith_dl_vid');
      if(!id){id=(crypto.randomUUID?crypto.randomUUID():Math.random().toString(36).slice(2)+Date.now().toString(36));localStorage.setItem('xenith_dl_vid',id);}
      return id;
    }catch{return '';}
  };
  let lastAt=0;
  for(const a of document.querySelectorAll('a[download],a[href*="Xenith-Radio-Setup.exe"]')){
    a.addEventListener('click',()=>{
      if(optedOut())return;
      const now=Date.now();
      if(now-lastAt<1500)return;
      lastAt=now;
      const body=JSON.stringify({visitorId:visitor(),release:RELEASE,page:location.pathname||'/',qaTest:isQa()});
      try{fetch(API+'/v1/events/download',{method:'POST',headers:{'Content-Type':'application/json'},body,keepalive:true}).catch(()=>{});}catch{}
    });
  }
})();
