export const metadata = { title: 'ReachOS Privacy Policy' };

const SECTIONS: [string, string[]][] = [
  [
    "Who is responsible",
    [
      "ReachOS is maintained by Aytunc Yildizli. The extension has no account and no sign-in. We do not receive or store your posts, analytics or X account data on our servers."
    ]
  ],
  [
    "Data kept on your device",
    [
      "Drafts you type in the X composer and posts on your timeline are scored on your device. The extension reads the current X page to find your drafts, score timeline posts and recognize when you publish your own post. Drafts are not saved by the extension.",
      "Your settings: panel language and, if you add one, your Anthropic API key. To choose the panel language automatically, the extension reads the language of X and your browser's language preferences.",
      "The number of posts you published each day (UTC), used by the posting-frequency check. Daily counts remain until you remove the extension.",
      "Posts you choose to import from an X analytics CSV or type in yourself: text, post ID, date, import time, detected language and counts such as views, likes, replies, reposts, quotes and bookmarks. They are used only to tune your score and forecast your reach, on your device.",
      "The weights and forecast model learned from those posts."
    ]
  ],
  [
    "Data sent to others",
    [
      "Only if you add your own Anthropic API key: the key and the text of your drafts are sent directly from your browser to Anthropic (api.anthropic.com) for AI features. With a saved key, drafts of 10 or more characters are checked automatically after you pause typing. Rewrites and self-replies are sent when you request them, and Test Key sends a short test message. Anthropic processes this under your agreement with them, which may involve processing outside your country. Imported posts and timeline posts are not sent.",
      "Only if you choose Claude Code or Codex on your computer: drafts you run AI features on go to the local helper and from there to Anthropic or OpenAI under your own account. ReachOS never sees your sign-in.",
      "The extension sends nothing to a ReachOS server.",
      "We do not sell data and use no analytics, telemetry or advertising tracking.",
      "The use of information received by ReachOS adheres to the Chrome Web Store User Data Policy, including the Limited Use requirements. ReachOS uses this information only to score, improve and forecast posts on X."
    ]
  ],
  [
    "Retention and deletion",
    [
      "Settings, imported posts and learned results are stored in Chrome's local extension storage and are not synced by ReachOS. Up to the newest 1,000 imported posts are kept; older ones are removed when you add more.",
      "To delete imported posts and everything learned from them, open the extension, go to My Posts and choose Delete all posts.",
      "To remove your key and reset the panel language, choose Reset all settings under Settings. Removing the key stops AI requests. Resetting settings does not delete imported posts or daily post counts.",
      "Removing the extension from Chrome deletes all of its data."
    ]
  ],
  [
    "Your rights",
    [
      "Because this data stays on your device, you can see, change and delete it yourself at any time. You can use scoring without importing anything and without an API key.",
      "For questions about your rights under KVKK (Law No. 6698) or other data protection laws, contact us through the link below."
    ]
  ],
  [
    "Website",
    [
      "Our website is hosted on Vercel, which processes standard technical request data such as IP addresses to serve it. The optional public scoring endpoint does not store the text it receives and temporarily keeps the caller's IP address in memory to limit requests."
    ]
  ]
];

const text = { color: '#b0b3b8', lineHeight: 1.8 };

export default function PrivacyPage() {
  return (
    <div style={{ maxWidth: 700, margin: '0 auto', padding: '40px 20px', color: '#e7e9ea', background: '#000', minHeight: '100vh', fontFamily: '-apple-system, system-ui, sans-serif' }}>
      <h1 style={{ fontSize: 28, marginBottom: 8 }}>Privacy Policy</h1>
      <p style={{ color: '#71767b', marginBottom: 32 }}>ReachOS — Open-source Reach Optimizer. Last updated: December 30, 2026.</p>
      {SECTIONS.map(([title, items]) => (
        <section key={title}>
          <h2 style={{ fontSize: 20, marginTop: 24 }}>{title}</h2>
          {items.length === 1 ? <p style={text}>{items[0]}</p> : <ul style={text}>{items.map((item) => <li key={item}>{item}</li>)}</ul>}
        </section>
      ))}
      <h2 style={{ fontSize: 20, marginTop: 24 }}>Contact</h2>
      <p style={text}>Questions? Open an issue on <a href="https://github.com/AytuncYildizli/reach-optimizer" style={{ color: '#1d9bf0' }}>GitHub</a>.</p>
    </div>
  );
}
