import type { SignalName } from '@reach/shared-types';

const ui = {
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
  localSignedOut: 'The AI program on your computer is not signed in. Open it in a terminal, sign in, then try again.',
  localNoAnswer: 'The AI program on your computer did not answer. Test it in the extension popup, under Settings.',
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

export type UiKey = keyof typeof ui;

/** Everything the panel says in one language. */
export interface PanelTexts {
  ui: Record<UiKey, string>;
  /** What each signal means for the reader, instead of the algorithm's own name. */
  signals: Record<SignalName, string>;
  /** Tip texts by the English text from the rules engine. A missing one stays English. */
  tips: Record<string, string>;
}

export const en: PanelTexts = {
  ui,
  signals: {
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
  tips: {},
};
