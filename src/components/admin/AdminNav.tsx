'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Factory, FileText, FolderTree, Inbox, LogOut, Package, Settings2, Users, type LucideIcon, UserCog } from 'lucide-react';
import {
  Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupContent, SidebarHeader,
  SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarRail, SidebarSeparator, useSidebar,
} from '@/components/ui/sidebar';

const ICONS: Record<string, LucideIcon> = {
  '/admin/leads': Inbox,
  '/admin/products': Package,
  '/admin/categories': FolderTree,
  '/admin/industries': Factory,
  '/admin/pages': FileText,
  '/admin/site': Settings2,
  '/admin/users': Users,
  '/admin/account': UserCog,
};

/** Admin sidebar: collapses to icons on desktop and becomes a sheet on mobile. */
export function AdminSidebar({
  links, user, logout,
}: {
  links: { href: string; label: string }[];
  user: { name: string; role: string };
  logout: () => Promise<void>;
}) {
  const path = usePathname();
  const { isMobile, setOpenMobile } = useSidebar();
  const close = () => { if (isMobile) setOpenMobile(false); };
  const roleLabel = user.role === 'admin' ? 'Admin' : 'Sales';

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild tooltip="Alza Admin">
              <Link href="/admin/leads" onClick={close} className="no-underline">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/logo-mark.svg" alt="" width={32} height={32} className="size-8 shrink-0 rounded-md object-contain" />
                <span className="font-display text-lg font-semibold tracking-wide text-sidebar-primary">Alza Admin</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarSeparator className="mx-0" />
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <nav aria-label="Admin">
              <SidebarMenu>
                {links.map((l) => {
                  const active = path === l.href || path.startsWith(`${l.href}/`);
                  const Icon = ICONS[l.href] ?? FileText;
                  return (
                    <SidebarMenuItem key={l.href}>
                      <SidebarMenuButton
                        asChild isActive={active} tooltip={l.label}
                        className="h-9 font-medium data-[active=true]:font-semibold data-[active=true]:text-sidebar-primary"
                      >
                        <Link href={l.href} aria-current={active ? 'page' : undefined} onClick={close} className="no-underline">
                          <Icon aria-hidden="true" />
                          <span>{l.label}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </nav>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarSeparator className="mx-0" />
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem className="flex items-center gap-2 px-1 py-1 group-data-[collapsible=icon]:hidden">
            <span aria-hidden="true" className="flex size-8 shrink-0 items-center justify-center rounded-full bg-sidebar-accent text-sm font-semibold text-sidebar-accent-foreground">
              {user.name.trim().charAt(0).toUpperCase() || '?'}
            </span>
            <span className="min-w-0 leading-tight">
              <span className="block truncate text-sm font-semibold">{user.name}</span>
              <span className="block text-xs text-muted-foreground">{roleLabel}</span>
            </span>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <form action={logout}>
              <SidebarMenuButton type="submit" tooltip="Log out" className="text-muted-foreground">
                <LogOut aria-hidden="true" />
                <span>Log out</span>
              </SidebarMenuButton>
            </form>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
