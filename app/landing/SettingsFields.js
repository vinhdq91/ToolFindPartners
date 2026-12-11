// The settings fields shared by the "new page" form and the "edit page" form.
import { COLORS, FONTS, BACKGROUNDS, DECORS, LANGUAGES, PAGE_STATUSES, LANG_NAMES, otherLang } from '../../lib/landing';
import { getT } from '../../lib/i18n-server';

export default async function SettingsFields({ page = {}, partners = [], showStatus = false, showLanguage = true }) {
  const t = await getT();
  const theme = page.theme ?? {};
  const mainColor = theme.color || COLORS[0].value;
  const bg = theme.bg ?? '';
  const bgChoice = BACKGROUNDS.some((b) => b.value === bg) ? bg : 'custom';
  return (
    <>
      <div className="field">
        <label>{t('Page name *')}</label>
        <input name="title" required defaultValue={page.title ?? ''} placeholder={t('e.g. Workshop introduction')} />
      </div>
      <div className="field">
        <label>{t('Link name (letters, numbers and - only)')}</label>
        <input name="slug" defaultValue={page.slug ?? ''} placeholder={t('Leave empty to make it from the page name')} />
        <p className="hint">{t('The page address will be')} /p/{page.slug || 'link-name'}</p>
      </div>

      <div className="grid2">
        {showLanguage && (
          <div className="field">
            <label>{t('Language')}</label>
            <select name="language" defaultValue={page.language ?? 'vi'}>
              {LANGUAGES.map((l) => <option key={l.value} value={l.value}>{t(l.label)}</option>)}
            </select>
          </div>
        )}
        <div className="field">
          <label>{t('Made for one partner? (optional)')}</label>
          <select name="partner_id" defaultValue={page.partner_id ?? ''}>
            <option value="">{t('No, a general page')}</option>
            {partners.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
      </div>

      <label className="field" style={{ display: 'flex', gap: 8, alignItems: 'flex-start', cursor: 'pointer' }}>
        <input type="checkbox" name="two_languages" defaultChecked={Boolean(theme.alt_lang)} style={{ width: 18, height: 18, marginTop: 2 }} />
        <span>
          {t('Two languages: Tiếng Việt and English. Visitors can switch with a VI / EN button.')}
          {!showLanguage && (
            <span className="hint" style={{ display: 'block' }}>
              {t('Main language: {main}. Write the {other} texts in the "{other}" tab of the editor. Empty boxes show the main text.', { main: LANG_NAMES[page.language] ?? page.language, other: LANG_NAMES[otherLang(page.language)] })}
            </span>
          )}
        </span>
      </label>

      <div className="field">
        <label>{t('Main color')}</label>
        <div className="color-choices">
          {COLORS.map((c, i) => (
            <label key={c.value} className="color-choice">
              <input
                type="radio"
                name="color"
                value={c.value}
                defaultChecked={theme.color ? theme.color === c.value : i === 0}
              />
              <span className="swatch" style={{ background: c.value }} />
              {t(c.label)}
            </label>
          ))}
        </div>
      </div>

      <div className="field">
        <label>{t('Background color')}</label>
        <div className="color-choices">
          {BACKGROUNDS.map((b) => (
            <label key={b.value || 'auto'} className="color-choice">
              <input type="radio" name="bg" value={b.value} defaultChecked={bgChoice === b.value} />
              <span
                className="swatch is-light"
                style={{ background: b.swatch ?? `color-mix(in srgb, ${mainColor} 8%, white)` }}
              />
              {t(b.label)}
            </label>
          ))}
          <label className="color-choice">
            <input type="radio" name="bg" value="custom" defaultChecked={bgChoice === 'custom'} />
            <input
              type="color"
              name="bg_custom"
              defaultValue={bgChoice === 'custom' ? theme.bg : '#f7efe4'}
              className="swatch-picker"
              aria-label={t('Your own color')}
            />
            {t('Your own color')}
          </label>
        </div>
        <p className="hint">{t('Pick a light color: the text stays dark. "Automatic" is white (cream for the Playful style).')}</p>
      </div>

      <div className="field">
        <label>{t('Decoration shapes')}</label>
        <select name="decor" defaultValue={theme.decor ?? 'none'}>
          {DECORS.map((d) => <option key={d.value} value={d.value}>{t(d.label)}</option>)}
        </select>
        <p className="hint">{t('Shapes in the main color, drawn behind the sections at the sides of the page.')}</p>
      </div>

      <div className="grid2">
        <div className="field">
          <label>{t('Font style')}</label>
          <select name="font" defaultValue={theme.font ?? 'modern'}>
            {FONTS.map((f) => <option key={f.value} value={f.value}>{t(f.label)}</option>)}
          </select>
        </div>
        {showStatus && (
          <div className="field">
            <label>{t('Status')}</label>
            <select name="status" defaultValue={page.status ?? 'draft'}>
              {PAGE_STATUSES.map((s) => <option key={s.value} value={s.value}>{t(s.label)}</option>)}
            </select>
          </div>
        )}
      </div>
    </>
  );
}