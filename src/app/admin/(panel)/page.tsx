import { redirect } from 'next/navigation';
import { requireUser } from '@/lib/auth';

export default async function AdminHome() {
  await requireUser();
  redirect('/admin/leads');
}
