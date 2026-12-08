// The "Enter the manager code" popup. It is shown instead of the Plan tasks / Manage tasks page
// until the right code is entered. The page content is not sent to the browser before that.
import Link from 'next/link';
import { unlockManager, lockManager } from './manager-actions';

export default function CodeGate({ back, wrong = false, title = 'This page' }) {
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
        <h2 id="code-gate-title" style={{ marginTop: 0 }}>Manager code</h2>
        <p className="hint">{title} is only for the manager. Please enter the manager code.</p>
        {wrong && <p className="notice">Wrong code. Please try again.</p>}
        <input type="hidden" name="back" value={back} />
        <div className="field">
          <label htmlFor="manager-code">Code</label>
          <input id="manager-code" name="code" type="password" required autoFocus autoComplete="off" />
        </div>
        <div className="actions">
          <button type="submit" className="primary">Open</button>
          <Link href="/tasks">← Back to today&apos;s tasks</Link>
        </div>
      </form>
    </div>
  );
}

// A small "Lock" button for the manager, to close the pages again on a shared computer
export function LockButton() {
  return (
    <form action={lockManager}>
      <button type="submit" title="Close the manager pages on this computer">🔒 Lock</button>
    </form>
  );
}
