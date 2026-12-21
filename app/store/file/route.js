// Download a Store file: /store/file?id=12&i=0&k=...
// Checks the manager key, then sends the browser to a 1-minute private link to the file.
import { NextResponse } from 'next/server';
import { db } from '../../../lib/supabase';
import { keyIsValid } from '../../../lib/manager';
import { STORE_BUCKET } from '../../../lib/store';

export async function GET(request) {
  const url = new URL(request.url);
  const k = url.searchParams.get('k');
  if (!keyIsValid(k)) return NextResponse.redirect(new URL('/store?expired=1', url));

  const id = Number(url.searchParams.get('id'));
  const i = Number(url.searchParams.get('i'));
  const view = url.searchParams.get('view') === '1'; // open in the browser instead of downloading
  const { data: item } = await db().from('store_items').select('files').eq('id', id).maybeSingle();
  const file = item?.files?.[i];
  if (!file) return new NextResponse('File not found', { status: 404 });

  const { data, error } = await db()
    .storage.from(STORE_BUCKET)
    .createSignedUrl(file.path, 60, view ? undefined : { download: file.name });
  if (error) return new NextResponse(error.message, { status: 500 });
  return NextResponse.redirect(data.signedUrl);
}
