import type { PanelTexts } from './en';

export const ja: PanelTexts = {
  ui: {
    ready: 'ポストを書き始めると、ここにスコアが出ます。',
    readyLabel: 'ReachOSの準備ができました',
    openPanel: 'ReachOSスコア {n}。パネルを開く',
    scoreLabel: '100点中{n}点',
    hide: '非表示にする',
    minimize: '最小化',
    close: '閉じる',
    tier_critical: 'ポストは見送りましょう',
    tier_below_average: '平均より低め',
    tier_good: '平均的',
    tier_excellent: '良い',
    tier_perfect: 'とても良い',
    goodTimeNow: '今はポストするのにいい時間です',
    bestTime: '一番おすすめの時間：{when}',
    limitedScore: 'この言語では精度が下がります',
    limitedScoreWhy: '単語のチェックは、今のところ英語にしか対応していません。',
    serverUnavailable: 'サーバーにつながらないため、端末での分析だけを表示しています',
    engagement: '反応',
    curiosity: '興味',
    dwell: '閲覧時間',
    risk: 'リスク',
    noRisk: 'なし',
    trending: 'トレンド: {name}',
    fixFirst: 'まずここを直す',
    upTo: '最大 +{n}',
    moreTips: 'ヒントをあと{n}件見る',
    fewerTips: '表示を減らす',
    noIssues: '問題なし、いい感じです！',
    rewrite: '書き直す',
    rewriteAgain: 'もう一度書き直す',
    writing: '作成中...',
    vsYours: '（元の文と比較）',
    copy: 'コピー',
    copied: 'コピーしました',
    alreadyStrong: 'このポストはもう十分に良いです',
    alreadyStrongDetail: 'AIでは、今よりスコアが上がる案が見つかりませんでした。内容を変えるか、質問を加えてみてください。',
    needKey: '使うには、拡張機能のポップアップの「Settings」でAnthropicのAPIキーを入力してください。',
    localSignedOut: 'パソコンのAIプログラムにログインしていません。ターミナルで開いてログインしてから、もう一度試してください。',
    localNoAnswer: 'パソコンのAIプログラムから回答がありませんでした。拡張機能のポップアップの「Settings」でテストしてください。',
    aiNoAnswer: 'Claudeから有効な回答が得られませんでした。もう一度試すか、拡張機能のポップアップの「Settings」でAPIキーをテストしてください。',
    serverNoAnswer: 'サーバーから回答がありませんでした。もう一度試すか、拡張機能のポップアップの「Settings」で自分のAnthropic APIキーを入力してください。',
    firstReply: '最初の返信を書く',
    firstReplyHint: '本文をポストしたら、最初の返信にこれを貼り付けてください：',
    reachForecast: 'リーチ予測',
    notYet: 'まだありません',
    uncalibratedDetail: '自分のポストで、普段のリーチを目安にするより予測のほうが当たるようになると、ここに数字が出ます。',
    outdatedDetail: '今の予測は別の採点ルールで作られたものです。拡張機能とサーバーの両方が最新になると、1日以内に再び表示されます。',
    estimatedReach: '予測リーチ',
    vsYourAvg: '（普段の平均と比較）',
    engagementRate: 'エンゲージメント率',
    whatIf: 'もしこうしたら',
    addImage: '画像を付ける',
    addVideo: '動画を付ける',
    postAt: '{when}にポスト',
    alreadyActive: '済み',
    basedOn: '計測したポスト{n}件をもとに',
    holdoutCoverage: 'テストで予測範囲に入った割合：{n}%',
    aiCheck: 'AIチェック',
    aiInScore: 'スコアに含まれています',
    checking: '確認中...',
    ai_person: '人が書いたように見える',
    ai_some: '少しAIっぽい',
    ai_like: 'AIっぽい',
    replyCoach: '{m}件のポストに{n}件の返信が来ています。返信して会話を続けましょう。',
    getReplyIdeas: '返信のアイデアを見る',
  },
  signals: {
    favorite: 'いいね',
    reply: '返信',
    retweet: 'リポスト',
    quote: '引用',
    share: '共有',
    share_via_dm: 'DMでの共有',
    share_via_copy_link: 'リンクのコピー',
    click: 'リンクのクリック',
    profile_click: 'プロフィールの閲覧',
    follow_author: 'フォロー',
    photo_expand: '画像の拡大',
    vqv: '動画の再生',
    dwell: '最後まで読まれる',
    cont_dwell_time: '閲覧時間',
    cont_click_dwell_time: 'クリック後の滞在時間',
    quoted_click: '引用元ポストのクリック',
    quoted_vqv: '引用した動画の再生',
    topic_consistency: 'いつもの話題',
    not_dwelled: '読み飛ばし',
    not_interested: '興味がない',
    block_author: 'ブロック',
    mute_author: 'ミュート',
    report: '報告',
    ad_disclosure: '広告表記',
    post_frequency: 'ポストのしすぎ',
  },
  tips: {
    'Looks like a promo. Add #ad or "(sponsored)" — undisclosed ads tank reach on X.':
      '宣伝に見えます。#ad か「(sponsored)」を付けましょう。広告だと明記しないと、Xではリーチが大きく落ちます。',
    'Tone is hostile. Replace attacks with a critique of ideas to avoid block-triggering language.':
      '口調が攻撃的です。人ではなく考えを批判すると、ブロックされにくくなります。',
    'Frame the link with a curiosity gap and a value promise to drive clicks.':
      'リンク先が気になる書き方をして、開くと何が得られるかを伝えましょう。',
    'Adding a link with a descriptive anchor is now a positive signal in X v4.':
      'リンク先の内容がわかる言葉を添えてリンクを載せましょう。今のXではプラスに働きます。',
    'Promise concrete value behind the click or "Show more" expand.':
      'クリックしたり「さらに表示」を押したりすると何が得られるのか、具体的に伝えましょう。',
    'Add concrete numbers or a short list so time spent on the post keeps accumulating.':
      '具体的な数字か短いリストを入れると、長く読んでもらえます。',
    'Break the post with line gaps and land a takeaway on the last line so readers finish it.':
      '空行で段落を分け、最後の行に要点を置くと、最後まで読んでもらいやすくなります。',
    'Add an identifiable emotion or take a clear stance to drive likes.':
      '気持ちをはっきり出すか、自分の立場を明確にしましょう。',
    'Signal continuity (series marker, daily cadence) so readers expect more from you.':
      '「その3」や「毎日更新」など、続きがあるとわかる言葉を入れましょう。',
    'Repetition triggers mutes. Vary phrasing and reduce cadence-bragging.':
      '同じことばかり書くと、ミュートされがちです。言い回しを変えて、投稿頻度のアピールは控えめにしましょう。',
    'Reduce scroll-past risk: break up the wall of text, replace the generic opener, and pay off your hook.':
      '読み飛ばされないように、段落を分けて、ありきたりな書き出しを変え、冒頭で持たせた期待にしっかり応えましょう。',
    'Add a takeaway or fix so readers don\'t mark this as "not interested".':
      '「興味がない」を選ばれないように、役立つヒントや解決策を入れましょう。',
    'Tease the image in text so readers tap to expand it.':
      '画像が気になる一言を本文に入れると、開いてもらえます。',
    "You've posted a lot today. Each extra post gets less distribution — let this one breathe.":
      '今日はもうたくさんポストしています。増やすほど1件あたりのリーチが減るので、少し間を空けましょう。',
    'Add a specific achievement or credential so readers want to know who you are.':
      '実績や肩書きを具体的に書くと、どんな人だろうと興味を持ってもらえます。',
    'Take a confident position people can react to with their own commentary.':
      '読んだ人が意見を言いたくなるような、はっきりした主張を書きましょう。',
    'Frame the commentary so readers want to read the quoted post too.':
      '引用元のポストも読みたくなるようなコメントにしましょう。',
    'Reference a specific moment in the quoted video so readers press play.':
      '引用した動画の具体的な場面に触れると、再生してもらえます。',
    'Replies are the king signal. End with a question or take a stance.':
      'いちばん効くのは返信です。最後に質問を入れるか、自分の立場をはっきり示しましょう。',
    'Spam-shaped content. Remove repeated chars, mass tags, or solicitation patterns.':
      'スパムに見えます。同じ文字の繰り返し、大量のタグ付け、勧誘の決まり文句は削りましょう。',
    'Tighten the message and make it quotable to drive retweets.':
      '要点を絞って、そのまま広めたくなる一言にしましょう。',
    'Add a framework, list, or reference resource for save-and-share value.':
      '保存・共有したくなるフレームワークやリスト、参考資料を入れましょう。',
    'DM-shares are scored separately. Add insider framing or niche-targeted value.':
      'DMでの共有は別枠で評価されます。仲間内で通じる話や、特定の人に役立つ情報を入れましょう。',
    'Add a surprising data point or news-shaped framing to drive broadcast shares.':
      '意外なデータを入れるか、ニュース風に伝えましょう。',
    'This post drifts from your usual topics. Microniches compound — stay on theme.':
      'いつもの話題から離れています。テーマを絞って続けるほど、だんだん効果が出ます。',
    'On-brand for your microniche — the topic graph will keep amplifying you.':
      'いつもの話題にぴったりです。Xがこれからもポストを広めてくれます。',
    'Add a caption hook so the video starts a quality view.':
      '動画を見たくなる一言を添えましょう。',
    'Asking for replies outright ("comment below", "reply YES and I\'ll...") gets the post labeled as reply bait. X then ignores predicted replies and clicks. Ask a real question instead.':
      '「コメントして」「YESと返信したら送ります」のように返信を直接お願いすると釣り投稿と見なされ、Xは返信とクリックの予測を無視します。本当に聞きたいことを質問しましょう。',
    'Asking for shares ("RT if", "share this", "send this to a friend") gets the post labeled as share bait. X then ignores predicted shares.':
      '「〜ならリポスト」「友だちに送って」のように共有を直接お願いすると釣り投稿と見なされ、Xは共有の予測を無視します。',
    'Asking for clicks ("click here", "link in bio") gets the post labeled as click bait. X then ignores predicted clicks and time spent after the click.':
      '「ここをクリック」「リンクはプロフィールに」のようにクリックを直接お願いすると釣り投稿と見なされ、Xはクリックとその後の滞在時間の予測を無視します。',
  },
};
