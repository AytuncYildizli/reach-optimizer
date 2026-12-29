import type { PanelTexts } from './en';

export const id: PanelTexts = {
  ui: {
    ready: 'Mulai menulis, skormu akan muncul di sini.',
    readyLabel: 'ReachOS siap',
    openPanel: 'Skor ReachOS {n}. Buka panel',
    scoreLabel: 'Skor {n} dari 100',
    hide: 'Sembunyikan',
    minimize: 'Perkecil',
    close: 'Tutup',
    tier_critical: 'Jangan diposting dulu',
    tier_below_average: 'Di bawah rata-rata',
    tier_good: 'Rata-rata',
    tier_excellent: 'Bagus',
    tier_perfect: 'Luar biasa',
    goodTimeNow: 'Sekarang waktu yang pas untuk posting',
    bestTime: 'Waktu terbaik: {when}',
    limitedScore: 'Kurang akurat untuk bahasa ini',
    limitedScoreWhy: 'Untuk sekarang, pengecekan kata hanya mendukung bahasa Inggris.',
    serverUnavailable: 'Server tidak bisa dihubungi. Hanya analisis lokal yang ditampilkan.',
    engagement: 'Interaksi',
    curiosity: 'Penasaran',
    dwell: 'Lama baca',
    risk: 'Risiko',
    noRisk: 'Aman',
    trending: 'Sedang tren: {name}',
    fixFirst: 'Perbaiki ini dulu',
    upTo: 'hingga +{n}',
    moreTips: '{n} tips lagi',
    fewerTips: 'Tampilkan lebih sedikit',
    noIssues: 'Tidak ada masalah, sudah bagus!',
    rewrite: 'Tulis ulang',
    rewriteAgain: 'Tulis ulang lagi',
    writing: 'Menulis...',
    vsYours: 'dibanding versimu',
    copy: 'Salin',
    copied: 'Tersalin',
    alreadyStrong: 'Postinganmu sudah bagus',
    alreadyStrongDetail: 'AI tidak menemukan versi dengan skor lebih tinggi. Coba ubah isinya atau tambahkan pertanyaan.',
    needKey: 'Untuk memakai fitur ini, masukkan kunci API Anthropic di tab Settings pada pop-up ekstensi.',
    localSignedOut: 'Program AI di komputermu belum login. Buka di terminal, login, lalu coba lagi.',
    localNoAnswer: 'Program AI di komputermu tidak menjawab. Uji di tab Settings pada pop-up ekstensi.',
    aiNoAnswer: 'Claude tidak memberi jawaban yang bisa dipakai. Coba lagi, atau uji kunci API-mu di tab Settings pada pop-up ekstensi.',
    serverNoAnswer: 'Server tidak menjawab. Coba lagi, atau masukkan kunci API Anthropic-mu sendiri di tab Settings pada pop-up ekstensi.',
    firstReply: 'Balasan pertama',
    firstReplyHint: 'Posting dulu, lalu tempel ini sebagai balasan pertama:',
    reachForecast: 'Perkiraan jangkauan',
    notYet: 'Belum ada',
    uncalibratedDetail: 'Angka akan muncul di sini kalau perkiraan untuk postinganmu lebih akurat daripada perkiraan dari jangkauanmu yang biasa.',
    outdatedDetail: 'Perkiraanmu dibuat dengan aturan skor yang lain. Perkiraannya muncul lagi dalam sehari setelah ekstensi dan server sama-sama diperbarui.',
    estimatedReach: 'perkiraan jangkauan',
    vsYourAvg: 'dibanding rata-ratamu',
    engagementRate: 'Tingkat interaksi',
    whatIf: 'Bagaimana kalau',
    addImage: 'Tambah gambar',
    addVideo: 'Tambah video',
    postAt: 'Posting {when}',
    alreadyActive: 'sudah ada',
    basedOn: 'Berdasarkan {n} postingan yang dipantau',
    holdoutCoverage: 'tepat di {n}% postingan uji',
    aiCheck: 'Cek AI',
    aiInScore: 'Sudah masuk skor',
    checking: 'Mengecek...',
    ai_person: 'seperti tulisan manusia',
    ai_some: 'ada beberapa ciri tulisan AI',
    ai_like: 'seperti tulisan AI',
    replyCoach: '{n} balasan di {m} postingan. Balas balik supaya obrolannya berlanjut.',
    getReplyIdeas: 'Ide balasan',
  },
  signals: {
    favorite: 'Suka',
    reply: 'Balasan',
    retweet: 'Repost',
    quote: 'Kutipan',
    share: 'Dibagikan',
    share_via_dm: 'Dikirim lewat DM',
    share_via_copy_link: 'Link disalin',
    click: 'Klik link',
    profile_click: 'Kunjungan profil',
    follow_author: 'Pengikut baru',
    photo_expand: 'Gambar dibuka',
    vqv: 'Video ditonton',
    dwell: 'Dibaca sampai habis',
    cont_dwell_time: 'Lama dibaca',
    cont_click_dwell_time: 'Waktu setelah klik',
    quoted_click: 'Klik postingan yang dikutip',
    quoted_vqv: 'Video di kutipan ditonton',
    topic_consistency: 'Topik yang biasa kamu bahas',
    not_dwelled: 'Dilewati begitu saja',
    not_interested: 'Tidak tertarik',
    block_author: 'Diblokir',
    mute_author: 'Dibisukan',
    report: 'Dilaporkan',
    ad_disclosure: 'Label iklan',
    post_frequency: 'Terlalu sering posting',
  },
  tips: {
    'Looks like a promo. Add #ad or "(sponsored)" — undisclosed ads tank reach on X.':
      'Kelihatannya ini promosi. Tambahkan #ad atau "(sponsored)": di X, jangkauan iklan tanpa label turun drastis.',
    'Tone is hostile. Replace attacks with a critique of ideas to avoid block-triggering language.':
      'Nadanya kasar. Kritik idenya, bukan orangnya, supaya tidak diblokir.',
    'Frame the link with a curiosity gap and a value promise to drive clicks.':
      'Buat pembaca penasaran dengan isi link-nya dan jelaskan manfaat yang mereka dapat.',
    'Adding a link with a descriptive anchor is now a positive signal in X v4.':
      'Tambahkan link dengan teks yang menjelaskan isinya. Sekarang X menilainya positif.',
    'Promise concrete value behind the click or "Show more" expand.':
      'Sebutkan manfaat konkret yang didapat pembaca setelah klik atau membuka "Tampilkan lebih banyak".',
    'Add concrete numbers or a short list so time spent on the post keeps accumulating.':
      'Tambahkan angka konkret atau daftar singkat supaya orang lebih lama membaca.',
    'Break the post with line gaps and land a takeaway on the last line so readers finish it.':
      'Pisahkan paragraf dengan baris kosong dan taruh inti pesannya di baris terakhir supaya dibaca sampai habis.',
    'Add an identifiable emotion or take a clear stance to drive likes.':
      'Tunjukkan emosi yang jelas atau ambil sikap yang tegas.',
    'Signal continuity (series marker, daily cadence) so readers expect more from you.':
      'Beri tanda akan ada lanjutannya, misalnya "Bagian 1" atau jadwal posting harianmu.',
    'Repetition triggers mutes. Vary phrasing and reduce cadence-bragging.':
      'Kalau isinya itu-itu saja, orang bisa membisukan akunmu. Variasikan kalimatnya dan kurangi pamer seberapa sering kamu posting.',
    'Reduce scroll-past risk: break up the wall of text, replace the generic opener, and pay off your hook.':
      'Supaya tidak dilewati, pecah teks panjang jadi beberapa paragraf, ganti pembuka yang terlalu umum, dan tepati janji di awal.',
    'Add a takeaway or fix so readers don\'t mark this as "not interested".':
      'Tambahkan kesimpulan atau solusi supaya pembaca tidak memilih "Tidak tertarik".',
    'Tease the image in text so readers tap to expand it.':
      'Singgung isi gambar di teks supaya orang penasaran dan membukanya.',
    "You've posted a lot today. Each extra post gets less distribution — let this one breathe.":
      'Kamu sudah banyak posting hari ini. Beri jeda dulu: tiap postingan tambahan menjangkau lebih sedikit orang.',
    'Add a specific achievement or credential so readers want to know who you are.':
      'Sebutkan pencapaian atau kualifikasi tertentu supaya orang ingin tahu siapa kamu.',
    'Take a confident position people can react to with their own commentary.':
      'Sampaikan pendapat yang tegas supaya orang ingin ikut menanggapi.',
    'Frame the commentary so readers want to read the quoted post too.':
      'Tulis komentarmu supaya orang juga ingin membaca postingan yang kamu kutip.',
    'Reference a specific moment in the quoted video so readers press play.':
      'Sebutkan satu momen di video yang kamu kutip supaya orang memutarnya.',
    'Replies are the king signal. End with a question or take a stance.':
      'Balasan adalah sinyal terkuat. Akhiri dengan pertanyaan atau ambil sikap.',
    'Spam-shaped content. Remove repeated chars, mass tags, or solicitation patterns.':
      'Kelihatan seperti spam. Hapus karakter yang diulang-ulang, tag massal, dan ajakan yang berlebihan.',
    'Tighten the message and make it quotable to drive retweets.':
      'Buat pesannya singkat dan enak dikutip.',
    'Add a framework, list, or reference resource for save-and-share value.':
      'Tambahkan framework, daftar, atau referensi yang layak disimpan dan dibagikan.',
    'DM-shares are scored separately. Add insider framing or niche-targeted value.':
      'Kiriman lewat DM dinilai terpisah. Tambahkan sudut pandang orang dalam atau info khusus untuk niche tertentu.',
    'Add a surprising data point or news-shaped framing to drive broadcast shares.':
      'Tambahkan data yang mengejutkan atau kemas pesannya seperti berita.',
    'This post drifts from your usual topics. Microniches compound — stay on theme.':
      'Postingan ini melenceng dari topik yang biasa kamu bahas. Tetap di topikmu, manfaatnya makin terasa seiring waktu.',
    'On-brand for your microniche — the topic graph will keep amplifying you.':
      'Pas dengan topikmu: X akan terus menampilkan postinganmu ke lebih banyak orang.',
    'Add a caption hook so the video starts a quality view.':
      'Tambahkan caption yang bikin orang ingin menonton videonya.',
    'Asking for replies outright ("comment below", "reply YES and I\'ll...") gets the post labeled as reply bait. X then ignores predicted replies and clicks. Ask a real question instead.':
      'Kalau kamu langsung minta balasan ("komen di bawah", "balas YA nanti aku kirim"), X menandainya sebagai reply bait dan mengabaikan perkiraan balasan dan klik. Lebih baik ajukan pertanyaan yang sungguhan.',
    'Asking for shares ("RT if", "share this", "send this to a friend") gets the post labeled as share bait. X then ignores predicted shares.':
      'Kalau kamu minta dibagikan ("RT kalau...", "kirim ke temanmu"), X menandainya sebagai share bait dan mengabaikan perkiraan jumlah dibagikan.',
    'Asking for clicks ("click here", "link in bio") gets the post labeled as click bait. X then ignores predicted clicks and time spent after the click.':
      'Kalau kamu minta diklik ("klik di sini", "link di bio"), X menandainya sebagai clickbait dan mengabaikan perkiraan klik dan waktu setelah klik.',
  },
};
