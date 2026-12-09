'use client';

// The form of the "Event sign-up form" section. In the editor preview it is shown but cannot be sent.

import { startTransition, useActionState } from 'react';
import { submitSignup } from '../../app/p/[slug]/actions';

const LABELS = {
  en: { name: 'Your name', phone: 'Phone / Zalo / WhatsApp', email: 'Email', people: 'Number of people', note: 'Note or question', sending: 'Sending...', preview: 'Preview: the form works on the published page.', when: 'When', where: 'Where' },
  vi: { name: 'Họ tên', phone: 'Số điện thoại / Zalo', email: 'Email', people: 'Số người', note: 'Ghi chú hoặc câu hỏi', sending: 'Đang gửi...', preview: 'Xem trước: biểu mẫu hoạt động trên trang đã xuất bản.', when: 'Thời gian', where: 'Địa điểm' },
};

export default function SignupForm({ d, blockId, slug, language = 'en', preview = false }) {
  const t = LABELS[language] ?? LABELS.en;
  const [state, action, pending] = useActionState(submitSignup, null);

  if (state?.ok) {
    return <div className="lp-signup-done lp-pre">✓ {d.success || 'Thank you!'}</div>;
  }

  return (
    <form
      className="lp-signup-form"
      onSubmit={(e) => {
        // Sent by hand (not with the form's action) so the typed text stays when there is an error
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        startTransition(() => action(data));
      }}
    >
      <input type="hidden" name="slug" value={slug ?? ''} />
      <input type="hidden" name="block_id" value={blockId} />
      <input type="hidden" name="language" value={language} />
      {/* Hidden from people; robots often fill it */}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="lp-hp" aria-hidden="true" />

      <label>{t.name} *<input name="name" required maxLength={100} autoComplete="name" /></label>
      <label>{t.phone} *<input name="phone" required maxLength={30} inputMode="tel" autoComplete="tel" /></label>
      {d.ask_email && <label>{t.email}<input name="email" type="email" maxLength={120} autoComplete="email" /></label>}
      {d.ask_people && <label>{t.people}<input name="people" type="number" min={1} max={50} defaultValue={1} /></label>}
      {d.ask_note && <label className="lp-signup-wide">{t.note}<textarea name="note" rows={3} maxLength={1000} /></label>}

      {state?.error && <p className="lp-signup-error lp-signup-wide">{state.error}</p>}
      <div className="lp-signup-wide">
        <button type="submit" className="lp-button" disabled={pending || preview}>
          {pending ? t.sending : d.button || 'Sign up'}
        </button>
        {preview && <p className="lp-placeholder" style={{ marginTop: 10, padding: 10 }}>{t.preview}</p>}
      </div>
    </form>
  );
}
