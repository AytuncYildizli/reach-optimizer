import type { PanelTexts } from './en';

export const zhCN: PanelTexts = {
  ui: {
    ready: '开始写帖子，分数会显示在这里。',
    readyLabel: 'ReachOS 已就绪',
    openPanel: 'ReachOS 分数 {n}，打开面板',
    scoreLabel: '分数 {n}，满分 100',
    hide: '隐藏',
    minimize: '最小化',
    close: '关闭',
    tier_critical: '先别发',
    tier_below_average: '低于平均水平',
    tier_good: '一般',
    tier_excellent: '不错',
    tier_perfect: '非常好',
    goodTimeNow: '现在是发帖的好时机',
    bestTime: '最佳时间：{when}',
    limitedScore: '用这种语言写，分数没那么准',
    limitedScoreWhy: '目前只能检查英文用词。',
    serverUnavailable: '连不上服务器，只显示本地分析',
    engagement: '互动',
    curiosity: '好奇心',
    dwell: '阅读时长',
    risk: '风险',
    noRisk: '无',
    trending: '热门：{name}',
    fixFirst: '先改这几点',
    upTo: '最多 +{n}',
    moreTips: '还有 {n} 条建议',
    fewerTips: '收起',
    noIssues: '没发现问题，很不错！',
    rewrite: '改写',
    rewriteAgain: '再改一次',
    writing: '正在写...',
    vsYours: '（与原文相比）',
    copy: '复制',
    copied: '已复制',
    alreadyStrong: '这条帖子已经很好了',
    alreadyStrongDetail: 'AI 没找到分数更高的写法。可以换换内容，或者加一个问题。',
    needKey: '要使用这个功能，请在扩展弹窗的 Settings 里填入你的 Anthropic API 密钥。',
    localSignedOut: '你电脑上的 AI 程序还没登录。在终端里打开它，登录后再试。',
    localNoAnswer: '你电脑上的 AI 程序没有回应。请在扩展弹窗的 Settings 里测试。',
    aiNoAnswer: 'Claude 没有给出可用的回答。请重试，或在扩展弹窗的 Settings 里测试密钥。',
    serverNoAnswer: '服务器没有回应。请重试，或在扩展弹窗的 Settings 里填入你自己的 Anthropic API 密钥。',
    firstReply: '写第一条回复',
    firstReplyHint: '先发帖，再把这段粘贴为第一条回复：',
    reachForecast: '触达预测',
    notYet: '暂无',
    uncalibratedDetail: '等预测在你自己的帖子上比按平时触达估算更准，这里就会显示数字。',
    outdatedDetail: '你的预测是按另一套评分规则算的。扩展和服务器都更新后，一天内会重新显示。',
    estimatedReach: '（预计触达量）',
    vsYourAvg: '（与你的平均水平相比）',
    engagementRate: '互动率',
    whatIf: '这样改会怎样？',
    addImage: '加一张图片',
    addVideo: '加一段视频',
    postAt: '{when} 发帖',
    alreadyActive: '已有',
    basedOn: '根据已跟踪的 {n} 条帖子',
    holdoutCoverage: '测试帖中有 {n}% 落在预测范围内',
    aiCheck: 'AI 检测',
    aiInScore: '已计入分数',
    checking: '检测中...',
    ai_person: '像真人写的',
    ai_some: '有点 AI 味',
    ai_like: '像 AI 写的',
    replyCoach: '{m} 条帖子共收到 {n} 条回复。回几句，接着聊吧。',
    getReplyIdeas: '看看怎么回',
  },
  signals: {
    favorite: '喜欢',
    reply: '回复',
    retweet: '转帖',
    quote: '引用',
    share: '分享',
    share_via_dm: '私信分享',
    share_via_copy_link: '复制链接',
    click: '链接点击',
    profile_click: '个人主页访问',
    follow_author: '新增关注者',
    photo_expand: '点开图片',
    vqv: '视频播放量',
    dwell: '读到最后',
    cont_dwell_time: '阅读时长',
    cont_click_dwell_time: '点击后停留时长',
    quoted_click: '点开引用的帖子',
    quoted_vqv: '引用视频的播放量',
    topic_consistency: '你常写的话题',
    not_dwelled: '直接划走',
    not_interested: '不感兴趣',
    block_author: '被屏蔽',
    mute_author: '被隐藏',
    report: '被举报',
    ad_disclosure: '广告标注',
    post_frequency: '发帖太多',
  },
  tips: {
    'Looks like a promo. Add #ad or "(sponsored)" — undisclosed ads tank reach on X.':
      '看起来像推广。加上 #ad 或 "(sponsored)"，在 X 上没标注的广告触达会大幅下降。',
    'Tone is hostile. Replace attacks with a critique of ideas to avoid block-triggering language.':
      '语气有攻击性。批评观点，别攻击人，这样不容易被屏蔽。',
    'Frame the link with a curiosity gap and a value promise to drive clicks.':
      '介绍链接时留点悬念，再说清点开能得到什么。',
    'Adding a link with a descriptive anchor is now a positive signal in X v4.':
      '加一个带说明文字的链接，现在 X 会把它算作加分项。',
    'Promise concrete value behind the click or "Show more" expand.':
      '说清楚点开链接或点“显示更多”后，读者具体能得到什么。',
    'Add concrete numbers or a short list so time spent on the post keeps accumulating.':
      '加几个具体数字，或列个简短的清单，让人多看一会儿。',
    'Break the post with line gaps and land a takeaway on the last line so readers finish it.':
      '用空行分段，把重点放在最后一行，让人读到底。',
    'Add an identifiable emotion or take a clear stance to drive likes.':
      '把情绪表达清楚，或者亮明立场。',
    'Signal continuity (series marker, daily cadence) so readers expect more from you.':
      '让人知道还有后续，比如标上系列编号，或注明每天更新。',
    'Repetition triggers mutes. Vary phrasing and reduce cadence-bragging.':
      '总发重复的内容，别人可能会隐藏你。换换说法，也少炫耀自己发得多勤。',
    'Reduce scroll-past risk: break up the wall of text, replace the generic opener, and pay off your hook.':
      '别让人直接划走：把长段落拆开，换掉老套的开头，开头吊起的胃口后面要有交代。',
    'Add a takeaway or fix so readers don\'t mark this as "not interested".':
      '给出结论或解决办法，免得别人点“不感兴趣”。',
    'Tease the image in text so readers tap to expand it.':
      '在配文里给图片留点悬念，让人想点开看。',
    "You've posted a lot today. Each extra post gets less distribution — let this one breathe.":
      '你今天已经发了不少。越往后发，看到的人越少，先缓一缓。',
    'Add a specific achievement or credential so readers want to know who you are.':
      '说说你取得过的具体成绩或资历，让人想了解你。',
    'Take a confident position people can react to with their own commentary.':
      '给出鲜明的观点，让人忍不住想评论。',
    'Frame the commentary so readers want to read the quoted post too.':
      '引用帖子时，写几句能勾起兴趣的评论，让人也想看看原帖。',
    'Reference a specific moment in the quoted video so readers press play.':
      '点出引用视频里的某个具体瞬间，让人想点播放。',
    'Replies are the king signal. End with a question or take a stance.':
      '回复的权重最高。用问题结尾，或者亮明立场。',
    'Spam-shaped content. Remove repeated chars, mass tags, or solicitation patterns.':
      '看起来像垃圾信息。删掉重复的字符、成串的标签和推销话术。',
    'Tighten the message and make it quotable to drive retweets.':
      '把话说得更精炼，写成让人想转发的金句。',
    'Add a framework, list, or reference resource for save-and-share value.':
      '加上值得收藏和分享的框架、清单或资料。',
    'DM-shares are scored separately. Add insider framing or niche-targeted value.':
      '私信分享会单独计分。用圈内视角来写，或提供对特定圈子特别有用的内容。',
    'Add a surprising data point or news-shaped framing to drive broadcast shares.':
      '加个出人意料的数据，或像写新闻一样突出看点。',
    'This post drifts from your usual topics. Microniches compound — stay on theme.':
      '这条偏离了你常写的话题。坚持一个细分领域，时间长了效果会越来越好。',
    'On-brand for your microniche — the topic graph will keep amplifying you.':
      '很贴合你常写的话题，X 会继续把你的帖子推给更多人。',
    'Add a caption hook so the video starts a quality view.':
      '加一句吸引人的配文，让人想点开视频。',
    'Asking for replies outright ("comment below", "reply YES and I\'ll...") gets the post labeled as reply bait. X then ignores predicted replies and clicks. Ask a real question instead.':
      '直接让人回复（“在下方评论”“回复 YES 我就发你”）会被 X 标为诱导互动，预计的回复和点击就不再计分。换成一个你真想知道答案的问题吧。',
    'Asking for shares ("RT if", "share this", "send this to a friend") gets the post labeled as share bait. X then ignores predicted shares.':
      '直接让人分享（“同意就转”“发给朋友”）会被 X 标为诱导互动，预计的分享就不再计分。',
    'Asking for clicks ("click here", "link in bio") gets the post labeled as click bait. X then ignores predicted clicks and time spent after the click.':
      '直接让人点击（“点这里”“链接在主页”）会被 X 标为诱导互动，预计的点击和点击后的停留时间就不再计分。',
  },
};
