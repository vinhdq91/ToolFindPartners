// Landing pages: themes, block types and the starting content of a new page.

export const COLORS = [
  { value: '#c2410c', label: 'Terracotta' },
  { value: '#b91c1c', label: 'Lantern red' },
  { value: '#ca8a04', label: 'Hoi An yellow' },
  { value: '#0f766e', label: 'River teal' },
  { value: '#4338ca', label: 'Indigo' },
  { value: '#374151', label: 'Charcoal' },
  { value: '#f05a24', label: 'Workshop orange' },
];

export const FONTS = [
  { value: 'modern', label: 'Modern (clean)' },
  { value: 'classic', label: 'Classic (elegant serif)' },
  { value: 'friendly', label: 'Friendly (rounded)' },
  { value: 'playful', label: 'Playful (bold rounded titles, warm cream background)' },
];

// Page background. Light colors only, because the text is dark.
// '' = the font style decides (white, or cream for Playful). 'tint' = a very light shade of the main color.
export const BACKGROUNDS = [
  { value: '', label: 'Automatic', swatch: '#ffffff' },
  { value: '#ffffff', label: 'White', swatch: '#ffffff' },
  { value: '#f7efe4', label: 'Cream', swatch: '#f7efe4' },
  { value: '#fdf6d8', label: 'Pale yellow', swatch: '#fdf6d8' },
  { value: '#fbecea', label: 'Blush pink', swatch: '#fbecea' },
  { value: '#eaf5f0', label: 'Mint', swatch: '#eaf5f0' },
  { value: '#eaf2fb', label: 'Sky blue', swatch: '#eaf2fb' },
  { value: '#f3f4f6', label: 'Light grey', swatch: '#f3f4f6' },
  { value: 'tint', label: 'Light main color', swatch: null },
];

// Decoration shapes drawn behind the sections, in the main color
export const DECORS = [
  { value: 'none', label: 'No shapes' },
  { value: 'blobs', label: 'Big round shapes' },
  { value: 'circles', label: 'Circles, rings and dots' },
  { value: 'glow', label: 'Soft color glow' },
];

// A custom background must be a #rrggbb color
export function cleanBackground(choice, custom) {
  if (choice === 'custom') return /^#[0-9a-f]{6}$/i.test(custom ?? '') ? custom.toLowerCase() : '';
  return BACKGROUNDS.some((b) => b.value === choice) ? choice : '';
}

export const LANGUAGES = [
  { value: 'en', label: 'English' },
  { value: 'vi', label: 'Tiếng Việt' },
];

export const PAGE_STATUSES = [
  { value: 'draft', label: 'Draft (only you can see it)' },
  { value: 'published', label: 'Published (anyone with the link)' },
];

export const BLOCK_LABELS = {
  hero: 'Hero (big photo and headline)',
  about: 'About us',
  steps: 'How it works',
  gallery: 'Gallery',
  partners: 'For partners',
  prices: 'Prices',
  reviews: 'What customers say',
  contact: 'Contact',
  photos: 'Photo story (photo + text)',
  signup: 'Event sign-up form',
  ribbon: 'Moving ribbon (sliding text)',
  mosaic: 'Photo mosaic with quote',
  footer: 'Footer (always at the bottom)',
  button: 'Button only (jumps to Contact)',
};

// Sections that can be added more than once with "+ Add section"
export const ADDABLE_BLOCKS = ['gallery', 'photos', 'mosaic', 'ribbon', 'signup', 'steps', 'partners', 'about', 'prices', 'reviews', 'contact', 'button', 'footer'];

// What can be edited in each section. Types: text, textarea, image, images, check, choice, list.
// showIf: { key, is } shows a field only when another field has that value.
// shared: true = the same in every language (numbers, links), so it has no box in the second-language tab.
export const BLOCK_FIELDS = {
  hero: [
    { key: 'layout', type: 'choice', label: 'Layout', options: [
      { value: 'photo', label: 'Big background photo' },
      { value: 'floating', label: 'Text on the left, floating photos on the right' },
    ] },
    { key: 'image', type: 'image', label: 'Main photo (for a background photo, a wide photo works best)' },
    { key: 'images', type: 'images', label: 'More photos (optional). Background photo: they take turns. Floating photos: the first 2 are used with the main photo.' },
    { key: 'tag', type: 'text', label: 'Small label above the headline (optional)', showIf: { key: 'layout', is: 'floating' } },
    { key: 'headline', type: 'text', label: 'Headline (put *stars* around words to color them, e.g. Turn your *Hội An* photos into magnets)' },
    { key: 'text', type: 'textarea', label: 'Short intro' },
    { key: 'button', type: 'text', label: 'Button text (jumps to the sign-up form, or to Contact if there is none)' },
    { key: 'button2', type: 'text', label: 'Second button text (optional, jumps to the first Gallery)' },
    { key: 'badge1', type: 'text', label: 'Round sticker 1 (optional, e.g. 10–30 min)', showIf: { key: 'layout', is: 'floating' } },
    { key: 'badge2', type: 'text', label: 'Round sticker 2 (optional, e.g. Made in Hội An)', showIf: { key: 'layout', is: 'floating' } },
    { key: 'facts', type: 'list', label: 'Small facts under the buttons (optional)', itemLabel: 'Fact', showIf: { key: 'layout', is: 'floating' }, fields: [
      { key: 'value', type: 'text', label: 'Big text (e.g. 10–30)' },
      { key: 'label', type: 'text', label: 'Small text (e.g. minutes ready)' },
    ] },
  ],
  about: [
    { key: 'heading', type: 'text', label: 'Heading' },
    { key: 'text', type: 'textarea', label: 'Your story', rows: 6 },
    { key: 'image', type: 'image', label: 'Photo (optional)' },
  ],
  steps: [
    { key: 'kicker', type: 'text', label: 'Small label above the heading (optional)' },
    { key: 'heading', type: 'text', label: 'Heading' },
    { key: 'items', type: 'list', label: 'Steps', itemLabel: 'Step', fields: [
      { key: 'icon', type: 'text', label: 'Icon (optional, one emoji, e.g. 📱)' },
      { key: 'image', type: 'image', label: 'Photo (optional)' },
      { key: 'title', type: 'text', label: 'Title' },
      { key: 'text', type: 'textarea', label: 'Text', rows: 2 },
    ] },
  ],
  gallery: [
    { key: 'kicker', type: 'text', label: 'Small label above the heading (optional)' },
    { key: 'heading', type: 'text', label: 'Heading' },
    { key: 'images', type: 'images', label: 'Photos' },
  ],
  partners: [
    { key: 'heading', type: 'text', label: 'Heading' },
    { key: 'items', type: 'list', label: 'Benefits', itemLabel: 'Benefit', fields: [
      { key: 'image', type: 'image', label: 'Photo (optional)' },
      { key: 'title', type: 'text', label: 'Title' },
      { key: 'text', type: 'textarea', label: 'Text', rows: 2 },
    ] },
  ],
  prices: [
    { key: 'look', type: 'choice', label: 'Look', options: [
      { value: 'list', label: 'Simple list' },
      { value: 'cards', label: 'Big price cards on a dark band' },
    ] },
    { key: 'kicker', type: 'text', label: 'Small label above the heading (optional)' },
    { key: 'heading', type: 'text', label: 'Heading' },
    { key: 'text', type: 'textarea', label: 'Short text (optional)', rows: 2, showIf: { key: 'look', is: 'cards' } },
    { key: 'button', type: 'text', label: 'Button text (optional, jumps to the sign-up form or Contact)', showIf: { key: 'look', is: 'cards' } },
    { key: 'background', type: 'image', label: 'Picture behind the band (optional, shows faintly)', showIf: { key: 'look', is: 'cards' } },
    { key: 'items', type: 'list', label: 'Prices', itemLabel: 'Item', fields: [
      { key: 'name', type: 'text', label: 'Product (e.g. 1–2 photos)' },
      { key: 'price', type: 'text', label: 'Price (e.g. 50k VND)' },
      { key: 'note', type: 'text', label: 'Note' },
      { key: 'badge', type: 'text', label: 'Label on the card (optional, e.g. Better deal). Big cards only.' },
    ] },
  ],
  reviews: [
    { key: 'heading', type: 'text', label: 'Heading' },
    { key: 'items', type: 'list', label: 'Reviews', itemLabel: 'Review', fields: [
      { key: 'quote', type: 'textarea', label: 'Review', rows: 3 },
      { key: 'author', type: 'text', label: 'Name, country' },
    ] },
  ],
  contact: [
    { key: 'heading', type: 'text', label: 'Heading' },
    { key: 'text', type: 'textarea', label: 'Text', rows: 2 },
    { key: 'phone', type: 'text', shared: true, label: 'Phone' },
    { key: 'zalo', type: 'text', shared: true, label: 'Zalo number' },
    { key: 'whatsapp', type: 'text', shared: true, label: 'WhatsApp number' },
    { key: 'email', type: 'text', shared: true, label: 'Email' },
    { key: 'facebook', type: 'text', shared: true, label: 'Facebook page link' },
    { key: 'address', type: 'text', label: 'Address' },
    { key: 'map_url', type: 'text', shared: true, label: 'Google Maps link' },
    { key: 'image', type: 'image', label: 'Photo (optional). With a photo: photo on the left, contact details on the right' },
    { key: 'photo_title', type: 'text', label: 'Title on the photo (optional)' },
    { key: 'photo_text', type: 'text', label: 'Small text on the photo (optional)' },
  ],
  photos: [
    { key: 'kicker', type: 'text', label: 'Small label above the heading (optional)' },
    { key: 'heading', type: 'text', label: 'Heading (optional)' },
    { key: 'items', type: 'list', label: 'Photos with text', itemLabel: 'Photo', fields: [
      { key: 'image', type: 'image', label: 'Photo' },
      { key: 'image2', type: 'image', label: 'Second small photo (optional, sits over the corner of the first)' },
      { key: 'label', type: 'text', label: 'Small label above the title (optional)' },
      { key: 'title', type: 'text', label: 'Title' },
      { key: 'text', type: 'textarea', label: 'Text', rows: 3 },
      { key: 'ticks', type: 'textarea', label: 'Check list (optional, one point per line)', rows: 3 },
    ] },
  ],
  signup: [
    { key: 'kicker', type: 'text', label: 'Small label above the heading (optional)' },
    { key: 'heading', type: 'text', label: 'Heading' },
    { key: 'text', type: 'textarea', label: 'Text', rows: 3 },
    { key: 'event', type: 'text', shared: true, label: 'Event name (saved with each sign-up)' },
    { key: 'when', type: 'text', label: 'When (e.g. Saturday 20 December, 9:00 - 11:00)' },
    { key: 'where', type: 'text', label: 'Where' },
    { key: 'image', type: 'image', label: 'Photo (optional)' },
    { key: 'ask_email', type: 'check', label: 'Ask for email' },
    { key: 'ask_people', type: 'check', label: 'Ask for number of people' },
    { key: 'ask_note', type: 'check', label: 'Ask for a note / question' },
    { key: 'button', type: 'text', label: 'Button text' },
    { key: 'success', type: 'textarea', label: 'Message after signing up', rows: 2 },
  ],
  mosaic: [
    { key: 'kicker', type: 'text', label: 'Small label above the heading (optional)' },
    { key: 'heading', type: 'text', label: 'Heading' },
    { key: 'images', type: 'images', label: 'Photos (the first 3 are used: 1 big, 2 small)' },
    { key: 'quote', type: 'textarea', label: 'Quote (optional)', rows: 2 },
    { key: 'quote_by', type: 'text', label: 'Under the quote (optional)' },
  ],
  ribbon: [
    { key: 'messages', type: 'textarea', label: 'Messages (one per line)', rows: 4 },
    { key: 'symbol', type: 'text', shared: true, label: 'Symbol between messages (for example ✦ • ★ 🌸)' },
    { key: 'speed', type: 'choice', label: 'Speed', options: [
      { value: 'slow', label: 'Slow' },
      { value: 'normal', label: 'Normal' },
      { value: 'fast', label: 'Fast' },
    ] },
    { key: 'direction', type: 'choice', label: 'Direction', options: [
      { value: 'left', label: 'Right to left' },
      { value: 'right', label: 'Left to right' },
    ] },
    { key: 'look', type: 'choice', label: 'Colors', options: [
      { value: 'dark', label: 'Dark ribbon, yellow text' },
      { value: 'theme', label: 'Page color ribbon, white text' },
      { value: 'light', label: 'Light ribbon, page color text' },
    ] },
    { key: 'tilt', type: 'check', label: 'Slight tilt' },
  ],
  button: [
    { key: 'note', type: 'text', label: 'Small text above the button (optional)' },
    { key: 'text', type: 'text', label: 'Button text' },
    { key: 'look', type: 'choice', label: 'Look', options: [
      { value: 'filled', label: 'Main color' },
      { value: 'outline', label: 'Outline only' },
      { value: 'white', label: 'White' },
    ] },
    { key: 'size', type: 'choice', label: 'Size', options: [
      { value: 'normal', label: 'Normal' },
      { value: 'big', label: 'Big' },
    ] },
  ],
  footer: [
    { key: 'logo', type: 'image', label: 'Logo (optional, a square picture works best)' },
    { key: 'name', type: 'text', label: 'Business name' },
    { key: 'tagline', type: 'text', label: 'Short line in the middle (e.g. what you make and where)' },
    { key: 'small', type: 'text', label: 'Small text on the right (optional). Empty: © year and business name' },
    { key: 'look', type: 'choice', label: 'Colors', options: [
      { value: 'dark', label: 'Dark brown' },
      { value: 'theme', label: 'Page color' },
      { value: 'light', label: 'Light' },
    ] },
  ],
};

// Turns a title into a link name: "Hội An Day Trip" -> "hoi-an-day-trip"
export function slugify(text) {
  return (
    String(text ?? '')
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60) || 'page'
  );
}

let counter = 0;
export function blockId() {
  counter = (counter + 1) % 1000;
  return Date.now().toString(36) + counter.toString(36) + Math.random().toString(36).slice(2, 6);
}

// Starting content. Text in [brackets] is for you to replace in the editor.
const CONTENT = {
  en: {
    hero: {
      headline: 'Turn your Hoi An memories into magnets',
      text: 'We print your own travel photos as custom fridge magnets, made by hand in Hoi An.',
      button: 'Contact us',
    },
    about: {
      heading: 'About us',
      text: '[Tell your story: who you are, when the workshop started, and what makes your magnets special.]',
    },
    steps: {
      heading: 'How it works',
      items: [
        { title: 'Send a photo', text: 'Guests choose their favourite photo from their trip.' },
        { title: 'We design it', text: 'We fit the photo to a Hoi An magnet design.' },
        { title: 'Take it home', text: '[How long it takes, e.g. ready in 30 minutes.]' },
      ],
    },
    gallery: { heading: 'Our magnets', images: [] },
    partners: {
      heading: 'Work with us',
      items: [
        { title: 'Gifts for your guests', text: 'Give each guest a personal magnet from their stay or tour.' },
        { title: 'Refer guests, share profit', text: 'Introduce your guests to us and we share the profit from their orders.' },
        { title: 'Something new for your programs', text: 'Add a creative, personal activity to your tours and hotel services.' },
      ],
    },
    prices: {
      heading: 'Prices',
      items: [{ name: '[Product name]', price: '[Price]', note: '[Short note]' }],
    },
    reviews: {
      heading: 'What customers say',
      items: [{ quote: '[A real review from a customer]', author: '[Name, country]' }],
    },
    contact: {
      heading: 'Contact us',
      text: 'We would love to hear from you.',
      phone: '',
      zalo: '',
      whatsapp: '',
      email: '',
      facebook: '',
      address: '[Address], Hoi An',
      map_url: '',
    },
    photos: {
      heading: '',
      items: [{ image: '', title: '[Title]', text: '[A few words about this photo.]' }],
    },
    signup: {
      heading: 'Join our workshop',
      text: 'Make your own photo magnet with us. Places are limited, so sign up below.',
      event: '[Event name]',
      when: '[Date and time]',
      where: '[Address], Hoi An',
      image: '',
      ask_email: true,
      ask_people: true,
      ask_note: true,
      button: 'Sign up',
      success: 'Thank you! We have your sign-up and will contact you soon.',
    },
    mosaic: { heading: 'Happy faces', images: [], quote: '', quote_by: '' },
    ribbon: {
      messages: 'Ready in 10–30 minutes\nA small souvenir that brings big memories\nTurn your photo into a magnet',
      symbol: '✦',
      speed: 'normal',
      direction: 'left',
      look: 'dark',
      tilt: true,
    },
    button: { note: '', text: 'Contact us', look: 'filled', size: 'normal' },
    footer: { logo: '', name: 'Hoi An Workshop', tagline: 'Custom photo magnets · Hội An, Việt Nam', small: '', look: 'dark' },
  },
  vi: {
    hero: {
      headline: 'Lưu giữ kỷ niệm Hội An trên từng chiếc nam châm',
      text: 'Chúng tôi in ảnh du lịch của chính bạn thành nam châm tủ lạnh, làm thủ công tại Hội An.',
      button: 'Liên hệ',
    },
    about: {
      heading: 'Về chúng tôi',
      text: '[Kể câu chuyện của xưởng: bạn là ai, bắt đầu từ khi nào, điều gì làm nam châm của bạn đặc biệt.]',
    },
    steps: {
      heading: 'Cách thực hiện',
      items: [
        { title: 'Gửi ảnh', text: 'Khách chọn tấm ảnh yêu thích trong chuyến đi.' },
        { title: 'Thiết kế', text: 'Chúng tôi đưa ảnh vào mẫu nam châm mang nét Hội An.' },
        { title: 'Mang về nhà', text: '[Thời gian làm, ví dụ: xong trong 30 phút.]' },
      ],
    },
    gallery: { heading: 'Sản phẩm của chúng tôi', images: [] },
    partners: {
      heading: 'Hợp tác cùng chúng tôi',
      items: [
        { title: 'Quà tặng cho khách', text: 'Tặng mỗi vị khách một chiếc nam châm in ảnh chuyến đi của họ.' },
        { title: 'Giới thiệu khách, chia lợi nhuận', text: 'Giới thiệu khách cho chúng tôi và cùng chia lợi nhuận từ đơn hàng.' },
        { title: 'Thêm trải nghiệm mới', text: 'Thêm một hoạt động sáng tạo, cá nhân hoá cho tour và dịch vụ khách sạn.' },
      ],
    },
    prices: {
      heading: 'Bảng giá',
      items: [{ name: '[Tên sản phẩm]', price: '[Giá]', note: '[Ghi chú ngắn]' }],
    },
    reviews: {
      heading: 'Khách hàng nói gì',
      items: [{ quote: '[Một đánh giá thật từ khách hàng]', author: '[Tên, quốc gia]' }],
    },
    contact: {
      heading: 'Liên hệ',
      text: 'Rất mong được hợp tác cùng bạn.',
      phone: '',
      zalo: '',
      whatsapp: '',
      email: '',
      facebook: '',
      address: '[Địa chỉ], Hội An',
      map_url: '',
    },
    photos: {
      heading: '',
      items: [{ image: '', title: '[Tiêu đề]', text: '[Vài dòng về bức ảnh này.]' }],
    },
    signup: {
      heading: 'Tham gia cùng chúng tôi',
      text: 'Tự tay làm nam châm in ảnh của riêng bạn. Số chỗ có hạn, hãy đăng ký bên dưới.',
      event: '[Tên sự kiện]',
      when: '[Ngày và giờ]',
      where: '[Địa chỉ], Hội An',
      image: '',
      ask_email: true,
      ask_people: true,
      ask_note: true,
      button: 'Đăng ký',
      success: 'Cảm ơn bạn! Chúng tôi đã nhận đăng ký và sẽ liên hệ sớm.',
    },
    mosaic: { heading: 'Những gương mặt vui vẻ', images: [], quote: '', quote_by: '' },
    ribbon: {
      messages: 'Lấy ngay sau 10–30 phút\nMón quà nhỏ, kỷ niệm lớn\nBiến ảnh của bạn thành nam châm',
      symbol: '✦',
      speed: 'normal',
      direction: 'left',
      look: 'dark',
      tilt: true,
    },
    button: { note: '', text: 'Liên hệ ngay', look: 'filled', size: 'normal' },
    footer: { logo: '', name: 'Hoi An Workshop', tagline: 'Nam châm in ảnh theo yêu cầu · Hội An, Việt Nam', small: '', look: 'dark' },
  },
};

const BLOCK_ORDER = ['hero', 'about', 'steps', 'gallery', 'partners', 'prices', 'reviews', 'contact', 'footer'];

export function defaultBlocks(language = 'en') {
  const content = CONTENT[language] ?? CONTENT.en;
  return BLOCK_ORDER.map((type) => ({
    id: blockId(),
    type,
    visible: true,
    data: structuredClone({ ...content[type], ...(type === 'hero' || type === 'about' ? { image: '' } : {}) }),
  }));
}
// A new section for "+ Add section", with starting text in the page's language
export function newBlock(type, language = 'en') {
  const content = CONTENT[language] ?? CONTENT.en;
  const data = structuredClone(content[type] ?? {});
  if (type === 'hero' || type === 'about') data.image = data.image ?? '';
  return { id: blockId(), type, visible: true, data };
}

// ---------- Second language ----------
// A page can show in 2 languages: the main one (page.language) and theme.alt_lang.
// The translated texts of a section are kept in block.alt[lang], with the same keys as block.data.
// Lists are matched by position: alt.items[0] translates data.items[0].
// Photos, check boxes and choices are shared. An empty translation shows the main text.

export const otherLang = (lang) => (lang === 'vi' ? 'en' : 'vi');
export const LANG_NAMES = { vi: 'Tiếng Việt', en: 'English' };

const isTextField = (f) => (f.type === 'text' || f.type === 'textarea') && !f.shared;
const filled = (v) => typeof v === 'string' && v.trim() !== '';

// The fields of a section that can be translated (a list keeps only its text fields)
export function textFields(type) {
  return (BLOCK_FIELDS[type] ?? []).flatMap((f) => {
    if (f.type === 'list') {
      const fields = f.fields.filter(isTextField);
      return fields.length ? [{ ...f, fields }] : [];
    }
    return isTextField(f) ? [f] : [];
  });
}

// The section as it shows in `lang`
export function localizeBlock(block, lang) {
  const alt = block?.alt?.[lang];
  if (!alt || typeof alt !== 'object') return block;
  const data = { ...(block.data ?? {}) };
  for (const f of textFields(block.type)) {
    if (f.type === 'list') {
      if (!Array.isArray(data[f.key])) continue;
      const tr = Array.isArray(alt[f.key]) ? alt[f.key] : [];
      data[f.key] = data[f.key].map((item, i) => {
        const out = { ...item };
        for (const s of f.fields) if (filled(tr[i]?.[s.key])) out[s.key] = tr[i][s.key];
        return out;
      });
    } else if (filled(alt[f.key])) {
      data[f.key] = alt[f.key];
    }
  }
  return { ...block, data };
}

// Which language to show: the wanted one if the page has it, otherwise the main language
export function shownLanguage(page, wanted) {
  const alt = page?.theme?.alt_lang;
  return alt && wanted === alt ? alt : page?.language === 'vi' ? 'vi' : 'en';
}
