// Leave requests ("Xin nghỉ"): staff ask for leave by shift on a day. Shifts are the same as in working hours.
import { SHIFTS, clock } from './hours';

export const LEAVE_SHIFTS = SHIFTS.map((s) => ({ key: s.key, label: s.label, time: `${clock(s.start)}–${clock(s.end)}` }));
export const LEAVE_STATUSES = ['pending', 'approved', 'rejected'];
export const STATUS_LABEL = { pending: 'Waiting for approval', approved: 'Approved', rejected: 'Rejected' };

// Keep only known shifts, in the usual order
export function cleanShifts(list) {
  const wanted = new Set((Array.isArray(list) ? list : []).map(String));
  return LEAVE_SHIFTS.map((s) => s.key).filter((k) => wanted.has(k));
}
