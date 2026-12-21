// The "Enter the manager code" popup. It is shown instead of the Plan tasks / Manage tasks / Store page
// until the right code is entered. The page content is not sent to the browser before that.
import Link from 'next/link';
import { unlockManager } from './manager-actions';
import { getT } from '../../lib/i18n-server';

export default async function CodeGate({ back, wrong = false, expired = false, title, home = '/tasks', homeLabel }) {
  const t = await getT();
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="code-gate-title"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 50,
        background: 'rgba(15, 23, 42, 0.55)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
      }}
    >
      <form action={unlockManager} className="card" style={{ width: '100%', maxWidth: 380, margin: 0 }}>
        <h2 id="code-gate-title" style={{ marginTop: 0 }}>{t('Manager code')}</h2>
        <p className="hint">{t('{page} is only for the manager. Please enter the manager code.', { page: title ?? t('This page') })}</p>
        {wrong && <p className="notice">{t('Wrong code. Please try again.')}</p>}
        {expired && !wrong && <p className="notice">{t('This page was open for a long time. Please enter the code again.')}</p>}
        <input type="hidden" name="back" value={back} />
        <div className="field">
          <label htmlFor="manager-code">{t('Code')}</label>
          <input id="manager-code" name="code" type="password" required autoFocus autoComplete="off" />
        </div>
        <div className="actions">
          <button type="submit" className="primary">{t('Open')}</button>
          <Link href={home}>{homeLabel ?? t("← Back to today's tasks")}</Link>
        </div>
      </form>
    </div>
  );
}
