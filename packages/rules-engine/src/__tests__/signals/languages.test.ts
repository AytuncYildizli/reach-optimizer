import { describe, expect, it } from 'vitest';
import { ScoreEngine } from '../../engine';
import { aggressiveTone, adHominem, endsWithQuestion, hasControversyMarker, hasOpinionMarker, wordCount } from '../../signals/_helpers';
import { detectEngagementBait } from '../../signals/engagement-bait';

const engine = new ScoreEngine();
const evaluate = (text: string) =>
  engine.evaluate({ text, platform: 'x', isThread: false, hasMedia: false });

describe('Turkish', () => {
  it('warns about the insult from #51', () => {
    const tr = evaluate('Buna katılan herkes zavallı. Kapayın çenenizi, hepiniz aptalsınız.');
    expect(tr.signalScores.block_author.firedRules).toEqual(['ad_hominem', 'aggressive_tone']);
    expect(tr.suggestions).toContainEqual(expect.objectContaining({ signal: 'block_author', severity: 'warning' }));
  });

  it('warns about asking for comments', () => {
    const result = evaluate('İstiyorsan aşağıya yorum yaz');
    expect(result.signalScores.reply.excludedBy).toBe('promotes_replies');
    expect(result.suggestions).toContainEqual(expect.objectContaining({ signal: 'reply', severity: 'warning' }));
  });

  it.each([
    'HEPİNİZ APTALSINIZ',
    'hepiniz aptalsiniz',
    'Bu adam tam bir salak',
    'ŞEREFSİZ herif',
    'Kapa çeneni',
    'Çenenizi kapatın',
    'geri zekalı mısın',
    'Siktir git',
  ])('flags the insult in %j', (text) => expect(aggressiveTone(text)).toBe(true));

  it.each(['Sen salaksın', 'Hepiniz aptalsınız', 'Tam bir eziksin'])('flags %j as aimed at the reader', (text) =>
    expect(adHominem(text)).toBe(true));

  it.each([
    'Yapay zekâ ve aptallık üzerine bir kitap okudum.',
    'Aptalca bir hata yaptım, özür dilerim.',
    'Depodaki mal yarın geliyor.',
    'Zavallı kedi yağmurda kalmış.',
    'Ezilmiş domates ve ezik patates.',
    'Bu ceket gerçekten şıktır.',
    'Salatalık ve salça aldım.',
    'Amcam yarın geliyor.',
    'O mal chegou tarde hoje.',
    'Saya suka makan buah salak.',
  ])('finds no insult in %j', (text) => expect(aggressiveTone(text)).toBe(false));

  it.each([
    ['Yorum yaz, linki göndereyim', 'promotes_replies'],
    ['Yorumlara "PDF" yazın', 'promotes_replies'],
    ['Bunu duyması gereken bir arkadaşını etiketle', 'promotes_replies'],
    ['Katılıyorsan RT yap', 'promotes_shares'],
    ['Beğen ve RT at', 'promotes_shares'],
    ['RT at, beğen', 'promotes_shares'],
    ['RT at 🔁', 'promotes_shares'],
    ['Aşağıya adınızı yazın', 'promotes_replies'],
    ["Lütfen RT'leyin", 'promotes_shares'],
    ['Bu gönderiyi herkesle paylaşın', 'promotes_shares'],
    ['Detaylar için buraya tıklayın', 'promotes_clicks'],
    ["Link bio'da", 'promotes_clicks'],
    ['Link profilimde', 'promotes_clicks'],
  ])('flags %j as %s', (text, kind) => expect(detectEngagementBait(text)).toEqual([kind]));

  it.each([
    'Dün o gönderiye yorum yazdım.',
    'Yorum yapmak istemiyorum.',
    'Kimse bu haberi RT yapmadı.',
    'Yazın Antalya çok sıcak.',
    'Kutuyu aşağıya attım.',
    'Aşağı katta yazın oturuyoruz.',
    'Most people retweet at lunchtime.',
    'We usually repost at night.',
    'Yeni şarkıyı çok beğendim.',
    'Bu konudaki fikrin ne?',
    'We shipped the report. Details: https://example.com/yorum-yaz',
  ])('finds no bait in %j', (text) => expect(detectEngagementBait(text)).toEqual([]));

  it.each(['Bence bu en iyi sürüm.', 'BENCE haklısın', 'Bunun yanlış olduğunu düşünüyorum.', 'Naçizane fikrim bu.'])(
    'reads an opinion in %j', (text) => expect(hasOpinionMarker(text)).toBe(true));

  it('reads disagreement', () => {
    expect(hasControversyMarker('Bu görüşe katılmıyorum.')).toBe(true);
    expect(hasControversyMarker('Bu araç fazla abartılıyor.')).toBe(true);
  });

  it.each(['Toplantı yarın saat üçte.', 'Bu iş bana göre değil.', 'Ben Ceyda ile geldim.'])(
    'finds no opinion in %j', (text) => {
      expect(hasOpinionMarker(text)).toBe(false);
      expect(hasControversyMarker(text)).toBe(false);
    });
});

describe('languages without spaces', () => {
  it.each(['你每天用哪个编辑器？', '毎日どのエディタを使っていますか？', '「本当に？」', 'どれにする？！'])(
    'reads %j as a question', (text) => {
      expect(endsWithQuestion(text)).toBe(true);
      expect(evaluate(text).signalScores.reply.firedRules).toContain('ends_with_question');
    });

  it('does not take a question in the middle for a closing one', () => {
    expect(endsWithQuestion('为什么？因为下雨了。')).toBe(false);
  });

  it('counts words inside unspaced text', () => {
    expect(wordCount('今天天气很好，我们去公园散步。')).toBeGreaterThan(4);
    expect(wordCount('今日は天気がいいので公園に行きます')).toBeGreaterThan(4);
    expect(wordCount('วันนี้อากาศดีมาก')).toBeGreaterThan(2);
    expect(wordCount('I use 茶 every day')).toBe(5);
    expect(wordCount('  plain   English text ')).toBe(3);
    expect(wordCount('')).toBe(0);
  });

  it('measures length the way X does', () => {
    const zh = '我们上个月把整个后端迁移到了三台普通的服务器上，账单下降了很多，团队也没有再被半夜叫醒。';
    expect(zh.length).toBeLessThan(80);
    expect(evaluate(zh).signalScores.dwell.firedRules).toContain('optimal_length');
  });
});
