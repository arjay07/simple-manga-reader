import type { ReactNode } from 'react';
import { cookies } from 'next/headers';
import { AdminGate } from '@/components/AdminGate';
import { ADMIN_COOKIE, isValidAdminToken } from '@/lib/admin-auth';

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const token = (await cookies()).get(ADMIN_COOKIE)?.value;
  return isValidAdminToken(token) ? children : <AdminGate />;
}
