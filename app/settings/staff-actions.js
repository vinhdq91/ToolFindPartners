'use server';

// Add, rename and delete staff names (Settings page).
// The names are saved in app_settings (key "staff_names", one name per line).
// Tasks that were already done keep the name they were done with.

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { getSettings, saveSettings, SETTING_KEYS } from '../../lib/settings';

const MAX_NAME = 60;

function cleanName(value) {
  return String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, MAX_NAME);
}

function sameName(a, b) {
  return a.toLowerCase() === b.toLowerCase();
}

async function saveNames(names, message) {
  await saveSettings({ [SETTING_KEYS.staffNames]: names.join('\n') });
  revalidatePath('/settings');
  revalidatePath('/tasks');
  revalidatePath('/groups');
  revalidatePath('/campaigns', 'layout');
  redirect(`/settings?staff=${message}#staff`);
}

export async function addStaff(formData) {
  const name = cleanName(formData.get('name'));
  if (!name) redirect('/settings?staff=empty#staff');
  const { staffNames } = await getSettings();
  if (staffNames.some((n) => sameName(n, name))) redirect('/settings?staff=exists#staff');
  await saveNames([...staffNames, name], 'added');
}

export async function renameStaff(formData) {
  const oldName = String(formData.get('old_name') ?? '');
  const name = cleanName(formData.get('name'));
  if (!name) redirect('/settings?staff=empty#staff');
  const { staffNames } = await getSettings();
  const index = staffNames.indexOf(oldName);
  if (index === -1) redirect('/settings?staff=missing#staff');
  if (staffNames.some((n, i) => i !== index && sameName(n, name))) redirect('/settings?staff=exists#staff');
  const next = [...staffNames];
  next[index] = name;
  await saveNames(next, 'saved');
}

export async function deleteStaff(formData) {
  const oldName = String(formData.get('old_name') ?? '');
  const { staffNames } = await getSettings();
  await saveNames(staffNames.filter((n) => n !== oldName), 'deleted');
}
