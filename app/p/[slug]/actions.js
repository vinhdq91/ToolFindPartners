'use server';

// Saves a sign-up from the "Event sign-up form" section of a public landing page.
// Only published pages accept sign-ups. A hidden "website" field catches simple spam robots.
// Returns { ok } or { error } (the error text is shown to the visitor).

import { db } from '../../../lib/supabase';

const MESSAGES = {
  en: {
    name: 'Please write your name.',
    phone: 'Please write a phone or Zalo number we can call.',
    email: 'This email does not look right.',
    closed: 'Sign-up is not open on this page.',
    failed: 'Sorry, it could not be sent. Please try again or contact us directly.',
  },
  vi: {
    name: 'Vui lòng nhập tên của bạn.',
    phone: 'Vui lòng nhập số điện thoại hoặc Zalo để chúng tôi liên hệ.',
    email: 'Email chưa đúng.',
    closed: 'Trang này chưa mở đăng ký.',
    failed: 'Xin lỗi, chưa gửi được. Vui lòng thử lại hoặc liên hệ trực tiếp với chúng tôi.',
  },
};

const clean = (formData, name, max) => String(formData.get(name) ?? '').replace(/\s+/g, ' ').trim().slice(0, max);

export async function submitSignup(_previous, formData) {
  const language = formData.get('language') === 'vi' ? 'vi' : 'en';
  const t = MESSAGES[language];

  if (clean(formData, 'website', 200)) return { ok: true }; // a robot filled the hidden field: pretend it worked

  const slug = clean(formData, 'slug', 80);
  const blockId = clean(formData, 'block_id', 40);
  const name = clean(formData, 'name', 100);
  const phone = clean(formData, 'phone', 30);
  const email = clean(formData, 'email', 120);
  const people = Math.min(50, Math.max(1, Math.round(Number(formData.get('people'))) || 1));
  const note = String(formData.get('note') ?? '').trim().slice(0, 1000);

  if (!name) return { error: t.name };
  if (phone.replace(/\D/g, '').length < 6) return { error: t.phone };
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: t.email };

  const supabase = db();
  const { data: page, error: pageError } = await supabase
    .from('landing_pages')
    .select('id, status, blocks')
    .eq('slug', slug)
    .maybeSingle();
  if (pageError) return { error: t.failed };
  const block = page?.blocks?.find((b) => b.id === blockId && b.type === 'signup' && b.visible !== false);
  if (!page || page.status !== 'published' || !block) return { error: t.closed };

  const d = block.data ?? {};
  const { error } = await supabase.from('landing_signups').insert({
    page_id: page.id,
    block_id: blockId,
    event: String(d.event ?? '').slice(0, 200) || null,
    name,
    phone,
    email: d.ask_email && email ? email : null,
    people: d.ask_people ? people : null,
    note: d.ask_note && note ? note : null,
  });
  if (error) return { error: t.failed };
  return { ok: true };
}
