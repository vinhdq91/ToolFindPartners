// /leave/count -> { pending: 3 }: how many leave requests are waiting for the manager.
// The red number next to "Xin nghỉ" in the menu reads this (only a number, no names).
import { NextResponse } from 'next/server';
import { db } from '../../../lib/supabase';

export async function GET(request) {
  void request; // reading the request keeps this fresh on every call (never cached)
  const { count, error } = await db().from('leave_requests').select('id', { count: 'exact', head: true }).eq('status', 'pending');
  return NextResponse.json({ pending: error ? 0 : count ?? 0 }, { headers: { 'Cache-Control': 'no-store' } });
}
