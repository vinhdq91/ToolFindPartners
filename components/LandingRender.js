// Draws a landing page from its blocks and theme.
// Used by the editor preview (part 2) and the public page /p/... (part 3), so both look the same.
// Parts marked data-reveal fade in when scrolling on the public page (components/landing/Motion.js).

import HeroSlides from './landing/HeroSlides';
import GalleryGrid from './landing/GalleryGrid';
import SignupForm from './landing/SignupForm';
import { headFont, bodyFont } from './landing/fonts';
import { LangProvider } from '../app/LangProvider';

const FONT_STACKS = {
  modern: 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
  classic: 'Georgia, Cambria, "Times New Roman", Times, serif',
  friendly: '"Trebuchet MS", "Segoe UI", Tahoma, Verdana, sans-serif',
  playful: 'var(--lp-f-body), "Segoe UI", Tahoma, sans-serif',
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

function Heading({ text, kicker }) {
  if (!text && !kicker) return null;
  return (
    <div className="lp-heading" data-reveal>
      {kicker && <div className="lp-kicker">{kicker}</div>}
      {text && <h2>{text}</h2>}
    </div>
  );
}

// "Turn your *Hội An* photos" -> the words between stars get the highlight color
function Marked({ text }) {
  return String(text ?? '').split('*').map((part, n) => (n % 2 ? <span key={n} className="lp-mark">{part}</span> : part));
}

// "50k VND" -> big "50k" and small "VND"
function PriceText({ value }) {
  const m = String(value ?? '').trim().match(/^(\S+)\s+(.+)$/);
  if (!m) return value;
  return <>{m[1]}<small> {m[2]}</small></>;
}

function HeroButtons({ d, target }) {
  if (!d.button && !d.button2) return null;
  return (
    <div className="lp-hero-ctas">
      {d.button && <a href={target} className="lp-button">{d.button}</a>}
      {d.button2 && <a href="#gallery" className="lp-button is-ghost">{d.button2}</a>}
    </div>
  );
}

function Hero({ d, target }) {
  const images = [...new Set([d.image, ...(d.images ?? [])].filter(Boolean))];
  if (d.layout === 'floating') return <FloatingHero d={d} images={images.slice(0, 3)} target={target} />;
  return (
    <section className={`lp-hero ${images.length ? 'has-image' : ''}`}>
      {images.length > 0 && <HeroSlides images={images} />}
      <div className="lp-hero-inner lp-hero-enter">
        {d.headline && <h1><Marked text={d.headline} /></h1>}
        {d.text && <p>{d.text}</p>}
        <HeroButtons d={d} target={target} />
      </div>
    </section>
  );
}

// Text on the left, up to 3 photos floating like magnets on the right, with round stickers
function FloatingHero({ d, images, target }) {
  const facts = (d.facts ?? []).filter((f) => f.value || f.label);
  return (
    <section className={`lp-hero lp-hero-float ${images.length ? '' : 'no-photos'}`}>
      <div className="lp-hf-text lp-hero-enter">
        {d.tag && <span className="lp-hf-tag"><i aria-hidden="true" />{d.tag}</span>}
        {d.headline && <h1><Marked text={d.headline} /></h1>}
        {d.text && <p className="lp-hf-lead">{d.text}</p>}
        <HeroButtons d={d} target={target} />
        {facts.length > 0 && (
          <div className="lp-hf-facts">
            {facts.map((f, n) => <div key={n}><b>{f.value}</b>{f.label}</div>)}
          </div>
        )}
      </div>
      {images.length > 0 && (
        <div className={`lp-hf-stack has-${images.length}`}>
          {images.map((src, n) => (
            <div key={src} className={`lp-hf-mag m${n + 1}`}><Img src={src} /></div>
          ))}
          {d.badge1 && <div className="lp-hf-sticker s1">{d.badge1}</div>}
          {d.badge2 && <div className="lp-hf-sticker s2">{d.badge2}</div>}
        </div>
      )}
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
  const items = (d.items ?? []).filter((i) => i.title || i.text || i.image || i.icon);
  return (
    <section className={`lp-section ${className}`}>
      <Heading text={d.heading} kicker={d.kicker} />
      <div className="lp-cards">
        {items.map((item, n) => (
          <div className={`lp-card ${item.image ? 'has-image' : ''} ${item.icon ? 'has-icon' : ''}`} key={n} data-reveal style={delay(n)}>
            {item.image && <Img src={item.image} className="lp-card-img" />}
            {item.icon && <div className="lp-card-icon" aria-hidden="true">{item.icon}</div>}
            {numbered && <span className={`lp-num ${item.icon ? 'is-faint' : ''}`}>{item.icon ? String(n + 1).padStart(2, '0') : n + 1}</span>}
            {item.title && <h3>{item.title}</h3>}
            {item.text && <p className="lp-pre">{item.text}</p>}
          </div>
        ))}
      </div>
    </section>
  );
}

function Gallery({ d, t, preview, anchor }) {
  const images = (d.images ?? []).filter(Boolean);
  if (!images.length && !preview) return null;
  return (
    <section className="lp-section lp-gallery" id={anchor ? 'gallery' : undefined}>
      <Heading text={d.heading} kicker={d.kicker} />
      {images.length ? (
        <GalleryGrid images={images} />
      ) : (
        <p className="lp-placeholder">{t.noImages}</p>
      )}
    </section>
  );
}

function Prices({ d, target }) {
  const items = (d.items ?? []).filter((i) => i.name || i.price);
  if (d.look === 'cards') return <PriceCards d={d} items={items} target={target} />;
  return (
    <section className="lp-section lp-prices">
      <Heading text={d.heading} kicker={d.kicker} />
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

// Big price cards on a dark band; a card with a label (e.g. "Better deal") stands out
function PriceCards({ d, items, target }) {
  return (
    <section className="lp-section lp-prices is-cards">
      <div className="lp-price-band" data-reveal>
        {d.background && <Img src={d.background} className="lp-price-bg" />}
        <div className="lp-price-intro">
          {d.kicker && <div className="lp-kicker">{d.kicker}</div>}
          {d.heading && <h2>{d.heading}</h2>}
          {d.text && <p className="lp-pre">{d.text}</p>}
          {d.button && <a href={target} className="lp-button">{d.button}</a>}
        </div>
        <div className="lp-pcards">
          {items.map((item, n) => (
            <div key={n} className={`lp-pcard ${item.badge ? 'is-best' : ''}`} data-reveal style={delay(n + 1)}>
              {item.badge && <span className="lp-pcard-badge">{item.badge}</span>}
              <div className="lp-pcard-price"><PriceText value={item.price} /></div>
              {item.name && <div className="lp-pcard-name">{item.name}</div>}
              {item.note && <div className="lp-pcard-note">{item.note}</div>}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// One big photo, two small ones and a colored quote box
function Mosaic({ d }) {
  const images = (d.images ?? []).filter(Boolean).slice(0, 3);
  if (!images.length && !d.quote) return null;
  return (
    <section className={`lp-section lp-mosaic has-${images.length} ${d.quote ? 'has-quote' : ''}`}>
      <Heading text={d.heading} kicker={d.kicker} />
      <div className="lp-mosaic-grid">
        {images.map((src, n) => (
          <div key={src} className={`lp-mosaic-img i${n + 1} ${n === 0 ? 'lp-from-left' : ''}`} data-reveal style={delay(n)}>
            <Img src={src} />
          </div>
        ))}
        {d.quote && (
          <figure className="lp-mosaic-quote" data-reveal style={delay(2)}>
            <blockquote className="lp-pre">“{d.quote}”</blockquote>
            {d.quote_by && <figcaption>{d.quote_by}</figcaption>}
          </figure>
        )}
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

  const details = (
    <>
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
    </>
  );

  // With a photo: big photo on the left (title over it), details in a white card on the right
  if (d.image) {
    return (
      <section className="lp-section lp-contact has-photo" id="contact">
        <div className="lp-contact-split" data-reveal>
          <div className="lp-contact-photo">
            <Img src={d.image} />
            {(d.photo_title || d.photo_text) && (
              <div className="lp-contact-cap">
                {d.photo_title && <h3>{d.photo_title}</h3>}
                {d.photo_text && <p>{d.photo_text}</p>}
              </div>
            )}
          </div>
          <div className="lp-contact-body">
            {d.heading && <h2>{d.heading}</h2>}
            {d.text && <p className="lp-pre lp-contact-intro">{d.text}</p>}
            {details}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="lp-section lp-contact" id="contact">
      <Heading text={d.heading} />
      {d.text && <p className="lp-pre" data-reveal>{d.text}</p>}
      {details}
    </section>
  );
}

// Photo story: big photos with text, left and right in turn
function Photos({ d }) {
  const items = (d.items ?? []).filter((i) => i.image || i.title || i.text);
  if (!items.length) return null;
  return (
    <section className="lp-section lp-photos">
      <Heading text={d.heading} kicker={d.kicker} />
      {items.map((item, n) => {
        const ticks = String(item.ticks ?? '').split('\n').map((x) => x.trim()).filter(Boolean);
        return (
        <div key={n} className={`lp-photo-row ${n % 2 ? 'is-flipped' : ''} ${item.image ? '' : 'no-image'}`}>
          {item.image && (
            <div data-reveal className={`lp-photo-pics ${item.image2 ? 'has-two' : ''} ${n % 2 ? 'lp-from-right' : 'lp-from-left'}`}>
              <Img src={item.image} className="lp-photo-img" />
              {item.image2 && <Img src={item.image2} className="lp-photo-img2" />}
            </div>
          )}
          <div className="lp-photo-text" data-reveal style={delay(1)}>
            {item.label && <div className="lp-kicker">{item.label}</div>}
            {item.title && <h3>{item.title}</h3>}
            {item.text && <p className="lp-pre">{item.text}</p>}
            {ticks.length > 0 && <ul className="lp-ticks">{ticks.map((x, i) => <li key={i}>{x}</li>)}</ul>}
          </div>
        </div>
        );
      })}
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
      <Heading text={d.heading} kicker={d.kicker} />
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

// Button only: a button on its own that jumps to Contact (or to the sign-up form if there is no Contact)
function ButtonOnly({ d, href }) {
  if (!d.text) return null;
  const look = ['filled', 'outline', 'white'].includes(d.look) ? d.look : 'filled';
  return (
    <div className="lp-btn-only" data-reveal>
      {d.note && <p className="lp-btn-only-note">{d.note}</p>}
      <a href={href} className={`lp-button is-${look} ${d.size === 'big' ? 'is-big' : ''}`}>{d.text}</a>
    </div>
  );
}

// Footer: logo and name on the left, a short line in the middle, small text on the right
function Footer({ d }) {
  if (!d.name && !d.tagline && !d.logo && !d.small) return null;
  const look = ['dark', 'theme', 'light'].includes(d.look) ? d.look : 'dark';
  const small = d.small || (d.name ? `© ${new Date().getFullYear()} ${d.name}` : '');
  return (
    <footer className={`lp-footer is-${look}`}>
      <div className="lp-footer-in">
        {(d.logo || d.name) && (
          <div className="lp-footer-brand">
            <Img src={d.logo} className="lp-footer-logo" />
            {d.name && <strong>{d.name}</strong>}
          </div>
        )}
        {d.tagline && <div className="lp-footer-tag">{d.tagline}</div>}
        {small && <div className="lp-footer-small">{small}</div>}
      </div>
    </footer>
  );
}

// Decoration shapes behind the sections. They are spread down the page,
// one side then the other, about one shape for every 2 sections.
const DECOR_KINDS = ['blobs', 'circles', 'glow'];
function Decor({ kind, count }) {
  if (!DECOR_KINDS.includes(kind)) return null;
  const n = Math.max(2, Math.min(8, Math.round(count / 2)));
  return (
    <div className={`lp-decor is-${kind}`} aria-hidden="true">
      {Array.from({ length: n }, (_, i) => (
        <span key={i} className={`lp-shape s${i % 4}`} style={{ top: `${((i + 0.7) / (n + 0.2)) * 100}%` }} />
      ))}
    </div>
  );
}

export default function LandingRender({ blocks = [], theme = {}, language = 'en', partnerName = null, preview = false, slug = null }) {
  const t = LABELS[language] ?? LABELS.en;
  const style = {
    '--lp-c': theme.color || '#c2410c',
    '--lp-font': FONT_STACKS[theme.font] ?? FONT_STACKS.modern,
  };
  // Background: a chosen light color, or a light shade of the main color
  if (theme.bg === 'tint') style['--lp-bg'] = 'color-mix(in srgb, var(--lp-c) 7%, white)';
  else if (/^#[0-9a-f]{6}$/i.test(theme.bg ?? '')) style['--lp-bg'] = theme.bg;
  const playful = theme.font === 'playful';
  // The footer always goes last, even if a section was added after it
  const visible = blocks.filter((b) => b.visible);
  const shown = [...visible.filter((b) => b.type !== 'footer'), ...visible.filter((b) => b.type === 'footer')];
  // Main buttons jump to the sign-up form when the page has one, otherwise to Contact
  const target = shown.some((b) => b.type === 'signup') ? '#signup' : '#contact';
  const contactLink = shown.some((b) => b.type === 'contact') ? '#contact' : target;
  const firstGallery = shown.find((b) => b.type === 'gallery')?.id;

  // LangProvider: the photo viewer and other small parts use the page's language, not the staff language
  return (
    <LangProvider lang={language === 'vi' ? 'vi' : 'en'}>
    <div className={`lp ${playful ? `lp-playful ${headFont.variable} ${bodyFont.variable}` : ''}`} style={style} lang={language}>
      <Decor kind={theme.decor} count={shown.length} />
      {partnerName && (
        <div className="lp-for">
          {t.preparedFor} <strong>{partnerName}</strong>
        </div>
      )}
      {shown
        .map((b) => {
          const d = b.data ?? {};
          switch (b.type) {
            case 'hero': return <Hero key={b.id} d={d} target={target} />;
            case 'about': return <About key={b.id} d={d} />;
            case 'steps': return <Cards key={b.id} d={d} numbered className="lp-steps" />;
            case 'gallery': return <Gallery key={b.id} d={d} t={t} preview={preview} anchor={b.id === firstGallery} />;
            case 'partners': return <Cards key={b.id} d={d} className="lp-partners" />;
            case 'prices': return <Prices key={b.id} d={d} target={target} />;
            case 'mosaic': return <Mosaic key={b.id} d={d} />;
            case 'reviews': return <Reviews key={b.id} d={d} />;
            case 'contact': return <Contact key={b.id} d={d} t={t} />;
            case 'photos': return <Photos key={b.id} d={d} />;
            case 'ribbon': return <Ribbon key={b.id} d={d} />;
            case 'button': return <ButtonOnly key={b.id} d={d} href={contactLink} />;
            case 'footer': return <Footer key={b.id} d={d} />;
            case 'signup': return <Signup key={b.id} d={d} t={t} blockId={b.id} slug={slug} language={language} preview={preview} />;
            default: return null;
          }
        })}
    </div>
    </LangProvider>
  );
}