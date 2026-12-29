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
      "Drafts you type in the X composer are scored on your device.",
      "Your settings: panel language and, if you add one, your Anthropic API key.",
      "The number of posts you published each day, used by the posting-frequency check.",
      "Posts you choose to import from an X analytics CSV or type in yourself: text, post ID, date and counts such as views, likes, replies, reposts and bookmarks. They are used only to tune your score and forecast your reach, on your device.",
      "The weights and forecast model learned from those posts."
    ]
  ],
  [
    "Data sent to others",
    [
      "Only if you add your own Anthropic API key: the text of your drafts is sent directly from your browser to Anthropic (api.anthropic.com) for AI features, including the automatic AI check while you write. Anthropic processes it under your agreement with them, which may involve processing outside your country. Imported posts are not sent.",
      "The extension sends nothing to a ReachOS server.",
      "We do not sell data and use no analytics, telemetry or advertising tracking."
    ]
  ],
  [
    "Retention and deletion",
    [
      "Data stays in your browser until you delete it. Up to the newest 1,000 imported posts are kept.",
      "To delete imported posts and everything learned from them, open the extension, go to My Posts and choose Delete all posts.",
      "To remove your key and settings, choose Reset all settings under Settings.",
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
      "Our website is hosted on Vercel, which processes standard technical request data such as IP addresses to serve it. The optional public scoring endpoint does not store the text it receives."
    ]
  ]
];

const text = { color: '#b0b3b8', lineHeight: 1.8 };

export default function PrivacyPage() {
  return (
    <div style={{ maxWidth: 700, margin: '0 auto', padding: '40px 20px', color: '#e7e9ea', background: '#000', minHeight: '100vh', fontFamily: '-apple-system, system-ui, sans-serif' }}>
      <h1 style={{ fontSize: 28, marginBottom: 8 }}>Privacy Policy</h1>
      <p style={{ color: '#71767b', marginBottom: 32 }}>ReachOS — Open-source Reach Optimizer. Last updated: December 29, 2026.</p>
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
