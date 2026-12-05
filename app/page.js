import { redirect } from 'next/navigation';

// The Tasks page is the first page of the website.
// The partner list (the old Dashboard) now lives at /partners.
export default function Home() {
  redirect('/tasks');
}