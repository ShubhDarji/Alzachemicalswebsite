import { cookies } from 'next/headers';
import { requireUser } from '@/lib/auth';
import { AdminSidebar } from '@/components/admin/AdminNav';
import { SidebarInset, SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import { Separator } from '@/components/ui/separator';
import { logoutAction } from '../login/actions';

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const links = [
    { href: '/admin/leads', label: 'Leads' },
    ...(user.role === 'admin'
      ? [
          { href: '/admin/products', label: 'Products' },
          { href: '/admin/categories', label: 'Categories' },
          { href: '/admin/industries', label: 'Industries' },
          { href: '/admin/pages', label: 'Pages' },
          { href: '/admin/site', label: 'Site content' },
          { href: '/admin/users', label: 'Users' },
        ]
      : []),
    { href: '/admin/account', label: 'My account' },
  ];
  // Remember collapsed/expanded across visits (the shadcn sidebar writes this cookie).
  const defaultOpen = (await cookies()).get('sidebar_state')?.value !== 'false';

  return (
    <SidebarProvider defaultOpen={defaultOpen} className="adm-shell">
      <AdminSidebar links={links} user={{ name: user.name, role: user.role }} logout={logoutAction} />
      <SidebarInset className="min-w-0 bg-muted">
        <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center gap-2 border-b bg-background/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/80 md:hidden">
          <SidebarTrigger className="-ml-1" aria-label="Open menu" />
          <Separator orientation="vertical" className="mr-1 data-[orientation=vertical]:h-5" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-mark.svg" alt="" width={24} height={24} className="size-6 object-contain" />
          <span className="font-display text-base font-semibold tracking-wide text-primary">Alza Admin</span>
        </header>
        <div className="hidden h-12 items-center px-4 md:flex lg:px-6">
          <SidebarTrigger className="-ml-1 text-muted-foreground" aria-label="Toggle sidebar" />
        </div>
        <div id="admin-content" className="w-full max-w-[1400px] min-w-0 px-4 pt-5 pb-16 sm:px-6 md:pt-0 lg:px-8">{children}</div>
      </SidebarInset>
    </SidebarProvider>
  );
}
