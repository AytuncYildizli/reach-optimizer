import type { SignalName } from '@reach/shared-types';

/**
 * Panel languages. To add one: extend LOCALES, then fill `ui`, `signals` and `tips`.
 *
 * Wording: use the word X shows for the same thing in that language, or the
 * loanword people really type there (DM, repost). Everything else is a short
 * phrase someone would say, not a literal translation.
 */
export const LOCALES = { en: 'English', tr: 'Türkçe' } as const;
export type Locale = keyof typeof LOCALES;

const en = {
  // Ring and header
  ready: 'Start writing and your score shows up here.',
  readyLabel: 'ReachOS is ready',
  openPanel: 'ReachOS score {n}. Open the panel',
  scoreLabel: 'Score {n} out of 100',
  hide: 'Hide',
  minimize: 'Minimize',
  close: 'Close',
  // Score
  tier_critical: "Don't post",
  tier_below_average: 'Below average',
  tier_good: 'Average',
  tier_excellent: 'Strong',
  tier_perfect: 'Exceptional',
  goodTimeNow: 'Good time to post now',
  bestTime: 'Best time: {when}',
  limitedScore: 'Less accurate in this language',
  limitedScoreWhy: 'The word checks only read English for now.',
  serverUnavailable: 'Server unavailable, showing local analysis only',
  engagement: 'Engagement',
  curiosity: 'Curiosity',
  dwell: 'Reading',
  risk: 'Risk',
  noRisk: 'None',
  trending: 'Trending: {name}',
  // Tips
  fixFirst: 'Fix these first',
  upTo: 'up to +{n}',
  moreTips: 'More tips ({n})',
  fewerTips: 'Show fewer',
  noIssues: 'No issues found, looking good!',
  // AI tools
  rewrite: 'Rewrite',
  rewriteAgain: 'Rewrite again',
  writing: 'Writing...',
  vsYours: 'vs yours',
  copy: 'Copy',
  copied: 'Copied',
  alreadyStrong: 'Your post is already strong',
  alreadyStrongDetail: "AI couldn't find a version that scores higher. Try changing the content or adding a question.",
  needKey: 'Add your Anthropic API key in the extension popup, under Settings, to use this.',
  aiNoAnswer: 'Claude gave no usable answer. Try again, or test your key in the extension popup, under Settings.',
  serverNoAnswer: 'The server gave no answer. Try again, or add your own Anthropic API key in the extension popup, under Settings.',
  firstReply: 'Write first reply',
  firstReplyHint: 'Post your tweet first, then paste this as your first reply:',
  // Forecast
  reachForecast: 'Reach forecast',
  notYet: 'Not yet',
  uncalibratedDetail: 'A number shows up here once a forecast beats your usual reach on your own posts.',
  outdatedDetail: 'Your forecast was made with other scoring rules. It comes back within a day, once the extension and the server are both up to date.',
  estimatedReach: 'estimated reach',
  vsYourAvg: 'vs your average',
  engagementRate: 'Engagement rate',
  whatIf: 'What if',
  addImage: 'Add an image',
  addVideo: 'Add a video',
  postAt: 'Post {when}',
  alreadyActive: 'active',
  basedOn: 'Based on {n} tracked posts',
  holdoutCoverage: '{n}% holdout coverage',
  // AI check
  aiCheck: 'AI check',
  aiInScore: 'Included in the score',
  checking: 'Checking...',
  // How the post reads. Nothing can tell who wrote it.
  ai_person: 'reads like a person',
  ai_some: 'some signs of AI',
  ai_like: 'reads like AI',
  // Reply coach
  replyCoach: '{n} replies on {m} posts. Reply back to keep the conversation going.',
  getReplyIdeas: 'Get reply ideas',
};

type UiKey = keyof typeof en;

const ui: Record<Locale, Record<UiKey, string>> = {
  en,
  tr: {
    ready: 'Yazmaya başla, skorun burada görünsün.',
    readyLabel: 'ReachOS hazır',
    openPanel: 'ReachOS skoru {n}. Paneli aç',
    scoreLabel: 'Skor {n}, 100 üzerinden',
    hide: 'Gizle',
    minimize: 'Küçült',
    close: 'Kapat',
    tier_critical: 'Paylaşma',
    tier_below_average: 'Ortalamanın altında',
    tier_good: 'Ortalama',
    tier_excellent: 'Güçlü',
    tier_perfect: 'Çok güçlü',
    goodTimeNow: 'Şimdi paylaşmak için iyi saat',
    bestTime: 'En iyi zaman: {when}',
    limitedScore: 'Bu dilde skor kesin olmayabilir',
    limitedScoreWhy: 'Kelime kontrolleri şimdilik yalnızca İngilizce okuyor.',
    serverUnavailable: 'Sunucuya ulaşılamıyor, yalnızca yerel analiz gösteriliyor',
    engagement: 'Etkileşim',
    curiosity: 'Merak',
    dwell: 'Okuma',
    risk: 'Risk',
    noRisk: 'Yok',
    trending: 'Trend: {name}',
    fixFirst: 'Önce bunları düzelt',
    upTo: 'en fazla +{n}',
    moreTips: '{n} öneri daha',
    fewerTips: 'Daha az göster',
    noIssues: 'Sorun yok, güzel görünüyor!',
    rewrite: 'Yeniden yaz',
    rewriteAgain: 'Tekrar yaz',
    writing: 'Yazılıyor...',
    vsYours: 'seninkine göre',
    copy: 'Kopyala',
    copied: 'Kopyalandı',
    alreadyStrong: 'Tweetin zaten güçlü',
    alreadyStrongDetail: 'AI daha yüksek puan alan bir hali bulamadı. İçeriği değiştir ya da bir soru ekle.',
    needKey: 'Bunu kullanmak için uzantının Settings sekmesine Anthropic API anahtarını ekle.',
    aiNoAnswer: 'Claude işe yarar bir cevap vermedi. Tekrar dene ya da uzantının Settings sekmesinden anahtarını test et.',
    serverNoAnswer: 'Sunucudan cevap gelmedi. Tekrar dene ya da uzantının Settings sekmesine kendi Anthropic API anahtarını ekle.',
    firstReply: 'İlk yanıtı yaz',
    firstReplyHint: 'Önce tweetini at, sonra bunu ilk yanıt olarak yapıştır:',
    reachForecast: 'Erişim tahmini',
    notYet: 'Henüz yok',
    uncalibratedDetail: 'Kendi gönderilerinde tahmin, olağan erişimini geçince burada bir sayı göreceksin.',
    outdatedDetail: 'Tahminin başka puanlama kurallarıyla yapılmıştı. Uzantı ve sunucu güncel olunca bir gün içinde geri gelir.',
    estimatedReach: 'tahmini erişim',
    vsYourAvg: 'ortalamana göre',
    engagementRate: 'Etkileşim oranı',
    whatIf: 'Şunu yaparsan',
    addImage: 'Görsel ekle',
    addVideo: 'Video ekle',
    postAt: 'Paylaş: {when}',
    alreadyActive: 'var',
    basedOn: 'Takip edilen {n} gönderiye göre',
    holdoutCoverage: '%{n} test kapsamı',
    aiCheck: 'AI kontrolü',
    aiInScore: 'Skora dahil',
    checking: 'Bakılıyor...',
    ai_person: 'insan gibi',
    ai_some: 'biraz AI gibi',
    ai_like: 'AI gibi duruyor',
    replyCoach: '{m} gönderine {n} yanıt geldi. Sen de yanıtla, sohbet sürsün.',
    getReplyIdeas: 'Yanıt fikri al',
  },
};

/** What each signal means for the reader, instead of the algorithm's own name. */
const signals: Record<Locale, Record<SignalName, string>> = {
  en: {
    favorite: 'Likes',
    reply: 'Replies',
    retweet: 'Reposts',
    quote: 'Quotes',
    share: 'Shares',
    share_via_dm: 'DM shares',
    share_via_copy_link: 'Link copies',
    click: 'Link clicks',
    profile_click: 'Profile visits',
    follow_author: 'Follows',
    photo_expand: 'Image opens',
    vqv: 'Video views',
    dwell: 'Read to the end',
    cont_dwell_time: 'Reading time',
    cont_click_dwell_time: 'Time after a click',
    quoted_click: 'Quoted post clicks',
    quoted_vqv: 'Quoted video views',
    topic_consistency: 'Your usual topics',
    not_dwelled: 'Scrolled past',
    not_interested: 'Not interested',
    block_author: 'Blocks',
    mute_author: 'Mutes',
    report: 'Reports',
    ad_disclosure: 'Ad label',
    post_frequency: 'Too many posts',
  },
  tr: {
    favorite: 'Beğeni',
    reply: 'Yanıt',
    retweet: 'Repost',
    quote: 'Alıntı',
    share: 'Paylaşım',
    share_via_dm: 'DM ile paylaşım',
    share_via_copy_link: 'Link kopyalama',
    click: 'Link tıklaması',
    profile_click: 'Profil ziyareti',
    follow_author: 'Takip',
    photo_expand: 'Görseli açma',
    vqv: 'Video izlenmesi',
    dwell: 'Sonuna kadar okuma',
    cont_dwell_time: 'Okuma süresi',
    cont_click_dwell_time: 'Tıkladıktan sonra kalma',
    quoted_click: 'Alıntıya tıklama',
    quoted_vqv: 'Alıntıdaki video',
    topic_consistency: 'Kendi konuların',
    not_dwelled: 'Okumadan geçme',
    not_interested: 'İlgilenmeme',
    block_author: 'Engellenme',
    mute_author: 'Sessize alınma',
    report: 'Şikayet edilme',
    ad_disclosure: 'Reklam etiketi',
    post_frequency: 'Çok sık paylaşım',
  },
};

/** Tip texts keyed by the English text from the rules engine. A missing one stays English. */
export const tips: Record<Exclude<Locale, 'en'>, Record<string, string>> = {
  tr: {
    'Looks like a promo. Add #ad or "(sponsored)" — undisclosed ads tank reach on X.':
      // The engine only knows the English labels, so the tip has to name those.
      'Tanıtım gibi duruyor. #ad ya da "(sponsored)" ekle, belirtilmeyen reklam erişimi düşürür.',
    'Tone is hostile. Replace attacks with a critique of ideas to avoid block-triggering language.':
      'Dilin sert. Kişiyi değil fikri eleştir, engellenme riskin azalsın.',
    'Frame the link with a curiosity gap and a value promise to drive clicks.':
      'Linkte ne olduğunu merak ettir ve ne kazandıracağını söyle.',
    'Adding a link with a descriptive anchor is now a positive signal in X v4.':
      'Ne olduğunu anlatan bir link ekle, X artık bunu olumlu sayıyor.',
    'Promise concrete value behind the click or "Show more" expand.':
      'Tıklayınca ya da "Devamını göster" deyince ne bulacaklarını somut söyle.',
    'Add concrete numbers or a short list so time spent on the post keeps accumulating.':
      'Somut sayılar ya da kısa bir liste ekle ki gönderide daha uzun kalsınlar.',
    'Break the post with line gaps and land a takeaway on the last line so readers finish it.':
      'Araya satır boşluğu koy, asıl mesajı son satırda ver ki sonuna kadar okusunlar.',
    'Add an identifiable emotion or take a clear stance to drive likes.':
      'Belirgin bir duygu ya da net bir tavır göster.',
    'Signal continuity (series marker, daily cadence) so readers expect more from you.':
      'Devamının geleceğini belli et, örneğin bir seri numarasıyla.',
    'Repetition triggers mutes. Vary phrasing and reduce cadence-bragging.':
      'Tekrar sessize aldırır. Farklı cümleler kur, ne kadar sık paylaştığınla övünme.',
    'Reduce scroll-past risk: break up the wall of text, replace the generic opener, and pay off your hook.':
      'Geçip gitmesinler: uzun bloğu böl, klişe girişi değiştir, baştaki sözünün karşılığını ver.',
    'Add a takeaway or fix so readers don\'t mark this as "not interested".':
      'Okuyana bir sonuç ya da çözüm ver ki "ilgilenmiyorum" demesinler.',
    'Tease the image in text so readers tap to expand it.':
      'Metinde görseli merak ettir ki açıp baksınlar.',
    "You've posted a lot today. Each extra post gets less distribution — let this one breathe.":
      'Bugün çok paylaştın. Her yeni gönderi daha az kişiye gider, biraz ara ver.',
    'Add a specific achievement or credential so readers want to know who you are.':
      'Kim olduğunu merak ettirecek bir başarı ya da uzmanlık ekle.',
    'Take a confident position people can react to with their own commentary.':
      'Üstüne yorum yazılacak net bir görüş belirt.',
    'Frame the commentary so readers want to read the quoted post too.':
      'Yorumunu, alıntıladığın gönderiyi de merak ettirecek şekilde yaz.',
    'Reference a specific moment in the quoted video so readers press play.':
      'Alıntıladığın videodan belli bir anı anlat ki açıp izlesinler.',
    'Replies are the king signal. End with a question or take a stance.':
      'En güçlü sinyal yanıt. Bir soruyla bitir ya da açık bir taraf tut.',
    'Spam-shaped content. Remove repeated chars, mass tags, or solicitation patterns.':
      'Spam gibi duruyor. Tekrarlanan harfleri, toplu etiketleri ve satış kalıplarını çıkar.',
    'Tighten the message and make it quotable to drive retweets.':
      'Cümleyi kısalt, akılda kalan bir söz haline getir.',
    'Add a framework, list, or reference resource for save-and-share value.':
      'Saklamaya değer bir yöntem, liste ya da kaynak ekle.',
    'DM-shares are scored separately. Add insider framing or niche-targeted value.':
      'Birinin arkadaşına DM atacağı türden, belli bir gruba özel bir bilgi ver.',
    'Add a surprising data point or news-shaped framing to drive broadcast shares.':
      'Şaşırtan bir veri ya da haber değeri ekle.',
    'This post drifts from your usual topics. Microniches compound — stay on theme.':
      'Bu gönderi hep yazdığın konulardan uzak. Kendi alanında kalmak zamanla kazandırır.',
    'On-brand for your microniche — the topic graph will keep amplifying you.':
      'Tam senin konun, böyle devam et.',
    'Add a caption hook so the video starts a quality view.':
      'Videoyu açtıracak bir cümle ekle.',
    'Asking for replies outright ("comment below", "reply YES and I\'ll...") gets the post labeled as reply bait. X then ignores predicted replies and clicks. Ask a real question instead.':
      'Açıkça yanıt istemek ("yoruma yaz", "EVET yaz, göndereyim") etkileşim avcılığı sayılır ve X yanıtla tıklamayı hesaba katmaz. Gerçek bir soru sor.',
    'Asking for shares ("RT if", "share this", "send this to a friend") gets the post labeled as share bait. X then ignores predicted shares.':
      'Açıkça paylaşım istemek ("RT yap", "arkadaşına gönder") etkileşim avcılığı sayılır ve X paylaşımları hesaba katmaz.',
    'Asking for clicks ("click here", "link in bio") gets the post labeled as click bait. X then ignores predicted clicks and time spent after the click.':
      'Açıkça tıklama istemek ("buraya tıkla", "link bio\'da") tıklama tuzağı sayılır ve X tıklamaları hesaba katmaz.',
  },
};

function toLocale(tag: string | null | undefined): Locale | null {
  const base = tag?.toLowerCase().split(/[-_]/)[0] ?? '';
  return base in LOCALES ? (base as Locale) : null;
}

/** The user's choice, then the language X itself is shown in, then the browser's. */
function pickLocale(saved?: string): Locale {
  const page = document.documentElement;
  for (const tag of [saved, page.dataset.appLanguage ?? page.lang, ...navigator.languages]) {
    const locale = toLocale(tag);
    if (locale) return locale;
  }
  return 'en';
}

let current = pickLocale();

/** Follow the language chosen in the popup. Calls back when the panel has to redraw. */
export function watchLocale(onChange: () => void): () => void {
  const apply = (saved?: string) => {
    const next = pickLocale(saved);
    if (next === current) return;
    current = next;
    onChange();
  };
  const onStorage = (changes: { [key: string]: chrome.storage.StorageChange }, area: string) => {
    if (area === 'local' && changes.locale) apply(changes.locale.newValue as string | undefined);
  };
  try {
    chrome.storage.local.get('locale', (result) => apply(result.locale as string | undefined));
    chrome.storage.onChanged.addListener(onStorage);
  } catch { /* extension context */ }
  return () => {
    try { chrome.storage.onChanged.removeListener(onStorage); } catch { /* extension context */ }
  };
}

export function getLocale(): Locale {
  return current;
}

export function t(key: UiKey, vars: Record<string, string | number> = {}): string {
  return ui[current][key].replace(/\{(\w+)\}/g, (_, name) => String(vars[name] ?? ''));
}

export function signalName(signal: SignalName): string {
  return signals[current][signal];
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** Finds a time like "Tue, 6:00 PM" in an English sentence and writes it the way the panel language does. */
export function timeIn(english: string): string | null {
  const [, day, hour, minute = '0', half] = english.match(/\b(Sun|Mon|Tue|Wed|Thu|Fri|Sat),? (\d+)(?::(\d+))?\s(AM|PM)/) ?? [];
  if (!day) return null;
  const sunday = 1; // 1 January 2023
  return new Date(2023, 0, sunday + WEEKDAYS.indexOf(day), (Number(hour) % 12) + (half === 'PM' ? 12 : 0), Number(minute))
    .toLocaleString(current, { weekday: 'short', hour: 'numeric', minute: '2-digit' });
}

export function scenarioLabel({ id, label }: { id: string; label: string }): string {
  if (id === 'add-image') return t('addImage');
  if (id === 'add-video') return t('addVideo');
  const when = timeIn(label);
  return when ? t('postAt', { when }) : label;
}

export function tipText(english: string): string {
  return current === 'en' ? english : tips[current][english] ?? english;
}
