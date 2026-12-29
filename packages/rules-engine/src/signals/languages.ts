import type { EngagementBaitKind } from '@reach/shared-types';

type Kind = 'insult' | 'directInsult' | 'opinion' | 'controversy' | EngagementBaitKind;

/**
 * Word lists for languages other than English. Every list runs on every post,
 * so a pattern must not match ordinary words of another language.
 * To add a language, add one entry to LEXICONS.
 */
interface Lexicon {
  normalize: (text: string) => string;
  patterns: Record<Kind, RegExp>;
}

/** Whole words only. \b does not know letters outside ASCII. */
function words(...patterns: string[]): RegExp {
  return new RegExp(String.raw`(?<![\p{L}\p{N}_])(?:${patterns.join('|')})(?![\p{L}\p{N}_])`, 'u');
}

const FOLD: Record<string, string> = { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u' };

// Lowercase ASCII, so "APTALSINIZ", "aptalsınız" and "aptalsiniz" are one spelling.
function foldTurkish(text: string): string {
  return text
    .normalize('NFC')
    .replace(/[İI]/g, 'i')
    .toLowerCase()
    // Folding would turn "şıktır" (it is stylish) into a swear word.
    .replace(/şıktır/g, 'şık')
    .replace(/[çğıöşü]/g, (c) => FOLD[c]!)
    .replace(/[‘’]/g, "'")
    .replace(/[^\S\n]+/g, ' ');
}

// Only listed suffixes match: "aptalsınız" does, "aptallık" and "aptalca" do not.
const TR_INSULT = '(?:aptal|ahmak|geri ?zekali|beyinsiz|serefsiz|haysiyetsiz|embesil|dangalak|yavsak|orospu cocu(?:k|gu))';
const TR_YOU = '(?:sin|siniz|sun|sunuz)';
const TR_PERSON = '(?:l[ae]r)?(?:i|a|e|in|dir|sin|siniz|sun|sunuz|d[ae]n)?';
// Insults only when said to someone: "mal" alone is goods, "ezik" alone is bruised.
const TR_INSULT_TO_YOU = '(?:mal|ezik|pislik|zavalli)';

// Imperatives only: "yaz", "yazın", "yazınız", never "yazdım" or "yazmak".
const TR_WRITE = '(?:yaz|birak|at)(?:in|iniz|abilirsiniz)?';
// A bare "at" is also English ("we repost at night"), so it has to end the clause.
const TR_DO = String.raw`(?:yap(?:in|iniz|abilirsiniz)?|at(?:in|iniz|abilirsiniz)|at(?= ?(?:$|[^\p{L}\p{N}\s'"-])| ve ))`;
const TR_RT = '(?:rt|retweet|retwit|repost)';
const TR_WORD = String.raw`(?:["']?[^\s.!?]{1,20}["']? )?`;

const LEXICONS: Record<string, Lexicon> = {
  tr: {
    normalize: foldTurkish,
    patterns: {
      insult: words(
        TR_INSULT + TR_PERSON,
        // "salak" is a fruit in Indonesian, so the bare word needs a Turkish neighbour.
        `salak(?:lar(?:i|a|in)?|${TR_YOU})`,
        '(?:tam |cok |ne |bir |sen )salak',
        'salak (?:misin|misiniz|herif|gibi)',
        TR_INSULT_TO_YOU + TR_YOU,
        '(?:herkes|hepsi|sen|siz|hepiniz) (?:cok |tam |bir )?zavalli',
        String.raw`zavalli(?= ?(?:[.!,]|$))`,
        'cene(?:ni|nizi) kapa(?:t|tin|yin)?',
        'kapa(?:t|tin|yin)? cene(?:ni|nizi)',
        'kes sesini',
        'sesini kes',
        'siktir(?:in)?',
        'amk',
        'amina koy(?:ayim|im|dugum)',
      ),
      directInsult: words(
        `(?:${TR_INSULT}|salak|${TR_INSULT_TO_YOU})${TR_YOU}`,
        `(?:sen|siz|hepiniz) (?:tam |cok |bir |ne )*${TR_INSULT}`,
      ),
      opinion: words(
        'bence',
          'bana kalirsa',
        'bana sorarsan(?:iz)?',
        'kanimca',
        'kanaatimce',
        'fikrimce',
        '(?:benim|sahsi|kisisel|nacizane) (?:fikrim|gorusum|dusuncem)',
        '(?:oldugunu|gerektigini) dusunuyorum',
        'populer olmayan (?:gorus|fikir|dusunce)',
        'kimse (?:bunu |bunlari )?konusmuyor',
        'kimsenin konusmadigi',
        'fikrimi degistir(?:in)?',
        'aci gercek',
      ),
      controversy: words(
        'katilmiyorum',
        'abartiliyor',
        '(?:fazla|gereksiz|asiri) abartil(?:mis|an)',
        'degeri bilinmiyor',
        'hakki verilmiyor',
        'tartismali (?:bir )?(?:gorus|fikir|konu)',
        'yaniliyorsun(?:uz)?',
      ),
      promotes_replies: words(
        `yorum ${TR_WRITE}`,
        'yorum yap(?:in|iniz|abilirsiniz)?',
        `yorum(?:a|lara) ${TR_WORD}${TR_WRITE}`,
        // Without -ya, "aşağı katta yazın" means summer.
        'asagi yaz(?:in|iniz|abilirsiniz)?',
        `asagiya ${TR_WORD}yaz(?:in|iniz|abilirsiniz)?`,
        '(?:arkadasini|arkadasinizi|arkadaslarini|arkadaslarinizi|birini) etiketle(?:yin|yiniz)?',
      ),
      promotes_shares: words(
        `${TR_RT} ${TR_DO}`,
        `${TR_RT}'?l[ae](?:yin|yiniz)?`,
        `(?:lutfen|katiliyorsan(?:iz)?|katilan(?:lar)?) ${TR_RT}`,
        '(?:bunu|bu (?:gonderiyi|paylasimi|tweeti|twiti)) (?:herkesle |her yerde )?paylas(?:in|iniz)?',
        'herkesle paylas(?:in|iniz)?',
        'paylas(?:in)? ki herkes',
        'arkadasina gonder(?:in)?',
      ),
      promotes_clicks: words(
        '(?:buraya|linke|linkime|baglantiya) tikla(?:yin|yiniz)?',
        "link (?:bio|biyo|profil)(?:'?i?m)?'?d[ae]",
        "(?:bio|biyo|profil)(?:'?i?m)?'?d[ae]ki link",
      ),
    },
  },
};

export function hasListedWords(text: string, kind: Kind): boolean {
  return Object.values(LEXICONS).some((l) => l.patterns[kind].test(l.normalize(text)));
}
