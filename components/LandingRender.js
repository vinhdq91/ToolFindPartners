// Draws a landing page from its blocks and theme.
// Used by the editor preview (part 2) and the public page /p/... (part 3), so both look the same.
// Parts marked data-reveal fade in when scrolling on the public page (components/landing/Motion.js).

import HeroSlides from './landing/HeroSlides';
import GalleryGrid from './landing/GalleryGrid';
import SignupForm from './landing/SignupForm';

const FONT_STACKS = {
  modern: 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
  classic: 'Georgia, Cambria, "Times New Roman", Times, serif',
  friendly: '"Trebuchet MS", "Segoe UI", Tahoma, Verdana, sans-serif',
};

const LABELS = {
  en: { preparedFor: 'Prepared for', call: 'Phone', email: 'Email', map: 'Open in Google Maps', noImages: 'Add photos to this section in the editor.', when: 'When', where: 'Where' },
  vi: { preparedFor: 'Dành riêng cho', call: 'Điện thoại', email: 'Email', map: 'Xem trên Google Maps', noImages: 'Thêm ảnh cho phần này trong trình chỉnh sửa.', when: 'Thời gian', where: 'Địa điểm' },
};

const digits = (s) => String(s ?? '').replace(/\D/g, '');
const intl = (s) => {
  const d = digits(s);
  return d.startsWith('0') ? '84' + d.slice(1) : d; // Vietnamese local number -> +84
};

function Img({ src, className }) {
  if (!src) return null;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt="" className={className} loading="lazy" referrerPolicy="no-referrer" />;
}

// Stagger: each card starts a little after the one before
const delay = (n) => ({ '--d': `${(n % 6) * 90}ms` });

function Heading({ text }) {
  return text ? <h2 data-reveal>{text}</h2> : null;
}

function Hero({ d }) {
  const images = [...new Set([d.image, ...(d.images ?? [])].filter(Boolean))];
  return (
    <section className={`lp-hero ${images.length ? 'has-image' : ''}`}>
      {images.length > 0 && <HeroSlides images={images} />}
      <div className="lp-hero-inner lp-hero-enter">
        {d.headline && <h1>{d.headline}</h1>}
        {d.text && <p>{d.text}</p>}
        {d.button && <a href="#contact" className="lp-button">{d.button}</a>}
      </div>
    </section>
  );
}

function About({ d }) {
  return (
    <section className={`lp-section lp-about ${d.image ? 'has-image' : ''}`}>
      <div className="lp-about-text" data-reveal>
        {d.heading && <h2>{d.heading}</h2>}
        {d.text && <p className="lp-pre">{d.text}</p>}
      </div>
      {d.image && (
        <div data-reveal className="lp-from-right">
          <Img src={d.image} className="lp-about-img" />
        </div>
      )}
    </section>
  );
}

function Cards({ d, numbered, className }) {
  const items = (d.items ?? []).filter((i) => i.title || i.text || i.image);
  return (
    <section className={`lp-section ${className}`}>
      <Heading text={d.heading} />
      <div className="lp-cards">
        {items.map((item, n) => (
          <div className={`lp-card ${item.image ? 'has-image' : ''}`} key={n} data-reveal style={delay(n)}>
            {item.image && <Img src={item.image} className="lp-card-img" />}
            {numbered && <span className="lp-num">{n + 1}</span>}
            {item.title && <h3>{item.title}</h3>}
            {item.text && <p className="lp-pre">{item.text}</p>}
          </div>
        ))}
      </div>
    </section>
  );
}

function Gallery({ d, t, preview }) {
  const images = (d.images ?? []).filter(Boolean);
  if (!images.length && !preview) return null;
  return (
    <section className="lp-section lp-gallery">
      <Heading text={d.heading} />
      {images.length ? (
        <GalleryGrid images={images} />
      ) : (
        <p className="lp-placeholder">{t.noImages}</p>
      )}
    </section>
  );
}

function Prices({ d }) {
  const items = (d.items ?? []).filter((i) => i.name || i.price);
  return (
    <section className="lp-section lp-prices">
      <Heading text={d.heading} />
      <div className="lp-price-list">
        {items.map((item, n) => (
          <div className="lp-price" key={n} data-reveal style={delay(n)}>
            <div>
              <div className="lp-price-name">{item.name}</div>
              {item.note && <div className="lp-price-note">{item.note}</div>}
            </div>
            <div className="lp-price-value">{item.price}</div>
          </div>
        ))}
      </div>
    </section>
  );
}

function Reviews({ d }) {
  const items = (d.items ?? []).filter((i) => i.quote);
  return (
    <section className="lp-section lp-reviews">
      <Heading text={d.heading} />
      <div className="lp-cards">
        {items.map((item, n) => (
          <figure className="lp-card lp-review" key={n} data-reveal style={delay(n)}>
            <blockquote className="lp-pre">“{item.quote}”</blockquote>
            {item.author && <figcaption>— {item.author}</figcaption>}
          </figure>
        ))}
      </div>
    </section>
  );
}

function Contact({ d, t }) {
  const rows = [];
  if (d.phone) rows.push([t.call, d.phone, `tel:${d.phone.replace(/\s/g, '')}`]);
  if (d.zalo) rows.push(['Zalo', d.zalo, `https://zalo.me/${digits(d.zalo)}`]);
  if (d.whatsapp) rows.push(['WhatsApp', d.whatsapp, `https://wa.me/${intl(d.whatsapp)}`]);
  if (d.email) rows.push([t.email, d.email, `mailto:${d.email}`]);
  if (d.facebook) rows.push(['Facebook', d.facebook.replace(/^https?:\/\/(www\.)?/, ''), d.facebook]);

  return (
    <section className="lp-section lp-contact" id="contact">
      <Heading text={d.heading} />
      {d.text && <p className="lp-pre" data-reveal>{d.text}</p>}
      <div className="lp-contact-list" data-reveal>
        {rows.map(([label, value, href]) => (
          <a key={label} href={href} target={href.startsWith('http') ? '_blank' : undefined} rel="noreferrer" className="lp-contact-row">
            <span className="lp-contact-label">{label}</span>
            <span>{value}</span>
          </a>
        ))}
        {d.address && (
          <div className="lp-contact-row">
            <span className="lp-contact-label">📍</span>
            <span>{d.address}</span>
          </div>
        )}
      </div>
      {d.map_url && (
        <a href={d.map_url} target="_blank" rel="noreferrer" className="lp-button">{t.map}</a>
      )}
    </section>
  );
}

// Photo story: big photos with text, left and right in turn
function Photos({ d }) {
  const items = (d.items ?? []).filter((i) => i.image || i.title || i.text);
  if (!items.length) return null;
  return (
    <section className="lp-section lp-photos">
      <Heading text={d.heading} />
      {items.map((item, n) => (
        <div key={n} className={`lp-photo-row ${n % 2 ? 'is-flipped' : ''} ${item.image ? '' : 'no-image'}`}>
          {item.image && (
            <div data-reveal className={n % 2 ? 'lp-from-right' : 'lp-from-left'}>
              <Img src={item.image} className="lp-photo-img" />
            </div>
          )}
          <div className="lp-photo-text" data-reveal style={delay(1)}>
            {item.title && <h3>{item.title}</h3>}
            {item.text && <p className="lp-pre">{item.text}</p>}
          </div>
        </div>
      ))}
    </section>
  );
}

// Moving ribbon: a band of text that slides across the page forever.
// The messages are repeated so one half is wider than any screen, then the whole
// set is drawn twice; sliding by exactly half makes the loop seamless.
const RIBBON_SECONDS_PER_LETTER = { slow: 0.42, normal: 0.28, fast: 0.16 };

function Ribbon({ d }) {
  const messages = String(d.messages ?? '').split('\n').map((m) => m.trim()).filter(Boolean);
  if (!messages.length) return null;
  const symbol = String(d.symbol ?? '').trim();
  let half = [...messages];
  while (half.join('').length < 140) half = half.concat(messages);
  const letters = half.join('').length + half.length * 6;
  const seconds = Math.max(10, Math.round(letters * (RIBBON_SECONDS_PER_LETTER[d.speed] ?? RIBBON_SECONDS_PER_LETTER.normal)));
  const look = ['dark', 'theme', 'light'].includes(d.look) ? d.look : 'dark';
  return (
    <div className={`lp-ribbon is-${look} ${d.tilt ? 'is-tilted' : ''} ${d.direction === 'right' ? 'is-reverse' : ''}`}>
      <div className="lp-ribbon-band">
        <div className="lp-ribbon-track" style={{ '--lp-rb-time': `${seconds}s` }}>
          {[...half, ...half].map((m, n) => (
            <span key={n} className="lp-ribbon-item" aria-hidden={n >= half.length || undefined}>
              {m}
              {symbol && <span className="lp-ribbon-sym" aria-hidden="true">{symbol}</span>}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

// Event sign-up: event details on one side, the form on the other
function Signup({ d, t, blockId, slug, language, preview }) {
  return (
    <section className="lp-section lp-signup" id="signup">
      <Heading text={d.heading} />
      {d.text && <p className="lp-pre lp-signup-intro" data-reveal>{d.text}</p>}
      <div className="lp-signup-box" data-reveal>
        <div className="lp-signup-info">
          {d.image && <Img src={d.image} className="lp-signup-img" />}
          {d.event && <h3>{d.event}</h3>}
          {d.when && <p><strong>{t.when}:</strong> {d.when}</p>}
          {d.where && <p><strong>{t.where}:</strong> {d.where}</p>}
        </div>
        <SignupForm d={d} blockId={blockId} slug={slug} language={language} preview={preview} />
      </div>
    </section>
  );
}

export default function LandingRender({ blocks = [], theme = {}, language = 'en', partnerName = null, preview = false, slug = null }) {
  const t = LABELS[language] ?? LABELS.en;
  const style = {
    '--lp-c': theme.color || '#c2410c',
    '--lp-font': FONT_STACKS[theme.font] ?? FONT_STACKS.modern,
  };

  return (
    <div className="lp" style={style} lang={language}>
      {partnerName && (
        <div className="lp-for">
          {t.preparedFor} <strong>{partnerName}</strong>
        </div>
      )}
      {blocks
        .filter((b) => b.visible)
        .map((b) => {
          const d = b.data ?? {};
          switch (b.type) {
            case 'hero': return <Hero key={b.id} d={d} />;
            case 'about': return <About key={b.id} d={d} />;
            case 'steps': return <Cards key={b.id} d={d} numbered className="lp-steps" />;
            case 'gallery': return <Gallery key={b.id} d={d} t={t} preview={preview} />;
            case 'partners': return <Cards key={b.id} d={d} className="lp-partners" />;
            case 'prices': return <Prices key={b.id} d={d} />;
            case 'reviews': return <Reviews key={b.id} d={d} />;
            case 'contact': return <Contact key={b.id} d={d} t={t} />;
            case 'photos': return <Photos key={b.id} d={d} />;
            case 'ribbon': return <Ribbon key={b.id} d={d} />;
            case 'signup': return <Signup key={b.id} d={d} t={t} blockId={b.id} slug={slug} language={language} preview={preview} />;
            default: return null;
          }
        })}
    </div>
  );
}