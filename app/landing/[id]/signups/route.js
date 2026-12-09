// Download the sign-ups of one landing page as a CSV file (opens in Excel / Google Sheets).
// /landing/<id>/signups

import { db } from '../../../../lib/supabase';
import { fetchAll } from '../../../../lib/task-plan';
import { vnDay, vnTime } from '../../../../lib/tasks';
import { getT } from '../../../../lib/i18n-server';

const cell = (value) => {
  const text = String(value ?? '');
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

export async function GET(request, { params }) {
  const { id } = await params;
  const pageId = Number(id);
  const supabase = db();
  const t = await getT();
  const { data: page } = await supabase.from('landing_pages').select('slug').eq('id', pageId).maybeSingle();
  if (!page) return new Response('Not found', { status: 404 });

  const rows = await fetchAll(() =>
    supabase.from('landing_signups').select('*').eq('page_id', pageId).order('created_at', { ascending: false }).order('id')
  );
  const lines = [
    ['Date', 'Time', 'Event', 'Name', 'Phone', 'Email', 'People', 'Note'].map((h) => t(h)),
    ...rows.map((r) => [vnDay(r.created_at), vnTime(r.created_at), r.event, r.name, r.phone, r.email, r.people, r.note]),
  ].map((line) => line.map(cell).join(','));

  // The BOM at the start makes Excel show Vietnamese letters correctly
  return new Response('﻿' + lines.join('\r\n'), {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="signups-${page.slug}.csv"`,
      'Cache-Control': 'no-store',
    },
  });
}
